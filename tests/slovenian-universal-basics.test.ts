import { describe, expect, it } from 'vitest';
import { SLOVENIAN_CATERING_BASICS } from '../src/shared/haccp/slovenian-basics.ts';
import { slRestaurantPack } from '../src/server/packs/sl-restaurant.ts';

describe('common Slovenian catering reference', () => {
  it('links the shared topics to official sources and only actual starter templates', () => {
    expect(SLOVENIAN_CATERING_BASICS.map((item) => item.key)).toEqual(['registration', 'hygiene', 'haccp', 'traceability', 'allergens']);
    const keys = new Set(slRestaurantPack.templates.map((t) => t.key));
    for (const item of SLOVENIAN_CATERING_BASICS) {
      expect(item.sources.length).toBeGreaterThan(0);
      for (const source of item.sources) {
        const host = new URL(source.url).hostname;
        expect(['www.gov.si', 'eur-lex.europa.eu', 'pisrs.si']).toContain(host);
      }
      for (const key of item.templateKeys) expect(keys.has(key), key).toBe(true);
    }
  });
});
