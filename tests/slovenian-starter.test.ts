import { describe, expect, it } from 'vitest';
import { templateDefinition } from '../src/shared/haccp/fields.ts';
import { schedule } from '../src/shared/haccp/schedule.ts';
import { packByKey, packTemplate } from '../src/server/packs/index.ts';
import { slRestaurantPack } from '../src/server/packs/sl-restaurant.ts';

describe('opt-in Slovenian restaurant starter', () => {
  it('contains validated, separate templates without unreviewed numerical limits', () => {
    expect(packByKey('sl_restaurant')).toBe(slRestaurantPack);
    expect(slRestaurantPack.conceptStarter).toEqual([]);
    expect(slRestaurantPack.templates.length).toBeGreaterThanOrEqual(8);
    expect(new Set(slRestaurantPack.templates.map((t) => t.key)).size).toBe(slRestaurantPack.templates.length);
    for (const t of slRestaurantPack.templates) {
      expect(t.key).toMatch(/^sl_/);
      expect(packTemplate('sl_restaurant', t.key)).toBe(t);
      expect(schedule.parse(t.schedule).kind).toBe('on_demand');
      const d = templateDefinition.parse(t.definition);
      expect(d.sourceUrl).toMatch(/^https:\/\//);
      expect(`${d.legalBasis} ${JSON.stringify(d.fields)}`).not.toMatch(/Tier-LMHV|IfSG|TLMV|LMIDV/);
      expect(d.rules).toEqual([]);
      expect(d.correctiveActions).toEqual([]);
      expect(d.fields.some((f) => f.type === 'yes_no' && f.expected === true)).toBe(true);
      for (const f of d.fields) {
        if (f.type === 'temperature') {
          expect(f.limit).toBeUndefined();
          expect(d.intro).toContain('ob namestitvi temperature ne presoja samodejno');
        }
        if (f.key === 'merilo' || f.key === 'meja') expect(f.allowNa).toBeUndefined();
      }
    }
  });
});
