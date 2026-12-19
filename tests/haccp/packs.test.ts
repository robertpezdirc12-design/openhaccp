import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { conceptStep } from '../../src/shared/haccp/concept.ts';
import { templateDefinition } from '../../src/shared/haccp/fields.ts';
import { BUSINESS_TYPES } from '../../src/shared/haccp/labels.ts';
import { schedule } from '../../src/shared/haccp/schedule.ts';
import { DEFAULT_PROFILES } from '../../src/server/haccp/limits.ts';
import { PACKS } from '../../src/server/packs/index.ts';
import { installCommonForAll, installPack } from '../../src/server/packs/install.ts';
import { slRestaurantPack } from '../../src/server/packs/sl-restaurant.ts';
import { equipmentSuggestionsSl, furtherReadingSl } from '../../src/server/packs/i18n/onboarding-sl.ts';
import { conceptStarterSl, localizeConceptStarter } from '../../src/server/packs/i18n/concept-sl.ts';
import { client, reset, setupOrganization, testApp, userWithRole } from '../helpers.ts';
import { actorOf } from './fixtures.ts';

const https = /^https:\/\/\S+$/;
const profiles = new Set(DEFAULT_PROFILES.map((p) => p.key));

describe('pack data', () => {
  it('ships one pack per business type', () => {
    expect(PACKS.map((p) => p.key).sort()).toEqual([...BUSINESS_TYPES].sort());
  });

  for (const pack of PACKS) {
    it(`${pack.key}: every template parses and every limit names a basis and an https source`, () => {
      const keys = pack.templates.map((t) => t.key);
      expect(new Set(keys).size, 'no template key twice').toBe(keys.length);
      for (const t of pack.templates) {
        const where = `${pack.key}/${t.key}`;
        const def = templateDefinition.parse(t.definition);
        schedule.parse(t.schedule);
        expect(def.legalBasis.length, where).toBeGreaterThan(3);
        expect(def.sourceUrl, where).toMatch(https);
        if (t.scope === 'organization') expect(t.equipmentKinds ?? [], where).toEqual([]);
        for (const f of def.fields) {
          if (f.type === 'temperature' && f.limit) {
            if (f.limit.profile) expect(profiles.has(f.limit.profile), `${where}.${f.key} profile`).toBe(true);
            if (f.limit.min !== undefined || f.limit.max !== undefined) {
              expect(f.limit.basis, `${where}.${f.key}`).toBeTruthy();
              expect(f.limit.sourceUrl, `${where}.${f.key}`).toMatch(https);
            }
          }
          if (f.type === 'number' && (f.min !== undefined || f.max !== undefined)) expect(f.sourceUrl, `${where}.${f.key}`).toMatch(https);
        }
        for (const r of def.rules) expect(r.sourceUrl, `${where} rule`).toMatch(https);
      }
      for (const e of pack.equipmentSuggestions) if (e.limitProfileKey) expect(profiles.has(e.limitProfileKey), e.name).toBe(true);
      for (const s of pack.conceptStarter) {
        conceptStep.parse(s);
        if (s.templateKey) expect(keys, `${pack.key} concept → ${s.templateKey}`).toContain(s.templateKey);
      }
      expect(pack.furtherReading.length).toBeGreaterThan(0);
      for (const l of pack.furtherReading) expect(l.url).toMatch(https);
    });
  }

  it('leaves amount and keeping time of retained samples open and cites the BfR leaflet', () => {
    const t = PACKS.find((p) => p.key === 'catering')!.templates.find((x) => x.key === 'retained_sample')!;
    expect(t.definition.sourceUrl).toMatch(/^https:\/\/www\.bfr\.bund\.de\//);
    for (const k of ['amount', 'keep_days']) {
      const f = t.definition.fields.find((x) => x.key === k)!;
      expect(f.type).toBe('number');
      expect(f.type === 'number' && (f.min ?? f.max)).toBeUndefined();
    }
  });

  it('translates all shipped concept starter fields without changing their numbers or legal identifiers', () => {
    const fields = ['processStep', 'hazard', 'controlMeasure', 'criticalLimit', 'monitoring', 'correctiveAction', 'verification', 'responsible'] as const;
    for (const pack of PACKS) for (const step of pack.conceptStarter) {
      const translated = localizeConceptStarter(step, 'sl');
      expect(translated.templateKey).toBe(step.templateKey);
      expect(translated.hazardKind).toBe(step.hazardKind);
      expect(translated.classification).toBe(step.classification);
      for (const field of fields) {
        const original = step[field];
        if (!original) continue;
        expect(conceptStarterSl[original], `${pack.key}: ${original}`).toBeTruthy();
        expect(translated[field], `${pack.key}: ${field}`).toBe(conceptStarterSl[original]);
        expect(translated[field]!.match(/\d+(?:[.,]\d+)?/g) ?? []).toEqual(original.match(/\d+(?:[.,]\d+)?/g) ?? []);
        for (const identifier of ['Tier-LMHV', 'TLMV', 'BfR', 'Cook & Chill']) {
          if (original.includes(identifier)) expect(translated[field], original).toContain(identifier);
        }
      }
      expect(localizeConceptStarter(step, 'de')).toEqual(step);
      expect(localizeConceptStarter(step, 'en')).toEqual(step);
    }
  });

  it('translates every shipped onboarding suggestion and source description', () => {
    for (const pack of PACKS) {
      for (const item of pack.equipmentSuggestions) expect(equipmentSuggestionsSl[item.name], item.name).toBeTruthy();
      for (const source of pack.furtherReading) expect(furtherReadingSl[source.title], source.title).toBeTruthy();
    }
  });

  it('links the EU register of hygiene guides in every pack', () => {
    for (const p of PACKS) expect(p.furtherReading.map((l) => l.url)).toContain('https://webgate.ec.europa.eu/dyna2/hygienelegislation/show/886/1');
  });
});

const ctx = await testApp();
afterAll(() => ctx.close());

describe('packs API', () => {
  let owner: ReturnType<typeof client>;
  let cookie: string;
  let org: string;
  beforeEach(async () => {
    await reset(ctx.db);
    const s = await setupOrganization(ctx.app);
    cookie = s.cookie;
    owner = client(ctx.app, { cookie });
    org = s.me.organization.id;
  });

  it('provides Slovenian onboarding text and preserves the chosen equipment names on installation', async () => {
    await ctx.app.inject({ method: 'PUT', url: '/api/v1/language', headers: { cookie }, payload: { language: 'sl' } });
    const list = await owner.get('/packs');
    const restaurant = list.body.find((p: { key: string }) => p.key === 'restaurant');
    expect(restaurant.description).toContain('Kuhinja s toplimi jedmi');
    expect(restaurant.equipmentSuggestions[0].name).toBe('Hladilnik v kuhinji');
    const detail = await owner.get('/packs/restaurant');
    expect(detail.body.equipmentSuggestions[0].name).toBe('Hladilnik v kuhinji');
    expect(detail.body.furtherReading[0].title).toContain('Register EU');
    expect(detail.body.furtherReading[0].url).toBe(PACKS.find((p) => p.key === 'restaurant')!.furtherReading[0]!.url);
    expect(detail.body.templates.find((t: { key: string }) => t.key === 'chill').scheduleText).toBe('dnevno');
    const install = await owner.post('/packs/restaurant/install', { businessType: 'restaurant', equipment: [restaurant.equipmentSuggestions[0]] });
    expect(install.status).toBe(200);
    const stored = await ctx.db.selectFrom('equipment').select('name').where('organization_id', '=', org).execute();
    expect(stored.map((e) => e.name)).toContain('Hladilnik v kuhinji');
    const overview = await owner.get('/haccp/concept');
    expect(overview.body.draft.steps[0].processStep).toBe('Prejem blaga');
    expect(overview.body.draft.steps[0].hazard).toBe('Hlajeno blago prispe pretoplo ali poškodovano');
    // Reinstalling does not replace an existing draft or its user-edited text.
    const draftId = overview.body.draft.id;
    await ctx.db.updateTable('haccp_concept_step').set({ hazard: 'Posebna nevarnost obrata' }).where('concept_version_id', '=', draftId).where('position', '=', 0).execute();
    await owner.post('/packs/restaurant/install', { businessType: 'restaurant' });
    expect((await owner.get('/haccp/concept')).body.draft.steps[0].hazard).toBe('Posebna nevarnost obrata');
    expect((await owner.del('/haccp/concept/draft')).status).toBe(204);
    const fresh = await owner.post('/haccp/concept/draft', { from: 'starter' });
    expect(fresh.status).toBe(201);
    expect(fresh.body.steps[0].processStep).toBe('Prejem blaga');
    expect(fresh.body.steps[0].hazard).toBe('Hlajeno blago prispe pretoplo ali poškodovano');
  });

  it('lists the seven packs and shows one with schedules, sources and further reading', async () => {
    const list = await owner.get('/packs');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(7);
    expect(list.body.map((p: { key: string }) => p.key)).not.toContain('test');
    const bakery = await owner.get('/packs/bakery');
    expect(bakery.status).toBe(200);
    expect(bakery.body.templates.find((t: { key: string }) => t.key === 'cleaning_daily').name).toMatch(/Sahnebläser/);
    expect(bakery.body.templates.every((t: { sourceUrl: string; scheduleText: string }) => https.test(t.sourceUrl) && t.scheduleText)).toBe(true);
    expect(bakery.body.furtherReading[0].title).toMatch(/EU-Register/);
    expect((await owner.get('/packs/test')).status).toBe(404);
    expect((await owner.get('/packs/nope')).status).toBe(404);
  });

  it('installs additively: a second pack adds only missing templates and keeps own changes', async () => {
    const first = await owner.post('/packs/restaurant/install', { businessType: 'restaurant', equipment: [{ name: 'Kühlschrank Küche', kind: 'fridge', limitProfileKey: 'chilled' }, { name: 'Fritteuse', kind: 'fryer' }] });
    expect(first.status).toBe(200);
    expect(first.body.templates.added).toContain('chill');
    expect(first.body.equipment).toBe(2);
    expect(first.body.conceptDraft).toBe(true);
    // The café renames its chill check (the plan editor does this through a new version; the name is enough here).
    await ctx.db.updateTable('check_template').set({ name: 'Kühlung Café' }).where('organization_id', '=', org).where('key', '=', 'chill').execute();

    const second = await owner.post('/packs/imbiss/install', { equipment: [{ name: 'Fritteuse', kind: 'fryer' }] });
    expect(second.status).toBe(200);
    expect(second.body.templates.added.sort()).toEqual(['mince_chill']);
    expect(second.body.templates.kept).toContain('chill');
    expect(second.body.equipment).toBe(0);
    expect(second.body.conceptDraft).toBe(false);
    const chill = await ctx.db.selectFrom('check_template').select(['name', 'current_version']).where('organization_id', '=', org).where('key', '=', 'chill').executeTakeFirstOrThrow();
    expect(chill).toEqual({ name: 'Kühlung Café', current_version: 1 });

    const again = await owner.post('/packs/imbiss/install', {});
    expect(again.body.templates.added).toEqual([]);
    expect((await ctx.db.selectFrom('pack_install').select('id').where('organization_id', '=', org).execute()).length).toBe(3);
    const audits = await ctx.db.selectFrom('audit_event').select('action').where('organization_id', '=', org).where('action', '=', 'pack.installed').execute();
    expect(audits).toHaveLength(3);
    expect((await ctx.db.selectFrom('haccp_settings').select('business_type').where('organization_id', '=', org).executeTakeFirstOrThrow()).business_type).toBe('restaurant');
  });

  it('installs the opt-in Slovenian starter without German templates or a German concept, and preserves edits', async () => {
    const list = await owner.get('/packs');
    expect(list.body.map((p: { key: string }) => p.key)).not.toContain('sl_restaurant');
    const detail = await owner.get('/packs/sl_restaurant');
    expect(detail.status).toBe(200);
    expect(detail.body.templates).toHaveLength(slRestaurantPack.templates.length);
    const first = await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    expect(first.status).toBe(200);
    expect(first.body.templates.added).toHaveLength(slRestaurantPack.templates.length);
    expect(first.body.profiles).toBe(0);
    expect(first.body.conceptDraft).toBe(false);
    const templates = await ctx.db.selectFrom('check_template').select(['key', 'pack_key']).where('organization_id', '=', org).execute();
    expect(templates).toHaveLength(slRestaurantPack.templates.length);
    expect(templates.every((t) => t.key.startsWith('sl_') && t.pack_key === 'sl_restaurant')).toBe(true);
    expect((await owner.get('/onboarding')).body.lastPackKey).toBe('sl_restaurant');
    const concept = await owner.get('/haccp/concept');
    expect(concept.body.draft).toBeNull();
    expect(concept.body.starterAvailable).toBe(false);
    expect((await owner.post('/haccp/concept/draft', { from: 'starter' })).status).toBe(409);

    await ctx.db.updateTable('check_template').set({ name: 'Naš pregled' }).where('organization_id', '=', org).where('key', '=', 'sl_hlajenje').execute();
    const again = await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    expect(again.status).toBe(200);
    expect(again.body.templates.added).toEqual([]);
    expect(again.body.templates.kept).toHaveLength(slRestaurantPack.templates.length);
    expect((await ctx.db.selectFrom('check_template').select('name').where('organization_id', '=', org).where('key', '=', 'sl_hlajenje').executeTakeFirstOrThrow()).name).toBe('Naš pregled');
    await owner.post('/onboarding/complete', {});
    await installCommonForAll(ctx.db);
    const after = await ctx.db.selectFrom('check_template').select('key').where('organization_id', '=', org).execute();
    expect(after).toHaveLength(slRestaurantPack.templates.length);
    expect(after.every((t) => t.key.startsWith('sl_'))).toBe(true);
  });

  it('adds new Slovenian templates on upgrade without replacing existing definitions or entries', async () => {
    const oldKeys = new Set(['sl_prevzem', 'sl_sledljivost', 'sl_hlajenje', 'sl_priprava', 'sl_ciscenje', 'sl_skodljivci', 'sl_osebje', 'sl_alergeni', 'sl_voda']);
    const oldPack = { ...slRestaurantPack, version: '2026.12.1', templates: slRestaurantPack.templates.filter((t) => oldKeys.has(t.key)) };
    const user = await ctx.db.selectFrom('app_user').select('id').where('organization_id', '=', org).executeTakeFirstOrThrow();
    const actor = await actorOf(ctx.db, user.id);
    await ctx.db.transaction().execute((tx) => installPack(tx, actor, oldPack, { businessType: 'restaurant' }));
    await owner.post('/onboarding/complete', {});
    const original = await ctx.db.selectFrom('check_template').select(['id', 'current_version']).where('organization_id', '=', org).where('key', '=', 'sl_ciscenje').executeTakeFirstOrThrow();
    await ctx.db.updateTable('check_template').set({ name: 'Moj načrt čiščenja' }).where('id', '=', original.id).execute();
    const saved = await owner.post('/checks/entries', { templateId: original.id, performedAt: new Date().toISOString(), values: { obmocje: 'Kuhinja', izvedeno: true, sredstva: true } });
    expect(saved.status, JSON.stringify(saved.body)).toBe(201);
    const firstVersion = await ctx.db.selectFrom('check_template_version').select('definition').where('template_id', '=', original.id).executeTakeFirstOrThrow();
    const upgrade = await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    expect(upgrade.status).toBe(200);
    expect(upgrade.body.templates.kept).toHaveLength(oldKeys.size);
    expect(upgrade.body.templates.added).toHaveLength(slRestaurantPack.templates.length - oldKeys.size);
    const after = await ctx.db.selectFrom('check_template').select(['name', 'current_version']).where('id', '=', original.id).executeTakeFirstOrThrow();
    expect(after).toEqual({ name: 'Moj načrt čiščenja', current_version: original.current_version });
    expect(await ctx.db.selectFrom('check_template_version').select('definition').where('template_id', '=', original.id).executeTakeFirstOrThrow()).toEqual(firstVersion);
    expect(await ctx.db.selectFrom('check_entry').select('id').where('id', '=', saved.body.id).executeTakeFirst()).toBeTruthy();
  });

  it('adds field controls to the previous Slovenian release without replacing its templates or records', async () => {
    const newKeys = ['sl_sezonski_zagon', 'sl_teren_priprava', 'sl_teren_prevoz', 'sl_teren_spremljanje', 'sl_teren_zakljucek', 'sl_sezonski_zakljucek'];
    const oldPack = { ...slRestaurantPack, version: '2026.12.2', templates: slRestaurantPack.templates.filter((t) => !newKeys.includes(t.key)) };
    const user = await ctx.db.selectFrom('app_user').select('id').where('organization_id', '=', org).executeTakeFirstOrThrow();
    const actor = await actorOf(ctx.db, user.id);
    await ctx.db.transaction().execute((tx) => installPack(tx, actor, oldPack, { businessType: 'restaurant' }));
    await owner.post('/onboarding/complete', {});
    const original = await ctx.db.selectFrom('check_template').select(['id', 'current_version']).where('organization_id', '=', org).where('key', '=', 'sl_ciscenje').executeTakeFirstOrThrow();
    await ctx.db.updateTable('check_template').set({ name: 'Moje čiščenje' }).where('id', '=', original.id).execute();
    const saved = await owner.post('/checks/entries', { templateId: original.id, performedAt: new Date().toISOString(), values: { obmocje: 'Kuhinja', izvedeno: true, sredstva: true } });
    expect(saved.status).toBe(201);
    const result = await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    expect(result.status).toBe(200);
    expect(result.body.templates.added).toEqual(expect.arrayContaining(newKeys));
    expect(result.body.templates.added).toHaveLength(newKeys.length);
    expect(await ctx.db.selectFrom('check_template').select(['name', 'current_version']).where('id', '=', original.id).executeTakeFirstOrThrow()).toEqual({ name: 'Moje čiščenje', current_version: original.current_version });
    expect(await ctx.db.selectFrom('check_entry').select('id').where('id', '=', saved.body.id).executeTakeFirst()).toBeTruthy();
    const again = await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    expect(again.body.templates.added).toEqual([]);
  });

  it('upgrades the field starter without replacing edited field templates', async () => {
    const additional = ['sl_teren_spremljanje', 'sl_sezonski_zakljucek'];
    const oldPack = { ...slRestaurantPack, version: '2026.12.3', templates: slRestaurantPack.templates.filter((t) => !additional.includes(t.key)) };
    const user = await ctx.db.selectFrom('app_user').select('id').where('organization_id', '=', org).executeTakeFirstOrThrow();
    const actor = await actorOf(ctx.db, user.id);
    await ctx.db.transaction().execute((tx) => installPack(tx, actor, oldPack, { businessType: 'restaurant' }));
    const template = await ctx.db.selectFrom('check_template').select(['id', 'current_version']).where('organization_id', '=', org).where('key', '=', 'sl_teren_priprava').executeTakeFirstOrThrow();
    await ctx.db.updateTable('check_template').set({ name: 'Moja terenska priprava' }).where('id', '=', template.id).execute();
    const before = await ctx.db.selectFrom('check_template_version').select('definition').where('template_id', '=', template.id).executeTakeFirstOrThrow();
    const upgrade = await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    expect(upgrade.status).toBe(200);
    expect(upgrade.body.templates.added).toEqual(expect.arrayContaining(additional));
    expect(upgrade.body.templates.added).toHaveLength(additional.length);
    expect(await ctx.db.selectFrom('check_template').select(['name', 'current_version']).where('id', '=', template.id).executeTakeFirstOrThrow()).toEqual({ name: 'Moja terenska priprava', current_version: template.current_version });
    expect(await ctx.db.selectFrom('check_template_version').select('definition').where('template_id', '=', template.id).executeTakeFirstOrThrow()).toEqual(before);
  });

  it('uses neutral new-template defaults only after an explicit Slovenian pack selection', async () => {
    expect((await owner.get('/plan/new-template-context')).body).toEqual({ neutralDefaults: false });
    await owner.put('/language', { language: 'sl' });
    expect((await owner.get('/plan/new-template-context')).body).toEqual({ neutralDefaults: false });
    await owner.post('/packs/restaurant/install', { businessType: 'restaurant' });
    expect((await owner.get('/plan/new-template-context')).body).toEqual({ neutralDefaults: false });
    await owner.post('/packs/sl_accommodation/install', {});
    expect((await owner.get('/plan/new-template-context')).body).toEqual({ neutralDefaults: true });
    await owner.put('/language', { language: 'de' });
    await owner.post('/packs/restaurant/install', { businessType: 'restaurant' });
    expect((await owner.get('/plan/new-template-context')).body).toEqual({ neutralDefaults: true });
    expect((await client(ctx.app, {}).get('/plan/new-template-context')).status).toBe(401);
  });

  it('reports current Slovenian template facts without touching other packs or stored records', async () => {
    expect((await owner.get('/plan/sl-starter-review')).body).toEqual([]);
    await owner.post('/packs/restaurant/install', { businessType: 'restaurant' });
    await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    const before = await owner.get('/plan/sl-starter-review');
    expect(before.status).toBe(200);
    expect(before.body).toHaveLength(slRestaurantPack.templates.length);
    const template = await ctx.db.selectFrom('check_template').select('id').where('organization_id', '=', org).where('key', '=', 'sl_hlajenje').executeTakeFirstOrThrow();
    expect(before.body.find((r: { id: string }) => r.id === template.id)).toMatchObject({ manualTemperatureFields: 1, missingDefinition: false });
    const detail = (await owner.get(`/plan/templates/${template.id}`)).body;
    const def = detail.versions[0].definition;
    def.fields.find((field: { type: string }) => field.type === 'temperature').limit = { max: 5, basis: 'Notranja meja', sourceUrl: 'https://example.org/meja' };
    expect((await owner.post(`/plan/templates/${template.id}/versions`, { definition: def, changeNote: 'Meja po načrtu obrata' })).status).toBe(201);
    const after = await owner.get('/plan/sl-starter-review');
    expect(after.body.find((r: { id: string }) => r.id === template.id)).toMatchObject({ manualTemperatureFields: 0 });
    await owner.post(`/plan/templates/${template.id}/archive`, {});
    expect((await owner.get('/plan/sl-starter-review')).body.find((r: { id: string }) => r.id === template.id)).toBeUndefined();
    const staff = client(ctx.app, { cookie: await userWithRole(ctx.app, cookie, 'Mitarbeiter:in') });
    expect((await staff.get('/plan/sl-starter-review')).status).toBe(200);
    expect((await client(ctx.app, {}).get('/plan/sl-starter-review')).status).toBe(401);
  });

  it('records the operator assessment rather than silently judging temperatures', async () => {
    await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    await owner.post('/onboarding/complete', {});
    const template = await ctx.db.selectFrom('check_template').select('id').where('organization_id', '=', org).where('key', '=', 'sl_toplotna_obdelava').executeTakeFirstOrThrow();
    const values = { serija: 'Jed 12', meritev: 45, cas: '10:30', merilo: false };
    const body = { templateId: template.id, performedAt: new Date().toISOString(), values };
    const rejected = await owner.post('/checks/entries', body);
    expect(rejected.status).toBe(422);
    expect(rejected.body.type).toContain('corrective-action-required');
    expect(rejected.body.evaluation.checks.some((c: { field: string }) => c.field === 'meritev')).toBe(false);
    const saved = await owner.post('/checks/entries', { ...body, correctiveAction: { text: 'Serijo sem izločil in obvestil odgovorno osebo.' } });
    expect(saved.status, JSON.stringify(saved.body)).toBe(201);
    expect(saved.body.outcome).toBe('deviation');
    const entry = await ctx.db.selectFrom('check_entry').select(['values', 'corrective_action']).where('id', '=', saved.body.id).executeTakeFirstOrThrow();
    expect(entry.values).toMatchObject(values);
    expect(entry.corrective_action).toMatchObject({ text: 'Serijo sem izločil in obvestil odgovorno osebo.' });
  });

  it('requires actual corrective action when a field event fails the operator assessment', async () => {
    await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    await owner.post('/onboarding/complete', {});
    const template = await ctx.db.selectFrom('check_template').select('id').where('organization_id', '=', org).where('key', '=', 'sl_teren_prevoz').executeTakeFirstOrThrow();
    const values = { dogodek: 'Dogodek A', serija: 'Serija 1', odhod: '2026-12-10 23:30', prihod: '2026-12-11 00:30', zascita: true, oprema: true, merilo: false };
    const body = { templateId: template.id, performedAt: new Date().toISOString(), values };
    const rejected = await owner.post('/checks/entries', body);
    expect(rejected.status).toBe(422);
    expect(rejected.body.type).toContain('corrective-action-required');
    const saved = await owner.post('/checks/entries', { ...body, correctiveAction: { text: 'Serijo sem izločil in obvestil odgovorno osebo.' } });
    expect(saved.status, JSON.stringify(saved.body)).toBe(201);
    expect(saved.body.outcome).toBe('deviation');
    expect((await ctx.db.selectFrom('check_entry').select('values').where('id', '=', saved.body.id).executeTakeFirstOrThrow()).values).toMatchObject(values);
  });

  it('records a field monitoring point and requires correction for a failed assessment', async () => {
    await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' });
    await owner.post('/onboarding/complete', {});
    const template = await ctx.db.selectFrom('check_template').select('id').where('organization_id', '=', org).where('key', '=', 'sl_teren_spremljanje').executeTakeFirstOrThrow();
    const values = { dogodek: 'Dogodek B', serija: 'Serija 2', postopek: 'Strežba', datum: '2026-12-10', cas: '12:30', temperatura: 45, locitev: true, merilo: false };
    const body = { templateId: template.id, performedAt: new Date().toISOString(), values };
    const rejected = await owner.post('/checks/entries', body);
    expect(rejected.status).toBe(422);
    expect(rejected.body.type).toContain('corrective-action-required');
    expect(rejected.body.evaluation.checks.some((c: { field: string }) => c.field === 'temperatura')).toBe(false);
    const saved = await owner.post('/checks/entries', { ...body, correctiveAction: { text: 'Serijo sem izločil iz strežbe.' } });
    expect(saved.status, JSON.stringify(saved.body)).toBe(201);
    expect(saved.body.outcome).toBe('deviation');
    expect((await ctx.db.selectFrom('check_entry').select('values').where('id', '=', saved.body.id).executeTakeFirstOrThrow()).values).toMatchObject(values);
  });

  it('keeps existing German templates and edited concepts when Slovenian starter is added', async () => {
    expect((await owner.post('/packs/restaurant/install', { businessType: 'restaurant' })).status).toBe(200);
    await ctx.db.updateTable('check_template').set({ name: 'Edited existing template' }).where('organization_id', '=', org).where('key', '=', 'chill').execute();
    const before = await owner.get('/haccp/concept');
    const id = before.body.draft.id;
    await ctx.db.updateTable('haccp_concept_step').set({ hazard: 'Edited hazard' }).where('concept_version_id', '=', id).where('position', '=', 0).execute();
    expect((await owner.post('/packs/sl_restaurant/install', { businessType: 'restaurant' })).status).toBe(200);
    const chill = await ctx.db.selectFrom('check_template').select('name').where('organization_id', '=', org).where('key', '=', 'chill').executeTakeFirstOrThrow();
    expect(chill.name).toBe('Edited existing template');
    const after = await owner.get('/haccp/concept');
    expect(after.body.draft.id).toBe(id);
    expect(after.body.draft.steps[0].hazard).toBe('Edited hazard');
    expect(after.body.starterAvailable).toBe(false);
  });

  it('sets up accommodation without food templates, including after startup and reinstall', async () => {
    const detail = await owner.get('/packs/sl_accommodation');
    expect(detail.status).toBe(200);
    expect(detail.body.templates).toEqual([]);
    expect((await owner.post('/packs/sl_accommodation/install', { businessType: 'restaurant' })).status).toBe(400);
    expect((await owner.post('/packs/sl_accommodation/install', { equipment: [{ name: 'Fridge', kind: 'fridge' }] })).status).toBe(400);
    const first = await owner.post('/packs/sl_accommodation/install', {});
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ packKey: 'sl_accommodation', templates: { added: [], kept: [] }, equipment: 0, profiles: 0, conceptDraft: false });
    expect((await owner.post('/onboarding/complete', {})).status).toBe(200);
    expect((await owner.get('/onboarding')).body.lastPackKey).toBe('sl_accommodation');
    await installCommonForAll(ctx.db);
    expect(await ctx.db.selectFrom('check_template').select('id').where('organization_id', '=', org).execute()).toEqual([]);
    expect((await owner.get('/haccp/concept')).body.starterAvailable).toBe(false);
    expect((await owner.post('/packs/sl_accommodation/install', {})).status).toBe(200);
    expect(await ctx.db.selectFrom('check_template').select('id').where('organization_id', '=', org).execute()).toEqual([]);
  });

  it('does not delete existing templates or concept when opting for accommodation', async () => {
    await owner.post('/packs/restaurant/install', { businessType: 'restaurant' });
    const before = await ctx.db.selectFrom('check_template').select(['id', 'name']).where('organization_id', '=', org).orderBy('id').execute();
    const concept = (await owner.get('/haccp/concept')).body.draft;
    expect(concept).toBeTruthy();
    expect((await owner.post('/packs/sl_accommodation/install', {})).status).toBe(200);
    const after = await ctx.db.selectFrom('check_template').select(['id', 'name']).where('organization_id', '=', org).orderBy('id').execute();
    expect(after).toEqual(before);
    const overview = await owner.get('/haccp/concept');
    expect(overview.body.draft.id).toBe(concept.id);
    expect(overview.body.starterAvailable).toBe(false);
  });

  it('installs only for those who may write the plan', async () => {
    const staff = client(ctx.app, { cookie: await userWithRole(ctx.app, cookie, 'Mitarbeiter:in', 'koch@example.org') });
    expect((await staff.get('/packs')).status).toBe(200);
    expect((await staff.post('/packs/imbiss/install', {})).status).toBe(403);
    expect((await owner.post('/packs/imbiss/install', { equipment: [{ name: '', kind: 'fridge' }] })).status).toBe(400);
  });

});
