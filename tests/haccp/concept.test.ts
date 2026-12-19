import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays } from '../../src/shared/dates.ts';
import { loadExport } from '../../src/server/haccp-export/data.ts';
import { orgToday } from '../../src/server/tenant.ts';
import { reset, testApp } from '../helpers.ts';
import { haccpOrg } from './fixtures.ts';

// The business-type packs come from lane L7; the test pack stands in for the Imbiss starter.
vi.mock('../../src/server/packs/index.ts', async () => {
  const { testPack } = await import('../../src/server/packs/test-pack.ts');
  return { PACKS: [testPack], packByKey: (key: string) => (key === 'imbiss' || key === 'test' ? testPack : undefined) };
});

const ctx = await testApp();
afterAll(() => ctx.close());

let k: Awaited<ReturnType<typeof haccpOrg>>;
let today: string;
beforeEach(async () => {
  await reset(ctx.db);
  k = await haccpOrg(ctx);
  today = await orgToday(ctx.db, k.org);
});

const garen = { processStep: 'Garen', hazard: 'Salmonellen überleben im Kern', hazardKind: 'biological', controlMeasure: 'Durchgaren', classification: 'CCP', criticalLimit: 'Kern mindestens 72 °C für 2 Minuten', monitoring: 'Einstichthermometer je Charge', correctiveAction: 'Weitergaren und erneut messen' };
const kuehlen = { processStep: 'Kühllagern', hazard: 'Keimvermehrung', hazardKind: 'biological', controlMeasure: 'Kühlschrank höchstens 7 °C', classification: 'PRP' };

/** Saves the draft with the ETag it carries. */
async function save(body: object, who: 'owner' | 'lead' = 'owner') {
  const d = (await k.as(who).get('/haccp/concept')).body.draft;
  const res = await ctx.app.inject({ method: 'PUT', url: '/api/v1/haccp/concept/draft', headers: { cookie: k.cookies[who], 'if-match': `"${d.etag}"` }, payload: body });
  return { status: res.statusCode, body: res.json() };
}

