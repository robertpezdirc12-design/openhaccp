import { addDays } from '../../src/shared/dates.ts';
import { ALLERGENS } from '../../src/shared/haccp/labels.ts';
import { orgToday } from '../../src/server/tenant.ts';
import { createHash } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { recordEntry } from '../../src/server/haccp/entries.ts';
import { loadExport } from '../../src/server/haccp-export/data.ts';
import { csvCell } from '../../src/server/haccp-export/csv.ts';
import { inspectionDoc } from '../../src/server/pdf/inspection.ts';
import { reset, testApp } from '../helpers.ts';
import { actorOf, haccpOrg } from './fixtures.ts';

const ctx = await testApp();
afterAll(() => ctx.close());

let k: Awaited<ReturnType<typeof haccpOrg>>;
const NOV = { from: '2026-11-01', to: '2026-11-30' };

/** November: one entry later corrected, one saved late, one deviation. December: one entry outside the range. */
async function november() {
  const chill = (temp: number) => ({ templateId: k.templates.chill, equipmentId: k.equipment.fridge, values: { temp, door_seal_ok: true } });
  const first = await k.recordAt('2026-11-10T08:00:00Z', chill(4));
  await k.recordAt('2026-11-11T12:00:00Z', { ...chill(5), performedAt: '2026-11-11T09:00:00Z' });
  await k.recordAt('2026-11-12T08:00:00Z', { ...chill(9.1), correctiveAction: { key: 'adjust' } });
  await k.recordAt('2026-12-02T08:00:00Z', chill(3));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-10T08:20:00Z'));
  try {
    await recordEntry(ctx.db, await actorOf(ctx.db, k.users.owner), { templateId: k.templates.chill, performedAt: '2026-11-10T08:00:00Z', values: { temp: 3.5, door_seal_ok: true } }, { entryId: first.entry.id, reason: 'Komma vergessen' });
  } finally {
    vi.useRealTimers();
  }
}

beforeEach(async () => {
  await reset(ctx.db);
  k = await haccpOrg(ctx);
  await november();
});

