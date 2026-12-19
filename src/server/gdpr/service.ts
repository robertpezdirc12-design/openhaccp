import { mkdir, open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { sql } from 'kysely';
import type { UiLang } from '../../shared/lang.ts';
import { msg } from '../lang/index.ts';
import { audit } from '../audit.ts';
import { config } from '../config.ts';
import type { Db } from '../db.ts';
import { deleteChain, deletionBlocker, lockChain } from '../files/chain.ts';
import { purgeTenant, recordPurgeFile } from '../tenantPurge.ts';
import { orgToday } from '../tenant.ts';
import { clearErasurePending, listPendingErasures } from './pending.ts';

export const ANONYMOUS = 'Anonymisiert';
const erasureFile = () => join(config.filesDir, 'erasure-log.jsonl');

/** Reasons that keep a person from being anonymised today; empty when it may go ahead. A product adds its own (open cases, retention periods). */
export async function anonymiseBlockers(tx: Db, organizationId: string, personId: string, lang: UiLang = 'de') {
  const out: string[] = [];
  const p = await tx.selectFrom('person').select(['legal_hold_reason', 'anonymised_at']).where('id', '=', personId).where('organization_id', '=', organizationId).executeTakeFirst();
  if (!p) return [msg(lang, 'privacy.blocker.notFound')];
  if (p.anonymised_at) return [msg(lang, 'privacy.blocker.anonymised')];
  if (p.legal_hold_reason) out.push(msg(lang, 'privacy.blocker.hold', { reason: p.legal_hold_reason }));
  return out;
}

/** True when more erasures are committed than an export snapshot contained (call under lockErasures). */
export async function erasuresSince(tx: Db, organizationId: string, inSnapshot: number) {
  const now = await tx.selectFrom('erasure_log').select(sql<number>`count(*)::int`.as('n')).where('organization_id', '=', organizationId).executeTakeFirstOrThrow();
  return now.n > inSnapshot;
}

/** Erasures and the end of a full export of one organisation never overlap (see runFullExport). */
export const lockErasures = (tx: Db, organizationId: string) => sql`select pg_advisory_xact_lock(hashtext(${`erasure:${organizationId}`}))`.execute(tx);

/** Removes a person's personal data; the row stays with an opaque id. Files under retention or legal hold stay. */
export async function anonymise(tx: Db, organizationId: string, personId: string) {
  await lockErasures(tx, organizationId);
  await tx.selectFrom('person').select('id').where('id', '=', personId).where('organization_id', '=', organizationId).forUpdate().executeTakeFirstOrThrow();
  const today = await orgToday(tx, organizationId);
  // Initials and is_staff stay: entries keep "<initials> (anonymisiert)" as performer; the entries themselves stay
  // untouched (record duty, VO (EG) 852/2004 Art. 5 Abs. 4), and their hash holds no names, so the chain stays valid.
  await tx
    .updateTable('person')
    .set({ kind: 'natural', first_name: null, last_name: ANONYMOUS, company_name: null, birth_date: null, email: null, phone: null, street: null, postal_code: null, city: null, note: null, custom: sql`'{}'::jsonb`, anonymised_at: new Date(), updated_at: new Date(), pin_hash: null, pin_set_at: null, pin_failed: 0, pin_locked_until: null, preferred_language: null, kitchen_role: null, employed_from: null, employed_until: null })
    .where('id', '=', personId)
    .execute();
  await tx.updateTable('app_user').set({ person_id: null }).where('person_id', '=', personId).execute();
  // Staff records go; their files are the person's files and follow the file logic below (kept under hold).
  const recordIds = (await tx.deleteFrom('staff_record').where('person_id', '=', personId).returning('id').execute()).map((r) => r.id);
  // Tasks about the person ("Müller zurückrufen") go with their audit trail.
  const taskIds = (await tx.deleteFrom('task').where('person_id', '=', personId).returning('id').execute()).map((t) => t.id);
  // Deletable files of the person go; vouchers in retention and files on hold stay.
  const fileIds: string[] = [];
  const heads = await tx.selectFrom('file').select('id').where('person_id', '=', personId).where('superseded_at', 'is', null).execute();
  for (const h of heads) {
    const chain = await lockChain(tx, h.id);
    if (chain && !deletionBlocker(chain, today)) {
      fileIds.push(...chain.map((v) => v.id));
      await deleteChain(tx, chain);
    }
  }
  await tx.updateTable('delivery').set({ status: 'skipped', error: null }).where('person_id', '=', personId).where('status', 'in', ['queued', 'sending']).execute();
  await tx.updateTable('delivery').set({ email: '', error: null }).where('person_id', '=', personId).execute();
  await tx.deleteFrom('consent').where('person_id', '=', personId).execute();
  // Audit entries keep what happened and when, not the values (the trigger allows exactly this inside the scrub).
  await sql`select set_config('ov.scrub', 'on', true)`.execute(tx);
  await tx.updateTable('audit_event').set({ diff: null }).where('organization_id', '=', organizationId).where('entity_id', 'in', [personId, ...fileIds, ...taskIds, ...recordIds]).where('diff', 'is not', null).execute();
  await sql`select set_config('ov.scrub', 'off', true)`.execute(tx);
  // Full exports contain the person; they are recreated on demand, never kept past an erasure.
  await tx.deleteFrom('file').where('organization_id', '=', organizationId).where('purpose', '=', 'export').execute();
  // Stored API responses may name the person. The keys stay, so a retry is still recognised as done.
  await tx.updateTable('idempotency_key').set({ response: null }).where('organization_id', '=', organizationId).where('response', 'is not', null).execute();
  await tx.insertInto('erasure_log').values({ organization_id: organizationId, person_id: personId }).execute();
}

/** Append after commit and request a durable flush. This cannot be atomic with the database commit. */
export async function recordErasureFile(organizationId: string, personId: string) {
  await mkdir(config.filesDir, { recursive: true });
  const f = await open(erasureFile(), 'a', 0o600);
  try {
    await f.appendFile(JSON.stringify({ o: organizationId, p: personId, at: new Date().toISOString() }) + '\n');
    await f.sync();
  } finally {
    await f.close();
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Run at start-up before requests. The file is the copy that survives a database restore: first every erasure the
 * database knows but the file lacks is appended (a failed append after commit), then every erasure in the file whose
 * person is back is anonymised again. A damaged or unreadable journal blocks startup: skipping a line could resurrect data.
 */
export async function replayErasures(db: Db, log: { warn: (msg: string) => void } = console) {
  let text = '';
  try {
    const bytes = await readFile(erasureFile());
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error('Dnevnika izbrisov ni mogoče prebrati. Zagon je ustavljen; ohrani podatke in preveri dnevnik s strokovnjakom.', { cause: err });
    }
    // A fresh installation may not have a journal yet.
  }
  if (text && !text.endsWith('\n')) throw new Error('Dnevnik izbrisov je morda prekinjen (manjka zaključek vrstice). Zagon je ustavljen; ohrani dnevnik in preveri njegovo celovitost.');
  const pending = await listPendingErasures();
  const dbErasures = await db.selectFrom('erasure_log').select(['organization_id', 'person_id']).execute();
  const dbPairs = new Set(dbErasures.map((r) => `${r.organization_id}:${r.person_id}`));
  // Intent alone is not a committed deletion. Fail closed if the current database cannot prove it.
  if (pending.some((r) => !dbPairs.has(`${r.o}:${r.p}`))) {
    throw new Error('Nerešene oznake izbrisov se ne ujemajo s trenutno zbirko. Zagon je ustavljen; ohrani podatke in poišči strokovno pomoč.');
  }
  const seen = new Set<string>();
  const entries: { o: string; p: string }[] = [];
  const purged = new Set<string>();
  text.split('\n').forEach((line, i) => {
    if (!line.trim()) return;
    try {
      const { o, p, purge } = JSON.parse(line) as { o: unknown; p: unknown; purge?: unknown };
      // A purge intent, or its withdrawal after a rollback (the later line wins).
      if (typeof purge === 'boolean' && typeof o === 'string' && UUID.test(o)) {
        if (purge) purged.add(o);
        else purged.delete(o);
        return;
      }
      if (typeof o !== 'string' || typeof p !== 'string' || !UUID.test(o) || !UUID.test(p)) throw new Error('shape');
      seen.add(`${o}:${p}`);
      entries.push({ o, p });
    } catch (err) {
      throw new Error(`Dnevnik izbrisov: neveljavna vrstica ${i + 1}. Zagon je ustavljen; ohrani dnevnik in ga preveri s strokovnjakom.`, { cause: err });
    }
  });
  for (const r of dbErasures) {
    const pair = `${r.organization_id}:${r.person_id}`;
    if (seen.has(pair)) continue;
    await recordErasureFile(r.organization_id, r.person_id);
    seen.add(pair);
    entries.push({ o: r.organization_id, p: r.person_id });
  }
  // Deleted organisations (managed hosting): the database record wins if the file append failed after the commit.
  for (const r of await db.selectFrom('operator_event').select('organization_id').where('action', '=', 'tenant.purged').execute()) {
    if (purged.has(r.organization_id)) continue;
    await recordPurgeFile(r.organization_id);
    purged.add(r.organization_id);
  }
  let n = 0;
  // Every failure is collected; the start stops afterwards, so restored personal data is never served.
  const failed: string[] = [];
  for (const o of purged) {
    if (!(await db.selectFrom('organization').select('id').where('id', '=', o).executeTakeFirst())) continue;
    try {
      await purgeTenant(db, o);
      log.warn(`organisation ${o} deleted again after a restore`);
      n++;
    } catch (err) {
      log.warn(`Deletion of organisation ${o} could not be repeated after the restore; repeat it by hand: ${String(err)}`);
      failed.push(`organisation ${o}`);
    }
  }
  for (const { o, p } of entries) {
    if (purged.has(o)) continue;
    // A failed replay blocks startup after the remaining records have been attempted.
    const again = await db.transaction().execute(async (tx) => {
      const row = await tx.selectFrom('person').select('anonymised_at').where('id', '=', p).where('organization_id', '=', o).forUpdate().executeTakeFirst();
      if (!row || row.anonymised_at) return false;
      await anonymise(tx, o, p);
      await audit(tx, o, null, { action: 'person.anonymised_again', entityType: 'person', entityId: p });
      return true;
    }).catch((err: unknown) => {
      log.warn(`Erasure of person ${p} (organization ${o}) could not be repeated after the restore; repeat it by hand: ${String(err)}`);
      failed.push(`person ${p}`);
      return false;
    });
    if (again) n++;
  }
  if (failed.length) throw new Error(`Nach dem Zurückspielen ließen sich ${failed.length} Löschungen nicht wiederholen (${failed.join(', ')}). Der Server startet erst, wenn sie nachgeholt sind (siehe docs/operations.md).`);
  // Only clear intents after committed DB entries and journal replay succeeded. Never infer a deletion from an intent.
  for (const item of pending) await clearErasurePending(item.file);
  return n;
}
