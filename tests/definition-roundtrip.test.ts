import { describe, expect, it } from 'vitest';
import { normaliseValues, resolveLimits } from '../src/shared/haccp/evaluate.ts';
import { templateDefinition } from '../src/shared/haccp/fields.ts';
import { fromDraft, toDraft } from '../src/web/pages/haccp/plan/DefinitionEditor.tsx';
import { slRestaurantPack } from '../src/server/packs/sl-restaurant.ts';

const base = { schema: 1, legalBasis: 'EU 852/2004', sourceUrl: 'https://example.org/regulation', rules: [], correctiveActions: [] };
const manual = { min: -3, max: 4, basis: 'Lastno merilo', sourceUrl: 'https://example.org/merilo' };

describe('customising template definitions', () => {
  it('retains mixed equipment/profile/manual limits when another field is edited', () => {
    for (const limit of [{ fromEquipment: true, ...manual }, { fromEquipment: true, profile: 'cold', ...manual }, { profile: 'cold', ...manual }]) {
      const original = templateDefinition.parse({ ...base, fields: [{ key: 'temp', type: 'temperature', label: 'Temperatura', required: true, limit }] });
      const draft = toDraft(original);
      draft.intro = 'Prilagojeno navodilo';
      const changed = templateDefinition.parse(fromDraft(draft));
      expect(changed.fields[0]).toMatchObject({ limit });
      if (!('profile' in limit)) {
        expect(resolveLimits(changed, new Map(), null).temp).toMatchObject({ min: -3, max: 4, basis: 'Lastno merilo' });
      }
    }
  });

  it('retains each Slovenian starter text limit and permits a user-defined limit', () => {
    for (const template of slRestaurantPack.templates) {
      const original = templateDefinition.parse(template.definition);
      const next = templateDefinition.parse(fromDraft(toDraft(original)));
      for (const field of original.fields) {
        if (field.type !== 'text') continue;
        expect(next.fields.find((f) => f.key === field.key)).toMatchObject(field);
      }
    }
    const d = toDraft(templateDefinition.parse({ ...base, fields: [{ key: 'x', type: 'text', label: 'Besedilo' }] }));
    d.fields[0]!.maxLength = '17';
    const saved = templateDefinition.parse(fromDraft(d));
    expect(normaliseValues(saved, { x: 'a'.repeat(18) }).errors).toHaveLength(1);
    d.fields[0]!.maxLength = '0';
    expect(templateDefinition.safeParse(fromDraft(d)).success).toBe(false);
    d.fields[0]!.maxLength = '';
    expect(templateDefinition.parse(fromDraft(d)).fields[0]).not.toHaveProperty('maxLength');
  });
});