describe('inspector PDF', () => {
  it('numbers each export per year and audits range, head hash and checksum', async () => {
    const a = await ctx.app.inject({ method: 'POST', url: '/api/v1/exports/inspection.pdf', headers: { cookie: k.cookies.owner, 'content-type': 'application/json' }, payload: NOV });
    expect(a.statusCode).toBe(200);
    expect(a.headers['content-type']).toBe('application/pdf');
    expect(a.rawPayload.subarray(0, 5).toString()).toBe('%PDF-');
    expect(a.headers['x-export-number']).toBe('2026-0001');
    const b = await ctx.app.inject({ method: 'POST', url: '/api/v1/exports/inspection.pdf', headers: { cookie: k.cookies.owner, 'content-type': 'application/json' }, payload: NOV });
    expect(b.headers['x-export-number']).toBe('2026-0002');

    const ev = await ctx.db.selectFrom('audit_event').select(['diff', 'actor_label']).where('action', '=', 'export.inspector_pdf').orderBy('at').execute();
    expect(ev).toHaveLength(2);
    const diff = ev[0]!.diff as Record<string, unknown>;
    const head = await ctx.db.selectFrom('check_entry').select(['seq', 'hash']).where('organization_id', '=', k.org).orderBy('seq', 'desc').limit(1).executeTakeFirstOrThrow();
    expect(diff).toMatchObject({ number: '2026-0001', from: NOV.from, to: NOV.to, headSeq: head.seq, headHash: head.hash, chainOk: true, sha256: createHash('sha256').update(a.rawPayload).digest('hex') });
    expect(ev[0]!.actor_label).toBe('Erika Mustermann');
  });

  it('shows late and corrected marks, the old value with the reason, deviations and an intact chain', async () => {
    const data = await loadExport(ctx.db, k.org, { ...NOV, includeStaff: true });
    const doc = inspectionDoc(data, { number: '2026-0009', createdAt: new Date(), createdBy: 'Erika Mustermann' });
    const text = JSON.stringify(doc);
    const chill = doc.sections.find((s) => s.heading === 'Kühltemperatur')!;
    expect(chill.rows).toHaveLength(3);
    expect(chill.rows.map((r) => r.marks)).toEqual(['korrigiert (vorher: Temperatur 4,0 °C · Tür schließt dicht Ja; Grund: Komma vergessen)', 'nachgetragen', '']);
    expect(chill.rows[0]!.values).toContain('3,5 °C');
    expect([...chill.flagged!]).toEqual([2]);
    expect(chill.rows[2]!.action).toBe('Regler nachgestellt, in 30 Minuten erneut messen');
    expect(chill.note).toContain('Tier-LMHV');
    expect(doc.sections.find((s) => s.heading === 'Abweichungen')!.rows).toHaveLength(1);
    expect(text).toContain('Kette rechnerisch stimmig: 5 Einträge geprüft');
    expect(text).toContain('Nachweise des Teams');
    expect(text).not.toContain('2026-12-02');
    expect(doc.footer).toContain('Export 2026-0009');
  });

  it('uses currently valid allergens, labels unknown dishes, and chooses legal context independently of language', async () => {
    const today = await orgToday(ctx.db, k.org);
    const set = (milk: boolean) => Object.fromEntries(ALLERGENS.map((key) => [key, key === 'milk' && milk ? { contains: true, source: 'Milk' } : { contains: false }]));
    const dish = (await k.as('owner').post('/allergens/dishes', { name: 'Today', validFrom: today, allergens: set(true) })).body.dish;
    expect((await k.as('owner').post(`/allergens/dishes/${dish.id}/versions`, { validFrom: addDays(today, 3), allergens: set(false) })).status).toBe(201);
    expect((await k.as('owner').post('/allergens/dishes', { name: 'Future', validFrom: addDays(today, 3), allergens: set(false) })).status).toBe(201);
    for (const jurisdiction of [null, 'SI', 'DE'] as const) {
      await ctx.db.updateTable('haccp_settings').set({ allergen_jurisdiction: jurisdiction }).where('organization_id', '=', k.org).execute();
      const data = await loadExport(ctx.db, k.org, { ...NOV, includeStaff: true, includeAllergens: true }, 'sl');
      expect(data.allergens?.find((a) => a.name === 'Today')).toMatchObject({ available: true, contains: ['Mleko'] });
      expect(data.allergens?.find((a) => a.name === 'Future')).toMatchObject({ available: false, contains: [] });
      const rendered = JSON.stringify(inspectionDoc(data, { number: '1', createdAt: new Date(), createdBy: 'Test', lang: 'sl' }));
      expect(rendered).toContain('Ni veljavnih ali popolnih podatkov');
      expect(rendered).toContain('nemških predpisih');
      if (jurisdiction === 'SI') expect(rendered).toContain('slovenska Uredba o informacijah');
      if (jurisdiction === null) expect(rendered).toContain('Država ni izbrana');
      if (jurisdiction === 'DE') expect(rendered).toContain('LMIDV');
    }
  });

  it('uses manual staff reminders in inspector data and keeps detailed training opt-in', async () => {
    const today = await orgToday(ctx.db, k.org);
    await k.as('lead').patch('/staff/settings', { dueMode: 'manual' });
    await k.as('lead').post(`/staff/${k.persons.cook}/records`, { kind: 'other_training', doneOn: today, topics: 'Higiena živil' });
    const data = await loadExport(ctx.db, k.org, { ...NOV, includeStaff: true }, 'sl');
    expect(data.staff?.every((p) => p.records.every((r) => r.kind === 'other_training'))).toBe(true);
    expect(data.staffTraining).toBeNull();
    const document = JSON.stringify(inspectionDoc(data, { number: '1', createdAt: new Date(), createdBy: 'Test', lang: 'sl' }));
    expect(document).toContain('V ročnem načinu so ti stolpci prazni');
    expect(document).not.toContain('Higiena živil');
    const withTraining = await loadExport(ctx.db, k.org, { ...NOV, includeStaff: true, includeStaffTraining: true }, 'sl');
    expect(withTraining.staffTraining).toEqual(expect.arrayContaining([expect.objectContaining({ topics: 'Higiena živil' })]));
  });

  it('includes other training only by explicit choice, without notes or files, with separate staff permission', async () => {
    const today = await orgToday(ctx.db, k.org);
    const future = addDays(today, 365);
    const response = await k.as('lead').post(`/staff/${k.persons.cook}/records`, { kind: 'other_training', doneOn: today, nextDueOn: future, topics: 'Higiena živil', issuer: 'Izvajalec', durationMinutes: 90, note: 'PRIVATE NOTE' });
    expect(response.status).toBe(201);
    await k.as('lead').post(`/staff/${k.persons.staff}/records`, { kind: 'other_training', doneOn: today, topics: 'Inactive training' });
    await ctx.db.updateTable('person').set({ staff_active: false }).where('id', '=', k.persons.staff).execute();
    const base = { ...NOV, includeStaff: false, siteId: null };
    const no = await loadExport(ctx.db, k.org, base, 'sl');
    expect(no.staffTraining).toBeNull();
    const yes = await loadExport(ctx.db, k.org, { ...base, includeStaffTraining: true }, 'sl');
    expect(yes.staffTraining).toHaveLength(1);
    expect(yes.staffTraining![0]).toMatchObject({ topics: 'Higiena živil', issuer: 'Izvajalec', doneOn: today, nextDueOn: future, durationMinutes: 90 });
    const rendered = JSON.stringify(inspectionDoc(yes, { number: '1', createdAt: new Date(), createdBy: 'Test', lang: 'sl' }));
    expect(rendered).toContain('Higiena živil');
    expect(rendered).toContain('Druga evidentirana usposabljanja');
    expect(rendered).not.toContain('PRIVATE NOTE');
    expect(rendered).not.toContain('Inactive training');
    const pdf = await ctx.app.inject({ method: 'POST', url: '/api/v1/exports/inspection.pdf', headers: { cookie: k.cookies.owner }, payload: { ...base, includeStaffTraining: true, language: 'sl' } });
    expect(pdf.statusCode).toBe(200);
    const audit = await ctx.db.selectFrom('audit_event').select('diff').where('action', '=', 'export.inspector_pdf').orderBy('at', 'desc').executeTakeFirstOrThrow();
    expect(audit.diff).toMatchObject({ includeStaffTraining: true });
    const role = await ctx.db.insertInto('role').values({ organization_id: k.org, builtin_key: null, name: 'Export only', permissions: { exports: 'read', staff: 'none' } }).returning('id').executeTakeFirstOrThrow();
    await ctx.db.updateTable('role_grant').set({ role_id: role.id }).where('user_id', '=', k.users.reader).execute();
    const without = await ctx.app.inject({ method: 'POST', url: '/api/v1/exports/inspection.pdf', headers: { cookie: k.cookies.reader }, payload: base });
    expect(without.statusCode).toBe(200);
    const forbidden = await ctx.app.inject({ method: 'POST', url: '/api/v1/exports/inspection.pdf', headers: { cookie: k.cookies.reader }, payload: { ...base, includeStaffTraining: true } });
    expect(forbidden.statusCode).toBe(403);
  });

  it('localizes Slovenian exports without changing historical entries or free text', async () => {
    const before = await ctx.db.selectFrom('check_entry').select(['id', 'values', 'hash']).where('organization_id', '=', k.org).orderBy('seq').execute();
    const data = await loadExport(ctx.db, k.org, { ...NOV, includeStaff: false }, 'sl');
    const section = data.templates.find((t) => t.id === k.templates.chill)!;
    expect(section.name).toBe('Temperatura hladilnika');
    expect(section.entries[0]!.values).toContain('Vrata dobro tesnijo Da');
    expect(section.entries[0]!.correction?.before).toContain('Vrata dobro tesnijo Da');
    expect(section.entries[0]!.correction?.reason).toBe('Komma vergessen');
    expect(section.entries[0]!.day).toBe('10. 11. 2026');
    expect(data.chain.ok).toBe(true);
    const rendered = inspectionDoc(data, { number: '1', createdAt: new Date(), createdBy: 'Preverjevalec', lang: 'sl' });
    expect(JSON.stringify(rendered)).toContain('01. 11. 2026');
    expect(JSON.stringify(rendered)).toContain('30. 11. 2026');
    const csv = await k.as('owner').get(`/exports/checks.csv?from=${NOV.from}&to=${NOV.to}&language=sl`);
    expect(csv.status).toBe(200);
    expect(csv.body).toContain('Temperatura hladilnika');
    expect(csv.body).toContain('Vrata dobro tesnijo Da');
    expect(csv.body).toContain('Komma vergessen');
    const lines = (csv.body as string).slice(1).trim().split('\r\n').map((line) => line.split(';'));
    expect(lines.find((line) => line[0] === '2')![3]).toBe('da');
    expect(lines.find((line) => line[0] === '3')![9]).toBe('Odstopanje');
    const german = await k.as('owner').get(`/exports/checks.csv?from=${NOV.from}&to=${NOV.to}&language=de`);
    expect(german.body).toContain('Kühltemperatur');
    expect(german.body).toContain('Tür schließt dicht Ja');
    const english = await k.as('owner').get(`/exports/checks.csv?from=${NOV.from}&to=${NOV.to}&language=en`);
    expect(english.body).toContain('Tür schließt dicht Ja');
    const xlsx = await ctx.app.inject({ url: `/api/v1/exports/checks.xlsx?from=${NOV.from}&to=${NOV.to}&language=sl`, headers: { cookie: k.cookies.owner } });
    expect(xlsx.statusCode).toBe(200);
    expect(xlsx.rawPayload.subarray(0, 2).toString()).toBe('PK');
    expect(await ctx.db.selectFrom('check_entry').select(['id', 'values', 'hash']).where('organization_id', '=', k.org).orderBy('seq').execute()).toEqual(before);
  });

  it('refuses more than 366 days and lets a reader download but not staff', async () => {
    const long = await k.as('owner').post('/exports/inspection.pdf', { from: '2026-01-01', to: '2027-01-02' });
    expect(long.status).toBe(400);
    expect(JSON.stringify(long.body)).toContain('366');
    const ok366 = await ctx.app.inject({ method: 'POST', url: '/api/v1/exports/inspection.pdf', headers: { cookie: k.cookies.reader, 'content-type': 'application/json' }, payload: { from: '2026-01-01', to: '2027-01-01' } });
    expect(ok366.statusCode).toBe(200);
    expect((await k.as('staff').post('/exports/inspection.pdf', NOV)).status).toBe(403);
    const tpl = await k.as('reader').get('/exports/templates');
    expect(tpl.body.map((t: { id: string }) => t.id)).toContain(k.templates.chill);
    expect((await k.as('staff').get('/exports/templates')).status).toBe(403);
    expect((await k.as('owner').post('/exports/inspection.pdf', { ...NOV, templateIds: ['00000000-0000-4000-8000-000000000000'] })).status).toBe(422);
  });
});