describe('HACCP concept', () => {
  it('starts with the pack draft and refuses a CCP without limit, naming it', async () => {
    const o = (await k.as('lead').get('/haccp/concept')).body;
    expect(o.current).toBeNull();
    expect(o.draft.version).toBe(1);
    const { criticalLimit: _, ...noLimit } = garen;
    const res = await save({ steps: [noLimit] });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain('Grenzwert');
  });

  it('saves with If-Match, links a template, releases, and keeps version 1 with its period', async () => {
    expect((await save({ scopeNote: 'Imbiss mit Fritteuse und Grill', changeNote: 'Erste Fassung', steps: [kuehlen, { ...garen, templateId: k.templates.cooling }] })).status).toBe(200);
    const stale = await ctx.app.inject({ method: 'PUT', url: '/api/v1/haccp/concept/draft', headers: { cookie: k.cookies.owner, 'if-match': '"alt"' }, payload: { steps: [] } });
    expect(stale.statusCode).toBe(412);
    const r1 = await k.as('owner').post('/haccp/concept/draft/release', { validFrom: today });
    expect(r1.status, JSON.stringify(r1.body)).toBe(200);
    expect(r1.body).toMatchObject({ status: 'released', version: 1, validFrom: today, releasedBy: 'Erika Mustermann' });
    expect(r1.body.steps[1]).toMatchObject({ classification: 'CCP', templateId: k.templates.cooling, templateName: expect.any(String) });

    const d2 = await k.as('owner').post('/haccp/concept/draft', { from: 'current' });
    expect(d2.status).toBe(201);
    expect(d2.body.steps).toHaveLength(2);
    expect((await k.as('owner').post('/haccp/concept/draft', { from: 'current' })).status).toBe(409);
    const sous = { processStep: 'Sous-vide-Garen', hazard: 'Zu niedrige Temperatur', hazardKind: 'biological', controlMeasure: 'Zeit und Temperatur nach Tabelle', classification: 'CCP', criticalLimit: '60 °C Kern, Zeit nach Tabelle', monitoring: 'Logger je Beutel', correctiveAction: 'Nachgaren' };
    await save({ changeNote: 'Neue Speisekarte', steps: [...d2.body.steps.map(({ id: _i, position: _p, templateName: _t, ...s }: Record<string, unknown>) => s), sous] });
    const from = addDays(today, 30);
    expect((await k.as('owner').post('/haccp/concept/draft/release', { validFrom: addDays(today, -1) })).status).toBe(400);
    expect((await k.as('owner').post('/haccp/concept/draft/release', { validFrom: from })).body.version).toBe(2);

    const o = (await k.as('reader').get('/haccp/concept')).body;
    expect(o.current.version).toBe(1);
    const exported = await loadExport(ctx.db, k.org, { from: today, to: today, includeStaff: false, includeConcept: true });
    expect(exported.concept?.version).toBe(1);
    expect(o.draft).toBeNull();
    expect(o.versions.map((v: { version: number; validUntil: string | null }) => [v.version, v.validUntil])).toEqual([[2, null], [1, addDays(from, -1)]]);
    const audit = await ctx.db.selectFrom('audit_event').select('action').where('action', 'like', 'haccp_concept.%').execute();
    expect(audit.map((a) => a.action)).toEqual(expect.arrayContaining(['haccp_concept.draft_saved', 'haccp_concept.released']));
  });

  it('persists a separate process worklist with concurrency, permissions and draft lifetime', async () => {
    const lead = k.as('lead');
    const initial = await lead.get('/haccp/concept/draft/flow-selection');
    expect(initial.status).toBe(200);
    const worklist = initial.body;
    const concept = (await lead.get('/haccp/concept')).body.draft;
    expect(worklist).toMatchObject({ draftId: concept.id, selected: [], revision: 0 });
    expect((await k.as('staff').put('/haccp/concept/draft/flow-selection', { ...worklist, selected: ['goods'] })).status).toBe(403);
    expect((await lead.put('/haccp/concept/draft/flow-selection', { ...worklist, selected: ['invalid'] })).status).toBe(400);
    expect((await lead.put('/haccp/concept/draft/flow-selection', { ...worklist, selected: ['goods', 'goods'] })).status).toBe(400);
    const saved = await lead.put('/haccp/concept/draft/flow-selection', { ...worklist, selected: ['goods', 'cooking'] });
    expect(saved.body).toMatchObject({ selected: ['goods', 'cooking'], revision: 1 });
    expect((await lead.get('/haccp/concept/draft/flow-selection')).body).toEqual(saved.body);
    expect((await lead.put('/haccp/concept/draft/flow-selection', { ...worklist, selected: ['transport'] })).status).toBe(412);
    expect((await lead.put('/haccp/concept/draft/flow-selection', { ...saved.body, draftId: crypto.randomUUID() })).status).toBe(409);
    // Selection updates do not bump the concept ETag or change its actual steps.
    const after = (await lead.get('/haccp/concept')).body.draft;
    expect(after.etag).toBe(concept.etag);
    expect(after.steps).toEqual(concept.steps);
    const ev = await ctx.db.selectFrom('audit_event').select('diff').where('entity_id', '=', concept.id).where('action', '=', 'haccp_concept.flow_selection_saved').executeTakeFirstOrThrow();
    expect(ev.diff).toMatchObject({ selected: [[], ['goods', 'cooking']] });
    expect((await save({ steps: [kuehlen] })).status).toBe(200);
    expect((await lead.post('/haccp/concept/draft/release', { validFrom: today })).status).toBe(200);
    const exported = await loadExport(ctx.db, k.org, { from: today, to: today, includeStaff: false, includeConcept: true });
    expect(exported.concept?.version).toBe(concept.version);
    expect(JSON.stringify(exported.concept)).not.toContain('goods');
    expect((await lead.get('/haccp/concept')).body.current.steps.map((s: { processStep: string }) => s.processStep)).toEqual([kuehlen.processStep]);
    expect(await ctx.db.selectFrom('haccp_concept_flow_selection').selectAll().where('concept_version_id', '=', concept.id).executeTakeFirst()).toBeUndefined();
    expect((await lead.get('/haccp/concept/draft/flow-selection')).status).toBe(404);
    const next = (await lead.post('/haccp/concept/draft', { from: 'current' })).body;
    expect((await lead.put('/haccp/concept/draft/flow-selection', { ...saved.body })).status).toBe(409);
    expect((await lead.put('/haccp/concept/draft/flow-selection', { draftId: next.id, revision: 0, selected: ['storage'] })).status).toBe(200);
    expect((await lead.del('/haccp/concept/draft')).status).toBe(204);
    expect(await ctx.db.selectFrom('haccp_concept_flow_selection').selectAll().where('concept_version_id', '=', next.id).executeTakeFirst()).toBeUndefined();
  });

  it('saves optional field process names only as a worklist, without inventing hazards', async () => {
    const lead = k.as('lead');
    const original = (await lead.get('/haccp/concept')).body.draft;
    const worklist = (await lead.get('/haccp/concept/draft/flow-selection')).body;
    expect(worklist.selected).toEqual([]);
    const selected = ['packing', 'transport', 'fieldPreparation', 'fieldService'];
    const saved = await lead.put('/haccp/concept/draft/flow-selection', { ...worklist, selected });
    expect(saved.status).toBe(200);
    expect((await lead.get('/haccp/concept/draft/flow-selection')).body.selected).toEqual(selected);
    const after = (await lead.get('/haccp/concept')).body.draft;
    expect(after.steps).toEqual(original.steps);
    expect(after.etag).toBe(original.etag);
  });

  it('the database refuses any change to a released version', async () => {
    await save({ steps: [kuehlen] });
    const v = (await k.as('owner').post('/haccp/concept/draft/release', { validFrom: today })).body;
    await expect(ctx.db.updateTable('haccp_concept_step').set({ hazard: 'geändert' }).where('concept_version_id', '=', v.id).execute()).rejects.toThrow(/immutable/);
    await expect(ctx.db.updateTable('haccp_concept_version').set({ scope_note: 'x' }).where('id', '=', v.id).execute()).rejects.toThrow(/immutable/);
    await expect(ctx.db.deleteFrom('haccp_concept_version').where('id', '=', v.id).execute()).rejects.toThrow(/immutable/);
    // No draft is left to change through the API.
    expect((await k.as('owner').del('/haccp/concept/draft')).status).toBe(404);
  });

  it('discards a draft and starts again from the starter', async () => {
    expect((await k.as('owner').del('/haccp/concept/draft')).status).toBe(204);
    expect((await k.as('owner').get('/haccp/concept')).body.draft).toBeNull();
    expect((await k.as('owner').post('/haccp/concept/draft', { from: 'current' })).status).toBe(409);
    // No business type chosen yet: no starter.
    expect((await k.as('owner').post('/haccp/concept/draft', { from: 'starter' })).status).toBe(409);
    await ctx.db.updateTable('haccp_settings').set({ business_type: 'imbiss' }).where('organization_id', '=', k.org).execute();
    const s = await k.as('owner').post('/haccp/concept/draft', { from: 'starter' });
    expect(s.status, JSON.stringify(s.body)).toBe(201);
    expect(s.body.steps.length).toBeGreaterThan(0);
    await k.as('owner').del('/haccp/concept/draft');
    expect((await k.as('owner').post('/haccp/concept/draft', { from: 'empty' })).body.steps).toEqual([]);
  });

  it('lets staff read but not write, and renders the PDF', async () => {
    expect((await k.as('staff').get('/haccp/concept')).status).toBe(200);
    expect((await k.as('staff').post('/haccp/concept/draft/release', { validFrom: today })).status).toBe(403);
    expect((await k.as('station').get('/haccp/concept')).status).toBe(403);
    await save({ scopeNote: 'Imbiss am Markt, Döner, Pommes, Salate.', steps: [kuehlen, garen] });
    const v = (await k.as('owner').post('/haccp/concept/draft/release', { validFrom: today })).body;
    const pdf = await ctx.app.inject({ method: 'GET', url: `/api/v1/haccp/concept/versions/${v.id}/pdf`, headers: { cookie: k.cookies.reader } });
    expect(pdf.statusCode).toBe(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');
    expect(pdf.rawPayload.subarray(0, 5).toString()).toBe('%PDF-');
  });
});
