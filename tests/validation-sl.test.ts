import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { validationMessageSl } from '../src/server/http/validation-sl.ts';
import { problemText } from '../src/server/http/problem.ts';
import { client, reset, setupOrganization, testApp } from './helpers.ts';

const ctx = await testApp();
afterAll(() => ctx.close());
beforeEach(() => reset(ctx.db));

describe('Slovenian validation messages', () => {
  it('localises common Zod defaults while preserving custom messages', () => {
    expect(validationMessageSl('invalid_type', 'Invalid input: expected string, received number', {})).toBe('Neveljaven vnos: pričakovano besedilo, prejeto število.');
    expect(validationMessageSl('too_small', 'Too small: expected string to have >=3 characters', { minimum: 3, inclusive: true, origin: 'string' })).toBe('Število znakov mora biti najmanj 3.');
    expect(validationMessageSl('too_big', 'Too big: expected number to be <10', { maximum: 10, inclusive: false, origin: 'number' })).toBe('Vrednost mora biti manj kot 10.');
    expect(validationMessageSl('invalid_value', 'Invalid option: expected one of "de"|"en"', { values: ['de', 'en'] })).toBe('Izberi dovoljeno vrednost: "de", "en".');
    expect(validationMessageSl('invalid_format', 'Invalid email address', { format: 'email' })).toBe('Neveljaven e-poštni naslov.');
    expect(validationMessageSl('invalid_format', 'Bitte eine vollständige Adresse.', { format: 'url' })).toBe('Bitte eine vollständige Adresse.');
    expect(problemText('sl', 'Die Startsprache muss unter den Sprachen sein.')).toBe('Začetni jezik mora biti med izbranimi jeziki.');
  });

  it('returns translated field errors without changing English or German responses', async () => {
    for (const lang of ['sl', 'en', 'de'] as const) {
      const response = await ctx.app.inject({ method: 'PUT', url: '/api/v1/language', headers: { cookie: `ui_lang=${lang}` }, payload: { language: 'fr' } });
      expect(response.statusCode).toBe(400);
      expect(response.json().errors[0].field).toBe('language');
      expect(response.json().errors[0].message).toContain(lang === 'sl' ? 'Izberi dovoljeno vrednost' : 'Invalid option');
    }
    const { cookie } = await setupOrganization(ctx.app);
    const admin = client(ctx.app, { cookie });
    await ctx.app.inject({ method: 'PUT', url: '/api/v1/language', headers: { cookie }, payload: { language: 'sl' } });
    const invalid = await admin.post('/persons', { firstName: 'Eva', lastName: 'A', email: 'bad' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'email', message: 'Navedi veljaven e-poštni naslov.' })]));
  });
});
