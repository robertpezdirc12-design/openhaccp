import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { orgDay } from '../../src/server/haccp/due.ts';
import { loadExport } from '../../src/server/haccp-export/data.ts';
import { loadEntryDoc, entryContent } from '../../src/server/pdf/entry.ts';
import { reset, testApp } from '../helpers.ts';
import { haccpOrg } from './fixtures.ts';

const ctx = await testApp();
afterAll(() => ctx.close());

let k: Awaited<ReturnType<typeof haccpOrg>>;
beforeEach(async () => {
  await reset(ctx.db);
  k = await haccpOrg(ctx);
});

/** Kühlschrank 1 at 9.1 °C (limit 7 °C) with an immediate action, recorded by Sami (staff). */
async function warmFridge(at: Date | string = new Date()) {
  const { deviationId, entry } = await k.recordAt(at, { templateId: k.templates.chill, equipmentId: k.equipment.fridge, values: { temp: 9.1, door_seal_ok: true }, correctiveAction: { key: 'adjust' } }, 'staff');
  return { id: deviationId!, entry };
}
const audits = async (entityId: string) => (await ctx.db.selectFrom('audit_event').select('action').where('entity_id', '=', entityId).orderBy('id').execute()).map((a) => a.action);

describe('deviations list and detail', () => {
  it('lists open ones first, newest first, and shows the entry with the action', async () => {
    const old = await warmFridge('2026-11-01T07:00:00Z');
    const closed = await warmFridge('2026-11-02T07:00:00Z');
    const fresh = await warmFridge(new Date());
    expect((await k.as('lead').post(`/deviations/${closed.id}/close`, { note: 'Regler getauscht' })).status).toBe(200);

    const list = await k.as('staff').get('/deviations');
    expect(list.status).toBe(200);
    expect(list.body.items.map((d: { id: string }) => d.id)).toEqual([fresh.id, old.id, closed.id]);
    expect(list.body.items[0]).toMatchObject({ status: 'open', equipmentName: 'Kühlschrank 1', templateName: 'Kühltemperatur', summary: 'Kühlschrank 1: 9,1 °C über 7,0 °C', correctiveAction: { key: 'adjust' } });
    expect((await k.as('staff').get('/deviations?status=closed')).body.items.map((d: { id: string }) => d.id)).toEqual([closed.id]);

    const detail = await k.as('reader').get(`/deviations/${old.id}`);
    expect(detail.status).toBe(200);
    expect(detail.headers.etag).toBe(`"${detail.body.deviation.version}"`);
    expect(detail.body.entry).toMatchObject({ id: old.entry.id, outcome: 'deviation', deviationId: old.id });
    expect(detail.body.followUpEntry).toBeNull();
  });

  it('localizes generated summaries across views but preserves edits and stored evidence', async () => {
    const d = await warmFridge(new Date(Date.now() - 60_000));
    const original = await ctx.db.selectFrom('deviation').select(['summary', 'corrective_action']).where('id', '=', d.id).executeTakeFirstOrThrow();
    await ctx.app.inject({ method: 'PUT', url: '/api/v1/language', headers: { cookie: k.cookies.owner }, payload: { language: 'sl' } });
    const list = await k.as('owner').get('/deviations');
    const item = list.body.items.find((x: { id: string }) => x.id === d.id);
    expect(item).toMatchObject({ templateName: 'Temperatura hladilnika', summary: 'Kühlschrank 1: 9,1 °C nad 7,0 °C' });
    const detail = await k.as('owner').get(`/deviations/${d.id}`);
    expect(detail.body.deviation.summary).toBe(item.summary);
    expect(detail.body.entry.hash).toBe(d.entry.hash);
    const rec = await k.as('owner').get(`/record/entries/${d.entry.id}`);
    expect(rec.body.deviation.summary).toBe(item.summary);
    const pdf = entryContent((await loadEntryDoc(ctx.db, k.org, d.entry.id, false, 'sl'))!);
    expect(JSON.stringify(pdf)).toContain(item.summary);
    const today = await orgDay(ctx.db, k.org);
    const exp = await loadExport(ctx.db, k.org, { from: today, to: today, includeStaff: false }, 'sl');
    expect(exp.deviations.find((x) => x.id === d.id)?.summary).toBe(item.summary);
    expect(await ctx.db.selectFrom('deviation').select(['summary', 'corrective_action']).where('id', '=', d.id).executeTakeFirstOrThrow()).toEqual(original);
    await ctx.db.updateTable('deviation').set({ summary: 'Ročno spremenjen opis' }).where('id', '=', d.id).execute();
    expect((await k.as('owner').get(`/deviations/${d.id}`)).body.deviation.summary).toBe('Ročno spremenjen opis');
    expect((await k.as('reader').get(`/deviations/${d.id}`)).body.deviation.summary).toBe('Ročno spremenjen opis');
  });

  it('translates generated boolean summaries but keeps a user-written action verbatim', async () => {
    const { deviationId } = await k.recordAt(new Date(Date.now() - 60_000), { templateId: k.templates.chill, equipmentId: k.equipment.fridge, values: { temp: 4, door_seal_ok: false }, correctiveAction: { key: 'adjust', text: 'Ročni ukrep: preveriti vrata' } });
    await ctx.app.inject({ method: 'PUT', url: '/api/v1/language', headers: { cookie: k.cookies.owner }, payload: { language: 'sl' } });
    const out = await k.as('owner').get(`/deviations/${deviationId}`);
    expect(out.body.deviation.summary).toBe('Kühlschrank 1: Vrata dobro tesnijo: Ne');
    expect(out.body.deviation.correctiveAction.text).toBe('Ročni ukrep: preveriti vrata');
  });

  it('pages with a cursor across open and closed', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 52; i++) ids.push((await warmFridge(new Date(Date.now() - (52 - i) * 60_000))).id);
    await k.as('owner').post(`/deviations/${ids[51]}/close`, { note: 'Erledigt, Tür eingestellt' });
    const p1 = await k.as('owner').get('/deviations');
    expect(p1.body.items).toHaveLength(50);
    expect(p1.body.items[0].id).toBe(ids[50]);
    const p2 = await k.as('owner').get(`/deviations?cursor=${p1.body.nextCursor}`);
    expect(p2.body.items.map((d: { id: string }) => d.id)).toEqual([ids[0], ids[51]]);
    expect(p2.body.nextCursor).toBeNull();
  });
});