describe('CSV', () => {
  it('lists every entry with number, flags, correction reference and hash, and audits the export', async () => {
    const res = await k.as('owner').get(`/exports/checks.csv?from=${NOV.from}&to=${NOV.to}`);
    expect(res.status).toBe(200);
    const csv = res.body as string;
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lines = csv.slice(1).trim().split('\r\n').map((l) => l.split(';'));
    expect(lines[0]![0]).toBe('Nr.');
    expect(lines.slice(1).map((l) => l[0])).toEqual(['1', '5', '2', '3']);
    const hashes = await ctx.db.selectFrom('check_entry').select(['seq', 'hash']).where('organization_id', '=', k.org).execute();
    for (const l of lines.slice(1)) expect(l.at(-1)).toBe(hashes.find((h) => String(h.seq) === l[0])!.hash);
    const corr = lines.find((l) => l[0] === '5')!;
    expect(corr[11]).toBe('1');
    expect(corr[12]).toBe('Komma vergessen');
    expect(lines.find((l) => l[0] === '1')![13]).toBe('ja');
    expect(lines.find((l) => l[0] === '2')![3]).toBe('ja');
    const ev = await ctx.db.selectFrom('audit_event').select('diff').where('action', '=', 'export.csv').executeTakeFirstOrThrow();
    expect(ev.diff).toMatchObject({ from: NOV.from, to: NOV.to, rows: 4 });
  });

  it('defuses spreadsheet formulas and quotes separators', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell('−18,0 °C')).toBe('−18,0 °C');
  });
});
