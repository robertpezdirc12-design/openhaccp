import { sql } from 'kysely';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addDays } from '../../src/shared/dates.ts';
import { ALLERGENS, type AllergenKey } from '../../src/shared/haccp/labels.ts';
import { guestAllergenRows } from '../../src/server/pdf/allergen-guests.ts';
import { orgToday } from '../../src/server/tenant.ts';
import { reset, testApp } from '../helpers.ts';
import { haccpOrg } from './fixtures.ts';

const ctx = await testApp();
afterAll(() => ctx.close());

let k: Awaited<ReturnType<typeof haccpOrg>>;
let today: string;
beforeEach(async () => {
  await reset(ctx.db);
  k = await haccpOrg(ctx);
  today = await orgToday(ctx.db, k.org);
});

const set = (yes: Partial<Record<AllergenKey, string>>) => Object.fromEntries(ALLERGENS.map((a) => [a, yes[a] ? { contains: true, source: yes[a] } : { contains: false }]));
const spaetzle = () => ({ name: 'Käsespätzle', category: 'Hauptgericht', validFrom: today, allergens: set({ gluten: 'Weizenmehl', eggs: 'Vollei', milk: 'Bergkäse' }) });

describe('dishes', () => {
  it('creates a dish with three allergens and their sources, audited', async () => {
    const res = await k.as('lead').post('/allergens/dishes', spaetzle());
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    const cur = res.body.dish.current;
    expect(ALLERGENS.filter((a) => cur.allergens[a].contains)).toEqual(['gluten', 'eggs', 'milk']);
    expect(cur.allergens.milk.source).toBe('Bergkäse');
    expect(cur.responsible).toBe('Küchenleitung Test');
    const list = await k.as('station').get('/allergens/dishes');
    expect(list.status).toBe(200);
    expect(list.body.map((d: { name: string }) => d.name)).toEqual(['Käsespätzle']);
    const ev = await ctx.db.selectFrom('audit_event').select('action').where('entity_id', '=', res.body.dish.id).execute();
    expect(ev.map((e) => e.action).sort()).toEqual(['dish.created', 'dish.version_created']);
  });

  it('refuses a version without an answer for sesame and names it', async () => {
    const body = spaetzle();
    delete (body.allergens as Record<string, unknown>).sesame;
    const res = await k.as('owner').post('/allergens/dishes', body);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain('Sesam');
  });

  it('needs the source ingredient for a "contains"', async () => {
    const body = { ...spaetzle(), allergens: { ...set({}), mustard: { contains: true } } };
    const res = await k.as('owner').post('/allergens/dishes', body);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain('Senf');
  });

  it('refuses backdating and lets staff only read', async () => {
    expect((await k.as('owner').post('/allergens/dishes', { ...spaetzle(), validFrom: addDays(today, -1) })).status).toBe(400);
    expect((await k.as('staff').post('/allergens/dishes', spaetzle())).status).toBe(403);
    expect((await k.as('station').post('/allergens/dishes', spaetzle())).status).toBe(403);
  });

  it('keeps versions immutable with their periods; a future version shows as next', async () => {
    const d = (await k.as('owner').post('/allergens/dishes', { name: 'Salat', validFrom: today, allergens: set({}) })).body.dish;
    const from = addDays(today, 10);
    const v2 = await k.as('owner').post(`/allergens/dishes/${d.id}/versions`, { validFrom: from, allergens: set({ mustard: 'Dressing mit Senf' }), recipeNote: 'Neues Dressing' });
    expect(v2.status, JSON.stringify(v2.body)).toBe(201);
    expect(v2.body.versions.map((v: { version: number; validUntil: string | null }) => [v.version, v.validUntil])).toEqual([[2, null], [1, addDays(from, -1)]]);
    expect(v2.body.dish.current.version).toBe(1);
    expect(v2.body.dish.next.allergens.mustard.source).toBe('Dressing mit Senf');
    // Not before the version it follows.
    expect((await k.as('owner').post(`/allergens/dishes/${d.id}/versions`, { validFrom: today, allergens: set({}) })).status).toBe(400);
    // The database refuses any change of a stored version.
    await expect(ctx.db.updateTable('dish_version').set({ recipe_note: 'x' }).where('dish_id', '=', d.id).execute()).rejects.toThrow();
  });

  it('never treats future-only allergen information as current or exports it as current', async () => {
    const valid = (await k.as('owner').post('/allergens/dishes', spaetzle())).body.dish;
    const futureDate = addDays(today, 5);
    const future = await k.as('owner').post('/allergens/dishes', { name: 'Prihodnja jed', validFrom: futureDate, allergens: set({ sesame: 'Tahini' }) });
    expect(future.status).toBe(201);
    expect(future.body.dish.current).toBeNull();
    expect(future.body.dish.next.validFrom).toBe(futureDate);
    const id = future.body.dish.id;
    await k.as('owner').post(`/allergens/dishes/${id}/versions`, { validFrom: addDays(today, 10), allergens: set({ milk: 'Sir' }) });
    expect((await k.as('owner').get(`/allergens/dishes/${id}`)).body.dish.next.validFrom).toBe(futureDate);
    const list = await k.as('station').get('/allergens/dishes');
    expect(list.body.find((d: { id: string }) => d.id === id).current).toBeNull();
    await k.as('owner').put('/language', { language: 'sl' });
    const all = await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/sheet.pdf?language=sl', headers: { cookie: k.cookies.owner } });
    expect(all.statusCode).toBe(409);
    expect(all.json().type).toContain('allergens-not-yet-valid');
    expect(all.json().title).toContain('veljavnih podatkov');
    expect((await ctx.app.inject({ method: 'GET', url: `/api/v1/allergens/sheet.pdf?dishIds=${id}`, headers: { cookie: k.cookies.station } })).statusCode).toBe(409);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/guests.pdf', headers: { cookie: k.cookies.station } })).statusCode).toBe(409);
    expect((await ctx.app.inject({ method: 'GET', url: `/api/v1/allergens/sheet.pdf?dishIds=${valid.id}`, headers: { cookie: k.cookies.station } })).statusCode).toBe(200);
    await k.as('owner').post(`/allergens/dishes/${id}/archive`);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/sheet.pdf', headers: { cookie: k.cookies.station } })).statusCode).toBe(200);
  });

  it('renames with If-Match and archives out of the sheet', async () => {
    const d = (await k.as('owner').post('/allergens/dishes', spaetzle())).body.dish;
    const got = await k.as('owner').get(`/allergens/dishes/${d.id}`);
    const stale = await ctx.app.inject({ method: 'PATCH', url: `/api/v1/allergens/dishes/${d.id}`, headers: { cookie: k.cookies.owner, 'if-match': '"nope"' }, payload: { name: 'X' } });
    expect(stale.statusCode).toBe(412);
    const ok = await ctx.app.inject({ method: 'PATCH', url: `/api/v1/allergens/dishes/${d.id}`, headers: { cookie: k.cookies.owner, 'if-match': got.headers.etag as string }, payload: { name: 'Allgäuer Käsespätzle' } });
    expect(ok.statusCode, ok.body).toBe(200);
    expect(ok.json().dish.name).toBe('Allgäuer Käsespätzle');
    const arch = await k.as('owner').post(`/allergens/dishes/${d.id}/archive`);
    expect(arch.body.dish.archivedAt).not.toBeNull();
    expect((await k.as('owner').get('/allergens/dishes')).body).toEqual([]);
    expect((await k.as('owner').get('/allergens/dishes?archived=true')).body).toHaveLength(1);
  });

  it('prints a guest overview with complete allergen names, not internal ingredient sources', async () => {
    const d = (await k.as('owner').post('/allergens/dishes', spaetzle())).body.dish;
    const noAllergens = (await k.as('owner').post('/allergens/dishes', { name: 'Čaj', validFrom: today, allergens: set({}) })).body.dish;
    const rows = guestAllergenRows([d, noAllergens], 'sl');
    expect(rows[0]?.allergens).toHaveLength(3);
    expect(rows[0]?.allergens.join(' ')).toMatch(/gluten/i);
    expect(JSON.stringify(rows)).not.toContain('Weizenmehl');
    expect(rows[1]?.allergens).toEqual([]);
    const pdf = await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/guests.pdf?language=sl', headers: { cookie: k.cookies.station } });
    expect(pdf.statusCode).toBe(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');
    expect(pdf.rawPayload.subarray(0, 5).toString()).toBe('%PDF-');
    expect((await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/guests.pdf?dishIds=bogus', headers: { cookie: k.cookies.station } })).statusCode).toBe(400);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/guests.pdf?dishIds=00000000-0000-4000-8000-000000000001', headers: { cookie: k.cookies.station } })).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/guests.pdf' })).statusCode).toBe(401);
  });

  it('rejects incomplete stored allergen sets and over-limit exports instead of omitting dishes', async () => {
    const broken = await ctx.db.insertInto('dish').values({ organization_id: k.org, name: 'Nepopolni podatki' }).returning('id').executeTakeFirstOrThrow();
    await ctx.db.insertInto('dish_version').values({ organization_id: k.org, dish_id: broken.id, version: 1, allergens: JSON.stringify({ milk: { contains: false } }), valid_from: today }).execute();
    for (const path of ['sheet.pdf', 'guests.pdf']) {
      const res = await ctx.app.inject({ method: 'GET', url: `/api/v1/allergens/${path}`, headers: { cookie: k.cookies.station } });
      expect(res.statusCode).toBe(409);
      expect(res.json().type).toContain('allergens-not-yet-valid');
    }
    await ctx.db.updateTable('dish').set({ archived_at: new Date() }).where('id', '=', broken.id).execute();
    await sql`insert into dish (organization_id, name) select ${k.org}, 'Jed ' || n from generate_series(1, 1001) as n`.execute(ctx.db);
    for (const path of ['sheet.pdf', 'guests.pdf']) {
      const res = await ctx.app.inject({ method: 'GET', url: `/api/v1/allergens/${path}`, headers: { cookie: k.cookies.station } });
      expect(res.statusCode).toBe(409);
      expect(res.json().type).toContain('allergens-too-many');
    }
  });

  it('renders the allergen sheet PDF for the station', async () => {
    await k.as('owner').post('/allergens/dishes', spaetzle());
    await k.as('owner').post('/allergens/dishes', { name: 'Sesam-Brötchen', validFrom: today, allergens: set({ gluten: 'Weizenmehl', sesame: 'Sesamsaat' }) });
    const res = await ctx.app.inject({ method: 'GET', url: '/api/v1/allergens/sheet.pdf', headers: { cookie: k.cookies.station } });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.rawPayload.subarray(0, 5).toString()).toBe('%PDF-');
    expect(res.rawPayload.length).toBeGreaterThan(5000);
  });

  it('does not show another organisation\'s dish', async () => {
    const d = (await k.as('owner').post('/allergens/dishes', spaetzle())).body.dish;
    await ctx.db.updateTable('dish').set({ organization_id: (await ctx.db.insertInto('organization').values({ name: 'Andere' }).returning('id').executeTakeFirstOrThrow()).id }).where('id', '=', d.id).execute();
    expect((await k.as('owner').get(`/allergens/dishes/${d.id}`)).status).toBe(404);
  });
});