describe('note', () => {
  it('needs If-Match, refuses a stale version and audits the change', async () => {
    const d = await warmFridge();
    const read = await k.as('lead').get(`/deviations/${d.id}`);
    const url = `/api/v1/deviations/${d.id}`;
    const patch = (ifMatch?: string) => ctx.app.inject({ method: 'PATCH', url, headers: { cookie: k.cookies.lead, ...(ifMatch ? { 'if-match': ifMatch } : {}) }, payload: { note: 'Techniker bestellt' } });
    expect((await patch()).statusCode).toBe(428);
    const ok = await patch(read.headers.etag as string);
    expect(ok.statusCode).toBe(200);
    expect(ok.json().deviation.note).toBe('Techniker bestellt');
    expect((await patch(read.headers.etag as string)).statusCode).toBe(412);
    expect(await audits(d.id)).toEqual(['deviation.created', 'deviation.updated']);
    expect((await k.as('staff').patch(`/deviations/${d.id}`, { note: 'x' })).status).toBe(403);
  });
});

describe('follow-up and close', () => {
  it('creates a follow-up due on Heute, links its entry, and only then lets the lead close', async () => {
    const d = await warmFridge();
    const at = new Date(Date.now() + 30 * 60_000);
    const fu = await k.as('lead').post(`/deviations/${d.id}/follow-up`, { dueAt: at.toISOString() });
    expect(fu.status, JSON.stringify(fu.body)).toBe(200);
    expect(fu.body.deviation).toMatchObject({ followUpRequired: true, followUpDueAt: at.toISOString(), followUpEntryId: null });
    expect((await k.as('lead').post(`/deviations/${d.id}/follow-up`, { dueAt: at.toISOString() })).body.type).toContain('follow-up-exists');

    const due = await ctx.db.selectFrom('check_due').selectAll().where('id', '=', fu.body.deviation.followUpDueId).executeTakeFirstOrThrow();
    expect(due).toMatchObject({ template_id: k.templates.chill, equipment_id: k.equipment.fridge, status: 'open', follow_up_of_deviation_id: d.id });

    const early = await k.as('lead').post(`/deviations/${d.id}/close`, { note: 'Passt wieder' });
    expect(early.status).toBe(409);
    expect(early.body.type).toContain('follow-up-open');

    // The follow-up is due in 30 minutes; measured now it still lands on that due.
    const rec = await k.as('staff').post('/checks/entries', { templateId: k.templates.chill, equipmentId: k.equipment.fridge, dueId: due.id, performedAt: new Date().toISOString(), values: { temp: 4.2, door_seal_ok: true } });
    expect(rec.status, JSON.stringify(rec.body)).toBe(201);
    const after = await k.as('lead').get(`/deviations/${d.id}`);
    expect(after.body.followUpEntry).toMatchObject({ id: rec.body.id, outcome: 'ok' });

    expect((await k.as('staff').post(`/deviations/${d.id}/close`, { note: 'Passt wieder' })).status).toBe(403);
    const staffTry = await k.as('staff').post(`/deviations/${d.id}/close`, { note: 'Passt wieder' });
    expect(JSON.stringify(staffTry.body)).toContain('deviations');

    const closed = await k.as('lead').post(`/deviations/${d.id}/close`, { note: 'Türdichtung getauscht, Nachmessung 4 °C' });
    expect(closed.status).toBe(200);
    expect(closed.body.deviation).toMatchObject({ status: 'closed', closedBy: expect.any(String), closeNote: 'Türdichtung getauscht, Nachmessung 4 °C' });
    expect((await k.as('lead').post(`/deviations/${d.id}/close`, { note: 'Nochmal' })).body.type).toContain('deviation-closed');
    expect(await audits(d.id)).toEqual(['deviation.created', 'deviation.follow_up', 'deviation.closed']);
  });

  it('refuses a follow-up in the past, a too-short close note, and counts open deviations for the navigation', async () => {
    const a = await warmFridge();
    await warmFridge();
    expect((await k.as('owner').post(`/deviations/${a.id}/follow-up`, { dueAt: new Date(Date.now() - 3_600_000).toISOString() })).body.type).toContain('follow-up-in-past');
    expect((await k.as('owner').post(`/deviations/${a.id}/close`, { note: 'ok' })).status).toBe(400);
    expect((await k.as('owner').get('/overview/counts')).body.openDeviations).toBe(2);
    await k.as('owner').post(`/deviations/${a.id}/close`, { note: 'Regler nachgestellt' });
    expect((await k.as('owner').get('/overview/counts')).body.openDeviations).toBe(1);
  });
});
