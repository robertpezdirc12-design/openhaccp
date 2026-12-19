import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { reset, testApp } from '../helpers.ts';
import { haccpOrg } from './fixtures.ts';

vi.mock('../../src/server/pdf/allergens.ts', () => ({
  renderAllergenSheet: async (input: unknown) => Buffer.from(JSON.stringify(input)),
}));
const ctx = await testApp();
afterAll(() => ctx.close());
beforeEach(async () => reset(ctx.db));

it('passes the organisation choice, not the document language, to PDF rendering', async () => {
  const k = await haccpOrg(ctx);
  const pdf = async (language: string) => {
    const response = await ctx.app.inject({ method: 'GET', url: `/api/v1/allergens/sheet.pdf?language=${language}`, headers: { cookie: k.cookies.station } });
    expect(response.statusCode).toBe(200);
    return JSON.parse(response.rawPayload.toString());
  };
  await k.as('owner').patch('/plan/settings', { oralAllergenNotice: true });
  expect(await pdf('sl')).toMatchObject({ jurisdiction: null, oralNotice: true, lang: 'sl' });
  await k.as('owner').patch('/plan/settings', { allergenJurisdiction: 'SI' });
  expect(await pdf('de')).toMatchObject({ jurisdiction: 'SI', oralNotice: true, lang: 'de' });
  await k.as('owner').patch('/plan/settings', { allergenJurisdiction: 'DE' });
  expect(await pdf('sl')).toMatchObject({ jurisdiction: 'DE', oralNotice: true, lang: 'sl' });
});
