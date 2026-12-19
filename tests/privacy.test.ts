import { sql } from 'kysely';
import { appendFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { replayErasures } from '../src/server/gdpr/service.ts';
import { markErasurePending } from '../src/server/gdpr/pending.ts';
import { privacySectionsSl } from '../src/server/gdpr/export-sl.ts';
import { PDFDocument } from 'pdf-lib';
import { ART15_NOT_EXPORTED, ART15_TABLES } from '../src/server/routes/privacy.ts';
import { config } from '../src/server/config.ts';
import { client, reset, setupOrganization, testApp, userWithRole } from './helpers.ts';

config.filesDir = await mkdtemp(join(tmpdir(), 'ov-privacy-'));
const ctx = await testApp();
afterAll(() => ctx.close());

let admin: ReturnType<typeof client>;
let cookie: string;
beforeEach(async () => {
  await reset(ctx.db);
  cookie = (await setupOrganization(ctx.app)).cookie;
  admin = client(ctx.app, { cookie });
  await admin.patch('/organization', { street: 'Platz 1', postalCode: '12345', city: 'Musterstadt' });
});

const person = async (lastName = 'Zahler') =>
  (await admin.post('/persons', { lastName, firstName: 'Paula', email: `${lastName.toLowerCase()}@example.org`, street: 'Weg 1', postalCode: '12345', city: 'Musterstadt' })).body;

describe('privacy', () => {
  it('translates the human-readable export without changing custom labels or data', async () => {
    const original: [string, Record<string, unknown>[]][] = [
      ['Stammdaten', [{ Vorname: 'ja', 'PIN gesetzt': 'ja', Notiz: 'In Ordnung' }]],
      ['Weitere Angaben', [{ Vorname: 'ja', 'Kühlraum': 'Kalt' }]],
      ['Kontrollen', [{ Kontrolle: 'In Ordnung', Nachgetragen: 'ja' }]],
    ];
    const translated = privacySectionsSl(original);
    expect(translated).toEqual([
      ['Osnovni podatki', [{ Ime: 'ja', 'PIN nastavljen': 'da', Opomba: 'In Ordnung' }]],
      ['Dodatni podatki', [{ Vorname: 'ja', 'Kühlraum': 'Kalt' }]],
      ['Kontrole', [{ Kontrola: 'In Ordnung', 'Vneseno pozno': 'da' }]],
    ]);
    expect(original[0]![1][0]!['PIN gesetzt']).toBe('ja');

    const m = await person('Izvoz');
    await ctx.app.inject({ method: 'PUT', url: '/api/v1/language', headers: { cookie }, payload: { language: 'sl' } });
    const res = await ctx.app.inject({ url: `/api/v1/persons/${m.id}/export`, headers: { cookie } });
    expect(res.statusCode).toBe(200);
    const z = res.rawPayload;
    const nameLen = z.readUInt16LE(26);
    expect(z.subarray(30, 30 + nameLen).toString()).toBe('daten.json');
    const firstEnd = 30 + nameLen + z.readUInt32LE(18);
    const json = JSON.parse(inflateRawSync(z.subarray(30 + nameLen, firstEnd)).toString());
    expect(json.Stammdaten[0].Nachname).toBe('Izvoz');
    expect(z.readUInt32LE(firstEnd)).toBe(0x04034b50);
    const pdfNameLen = z.readUInt16LE(firstEnd + 26);
    expect(z.subarray(firstEnd + 30, firstEnd + 30 + pdfNameLen).toString()).toBe('auskunft.pdf');
    const pdfStart = firstEnd + 30 + pdfNameLen;
    const pdf = await PDFDocument.load(inflateRawSync(z.subarray(pdfStart, pdfStart + z.readUInt32LE(firstEnd + 18))));
    expect(pdf.getTitle()).toBe('Izpis shranjenih podatkov: Paula Izvoz');
    expect(pdf.getPageCount()).toBeGreaterThan(0);
  });

  it('localises anonymisation blockers while preserving the entered hold reason', async () => {
    const m = await person('Jezik');
    await admin.put(`/persons/${m.id}/legal-hold`, { reason: 'Pravni postopek' });
    await ctx.app.inject({ method: 'PUT', url: '/api/v1/language', headers: { cookie }, payload: { language: 'sl' } });
    expect((await admin.get(`/persons/${m.id}/privacy`)).body.blockers).toEqual(['Prepoved izbrisa: Pravni postopek']);
    const blocked = await admin.post(`/persons/${m.id}/anonymise`, {});
    expect(blocked.status).toBe(409);
    expect(blocked.body.blockers).toEqual(['Prepoved izbrisa: Pravni postopek']);
    expect(blocked.body.detail).toBe('Prepoved izbrisa: Pravni postopek');
    await admin.put(`/persons/${m.id}/legal-hold`, { reason: null });
    const done = await admin.post(`/persons/${m.id}/anonymise`, {});
    expect(done.status).toBe(200);
    expect(done.body.blockers).toEqual(['Oseba je že anonimizirana.']);
    expect((await admin.get(`/persons/${m.id}/privacy`)).body.blockers).toEqual(['Oseba je že anonimizirana.']);
  });

  it('records consent and its withdrawal, which unsubscribes from the newsletter', async () => {
    const m = await person();
    const c = await admin.post(`/persons/${m.id}/consents`, { purpose: 'newsletter', source: 'paper', textVersion: 'Formular 2024' });
    expect(c.status, JSON.stringify(c.body)).toBe(201);
    expect((await admin.post(`/persons/${m.id}/consents`, { purpose: 'newsletter', source: 'paper' })).status).toBe(409); // one live consent per purpose
    expect((await admin.post(`/consents/${c.body.id}/withdraw`, { source: 'portal' })).body.withdrawnSource).toBe('portal');
    expect(await ctx.db.selectFrom('suppression').select('reason').execute()).toEqual([{ reason: 'unsubscribe' }]);
    // Someone else with the same address: a new opt-in does not lift the unsubscribe (it may be theirs).
    const twin = (await admin.post('/persons', { lastName: 'Zwilling', firstName: 'Zoe', email: 'zahler@example.org' })).body;
    await admin.post(`/persons/${m.id}/consents`, { purpose: 'newsletter', source: 'form' });
    expect(await ctx.db.selectFrom('suppression').select('reason').execute()).toEqual([{ reason: 'unsubscribe' }]);
    // The address alone again: the fresh opt-in ends the unsubscribe.
    await ctx.db.updateTable('person').set({ email: null }).where('id', '=', twin.id).execute();
    const live = (await admin.get(`/persons/${m.id}/privacy`)).body.consents.find((x: { purpose: string; withdrawnAt: string | null }) => x.purpose === 'newsletter' && !x.withdrawnAt);
    await admin.post(`/consents/${live.id}/withdraw`, { source: 'portal' });
    await admin.post(`/persons/${m.id}/consents`, { purpose: 'newsletter', source: 'paper' });
    expect(await ctx.db.selectFrom('suppression').select('reason').execute()).toEqual([]);
  });

  it('refuses to anonymise under a hold, then anonymises, scrubs the audit trail and survives a restore', async () => {
    const m = await person();
    await admin.patch(`/persons/${m.id}`, { city: 'Anderswo' });
    await admin.put(`/persons/${m.id}/legal-hold`, { reason: 'Rechtsstreit' });
    const blocked = await admin.post(`/persons/${m.id}/anonymise`, {});
    expect(blocked.status, JSON.stringify(blocked.body)).toBe(409);
    expect(blocked.body.blockers).toEqual(['Löschsperre: Rechtsstreit']);
    await admin.put(`/persons/${m.id}/legal-hold`, { reason: null });

    const done = await admin.post(`/persons/${m.id}/anonymise`, {});
    expect(done.status, JSON.stringify(done.body)).toBe(200);
    expect(done.body.journalWarning).toBe(false);
    expect(await readdir(join(config.filesDir, '.erasure-pending'))).toHaveLength(0);
    const p = await ctx.db.selectFrom('person').selectAll().where('id', '=', m.id).executeTakeFirstOrThrow();
    expect([p.first_name, p.last_name, p.email, p.street]).toEqual([null, 'Anonymisiert', null, null]);
    // Audit entries about the person keep the action, not the values.
    const diffs = await ctx.db.selectFrom('audit_event').select('diff').where('entity_id', '=', m.id).execute();
    expect(diffs.every((d) => d.diff === null)).toBe(true);
    expect((await admin.patch(`/persons/${m.id}`, { city: 'Neu' })).status).toBe(409);

    // Restore of an older backup: the person is back, the erasure log replays.
    await ctx.db.updateTable('person').set({ last_name: 'Zahler', anonymised_at: null }).where('id', '=', m.id).execute();
    const journal = join(config.filesDir, 'erasure-log.jsonl');
    const intact = await readFile(journal);
    await appendFile(journal, '{"o": "kaputt\n');
    await expect(replayErasures(ctx.db, { warn: () => undefined })).rejects.toThrow('neveljavna vrstica');
    expect((await ctx.db.selectFrom('person').select('last_name').where('id', '=', m.id).executeTakeFirstOrThrow()).last_name).toBe('Zahler');
    await writeFile(journal, Buffer.concat([intact, Buffer.from('{"o":')]));
    await expect(replayErasures(ctx.db, { warn: () => undefined })).rejects.toThrow('manjka zaključek');
    await writeFile(journal, Buffer.concat([intact, Buffer.from([0xff, 0x0a])]));
    await expect(replayErasures(ctx.db, { warn: () => undefined })).rejects.toThrow('ni mogoče prebrati');
    await writeFile(journal, intact);
    expect(await replayErasures(ctx.db, { warn: () => undefined })).toBe(1);
    expect((await ctx.db.selectFrom('person').select('last_name').where('id', '=', m.id).executeTakeFirstOrThrow()).last_name).toBe('Anonymisiert');
  });

  it('normalises uppercase UUIDs in the journal and marker', async () => {
    const m = await person('GornjeCrke');
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-uppercase-erasure-'));
    try {
      const done = await admin.post(`/persons/${m.id.toUpperCase()}/anonymise`, {});
      expect(done.status, JSON.stringify(done.body)).toBe(200);
      expect(done.body.journalWarning).toBe(false);
      expect(await readdir(join(config.filesDir, '.erasure-pending'))).toHaveLength(0);
      expect(JSON.parse((await readFile(join(config.filesDir, 'erasure-log.jsonl'), 'utf8')).trim()).p).toBe(m.id);
      expect(await replayErasures(ctx.db, { warn: () => undefined })).toBe(0);
    } finally { config.filesDir = originalDir; }
  });

  it('reports a committed erasure when the journal cannot be saved and repairs it from the current database', async () => {
    const m = await person('NapakaDnevnika');
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-erasure-write-error-'));
    const journal = join(config.filesDir, 'erasure-log.jsonl');
    try {
      await mkdir(journal); // opening a directory for append fails, even when tests run as root
      const done = await admin.post(`/persons/${m.id}/anonymise`, {});
      expect(done.status, JSON.stringify(done.body)).toBe(200);
      expect(done.body.journalWarning).toBe(true);
      expect(await readdir(join(config.filesDir, '.erasure-pending'))).toHaveLength(1);
      const row = await ctx.db.selectFrom('person').select(['organization_id', 'last_name', 'anonymised_at']).where('id', '=', m.id).executeTakeFirstOrThrow();
      expect(row.last_name).toBe('Anonymisiert');
      expect(row.anonymised_at).not.toBeNull();
      expect(await ctx.db.selectFrom('erasure_log').select('person_id').where('person_id', '=', m.id).executeTakeFirst()).toBeDefined();
      await rm(journal, { recursive: true });
      expect(await replayErasures(ctx.db, { warn: () => undefined })).toBe(0);
      const lines = (await readFile(journal, 'utf8')).trim().split('\n').map((line) => JSON.parse(line));
      expect(lines).toContainEqual(expect.objectContaining({ o: row.organization_id, p: m.id }));
      expect(await readdir(join(config.filesDir, '.erasure-pending'))).toHaveLength(0);
    } finally { config.filesDir = originalDir; }
  });

  it('replays a DB-only erasure before clearing its pending marker', async () => {
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-pending-replay-'));
    try {
      const m = await person('Vrnjena');
      const { organization_id: org } = await ctx.db.selectFrom('person').select('organization_id').where('id', '=', m.id).executeTakeFirstOrThrow();
      await ctx.db.insertInto('erasure_log').values({ organization_id: org, person_id: m.id }).execute();
      await markErasurePending(org, m.id);
      expect(await replayErasures(ctx.db, { warn: () => undefined })).toBe(1);
      const row = await ctx.db.selectFrom('person').select(['last_name', 'anonymised_at']).where('id', '=', m.id).executeTakeFirstOrThrow();
      expect(row.last_name).toBe('Anonymisiert');
      expect(row.anonymised_at).not.toBeNull();
      expect(await readdir(join(config.filesDir, '.erasure-pending'))).toHaveLength(0);
    } finally { config.filesDir = originalDir; }
  });

  it('replays a newer journal after the snapshot and honours a later purge withdrawal', async () => {
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-restore-journal-'));
    try {
      const m = await person('Obnovljena');
      const { organization_id: org } = await ctx.db.selectFrom('person').select('organization_id').where('id', '=', m.id).executeTakeFirstOrThrow();
      const journal = join(config.filesDir, 'erasure-log.jsonl');
      await writeFile(journal, JSON.stringify({ o: org, purge: true }) + '\n'); // snapshot journal
      await appendFile(journal, JSON.stringify({ o: org, purge: false }) + '\n' + JSON.stringify({ o: org, p: m.id }) + '\n'); // newer journal
      expect(await replayErasures(ctx.db, { warn: () => undefined })).toBe(1);
      expect(await ctx.db.selectFrom('organization').select('id').where('id', '=', org).executeTakeFirst()).toBeDefined();
      expect((await ctx.db.selectFrom('person').select('last_name').where('id', '=', m.id).executeTakeFirstOrThrow()).last_name).toBe('Anonymisiert');
      expect(await replayErasures(ctx.db, { warn: () => undefined })).toBe(0);
    } finally { config.filesDir = originalDir; }
  });

  it('refuses to begin erasure if its pending marker cannot be created', async () => {
    const m = await person('Ostane');
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-pending-create-failure-'));
    try {
      await writeFile(join(config.filesDir, '.erasure-pending'), 'not a directory');
      const result = await admin.post(`/persons/${m.id}/anonymise`, {});
      expect(result.status).toBe(500);
      const row = await ctx.db.selectFrom('person').select(['last_name', 'anonymised_at']).where('id', '=', m.id).executeTakeFirstOrThrow();
      expect(row).toEqual({ last_name: 'Ostane', anonymised_at: null });
      expect(await ctx.db.selectFrom('erasure_log').select('person_id').where('person_id', '=', m.id).executeTakeFirst()).toBeUndefined();
    } finally { config.filesDir = originalDir; }
  });

  it('does not mistake a different organisation journal entry for the actual DB erasure', async () => {
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-erasure-org-pair-'));
    try {
      const m = await person('NapacenObrat');
      const { organization_id: org } = await ctx.db.selectFrom('person').select('organization_id').where('id', '=', m.id).executeTakeFirstOrThrow();
      const journal = join(config.filesDir, 'erasure-log.jsonl');
      await writeFile(journal, JSON.stringify({ o: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', p: m.id }) + '\n');
      await ctx.db.insertInto('erasure_log').values({ organization_id: org, person_id: m.id }).execute();
      expect(await replayErasures(ctx.db, { warn: () => undefined })).toBe(1);
      const lines = (await readFile(journal, 'utf8')).trim().split('\n').map((line) => JSON.parse(line));
      expect(lines).toContainEqual(expect.objectContaining({ o: org, p: m.id }));
      expect((await ctx.db.selectFrom('person').select('last_name').where('id', '=', m.id).executeTakeFirstOrThrow()).last_name).toBe('Anonymisiert');
    } finally { config.filesDir = originalDir; }
  });

  it('does not turn an uncommitted erasure intent into a deletion or serve an uncertain restore', async () => {
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-pending-erasure-'));
    try {
      const m = await person('Ohranjena');
      const row = await ctx.db.selectFrom('person').select('organization_id').where('id', '=', m.id).executeTakeFirstOrThrow();
      await markErasurePending(row.organization_id, m.id); // crash before DB commit, or stale restored DB
      await expect(replayErasures(ctx.db, { warn: () => undefined })).rejects.toThrow('Nerešene oznake');
      expect((await ctx.db.selectFrom('person').select(['last_name', 'anonymised_at']).where('id', '=', m.id).executeTakeFirstOrThrow())).toEqual({ last_name: 'Ohranjena', anonymised_at: null });
      expect(await readdir(join(config.filesDir, '.erasure-pending'))).toHaveLength(1);
    } finally { config.filesDir = originalDir; }
  });

  it('blocks startup when an intent marker is incomplete or unexpected', async () => {
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-corrupt-pending-'));
    try {
      const dir = join(config.filesDir, '.erasure-pending');
      await mkdir(dir);
      await writeFile(join(dir, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.json'), '{');
      await expect(replayErasures(ctx.db, { warn: () => undefined })).rejects.toThrow('Neberljiva oznaka');
    } finally { config.filesDir = originalDir; }
  });

  it('blocks replay when the journal path cannot be read rather than treating it as absent', async () => {
    const originalDir = config.filesDir;
    config.filesDir = await mkdtemp(join(tmpdir(), 'ov-unreadable-journal-'));
    try {
      await mkdir(join(config.filesDir, 'erasure-log.jsonl'));
      await expect(replayErasures(ctx.db, { warn: () => undefined })).rejects.toThrow('ni mogoče prebrati');
    } finally { config.filesDir = originalDir; }
  });

  it('exports what is stored about a person, only for admins, and lists archived persons due for erasure', async () => {
    const m = await person('Export');
    await admin.post(`/persons/${m.id}/consents`, { purpose: 'photos', source: 'paper' });
    await admin.post('/tasks', { title: 'Anrufen', personId: m.id });
    const res = await ctx.app.inject({ url: `/api/v1/persons/${m.id}/export`, headers: { cookie } });
    expect(res.statusCode).toBe(200);
    const z = res.rawPayload;
    const nameLen = z.readUInt16LE(26);
    expect(z.subarray(30, 30 + nameLen).toString()).toBe('daten.json');
    const json = JSON.parse(inflateRawSync(z.subarray(30 + nameLen, 30 + nameLen + z.readUInt32LE(18))).toString());
    expect(json.Stammdaten[0].Nachname).toBe('Export');
    expect(json.Einwilligungen).toHaveLength(1);
    expect(json.Aufgaben).toHaveLength(1);
    const staff = await userWithRole(ctx.app, cookie, 'Mitarbeiter:in');
    expect((await ctx.app.inject({ url: `/api/v1/persons/${m.id}/export`, headers: { cookie: staff } })).statusCode).toBe(403);

    await admin.post(`/persons/${m.id}/archive`, {});
    expect((await admin.get('/privacy/review')).body.items).toEqual([]); // archived today: not due yet
    // Back-date the archiving; the updated_at trigger only moves forward, so it is off for this one update.
    await ctx.db.transaction().execute(async (tx) => {
      await sql`set local session_replication_role = replica`.execute(tx);
      await tx.updateTable('person').set({ updated_at: new Date(Date.now() - 25 * 30 * 86_400_000) }).where('id', '=', m.id).execute();
    });
    const review = (await admin.get('/privacy/review')).body;
    expect(review.items.map((i: { name: string }) => i.name)).toEqual(['Export, Paula']);
  });

  it('covers every table that points at a person in the Art. 15 export or names why not', async () => {
    const { rows } = await sql<{ table: string }>`
      select distinct cl.relname as table from pg_constraint c join pg_class cl on cl.oid = c.conrelid
      where c.contype = 'f' and c.confrelid = 'person'::regclass`.execute(ctx.db);
    const covered = new Set([...ART15_TABLES, ...Object.keys(ART15_NOT_EXPORTED)]);
    expect(rows.map((r) => r.table).filter((t) => !covered.has(t))).toEqual([]);
  });

  it('keeps idempotency keys through an anonymisation, so a retry is not done twice', async () => {
    const key = 'retry-key-0001';
    const create = () => ctx.app.inject({ method: 'POST', url: '/api/v1/persons', headers: { cookie, 'idempotency-key': key }, payload: { lastName: 'Retry' } });
    expect((await create()).statusCode).toBe(201);
    const count = async () => (await ctx.db.selectFrom('person').select('id').execute()).length;
    const before = await count();
    const other = await person('Andere');
    expect((await admin.post(`/persons/${other.id}/anonymise`, {})).status).toBe(200);
    const again = await create();
    expect(again.statusCode, again.body).toBe(409);
    expect(again.json().type).toMatch(/idempotency-already-done$/);
    expect(await count()).toBe(before + 1);
  });
});
