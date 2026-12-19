import { describe, expect, it } from 'vitest';
import { TEMPLATE_CATEGORIES } from '../src/shared/haccp/labels.ts';
import { fromDraft, starterDraft } from '../src/web/pages/haccp/plan/DefinitionEditor.tsx';

describe('new template defaults after choosing a Slovenian pack', () => {
  for (const lang of ['de', 'en', 'sl'] as const) {
    it(`${lang}: no starter category silently assigns a temperature profile`, () => {
      for (const category of TEMPLATE_CATEGORIES) {
        const def = fromDraft(starterDraft(category, lang, true));
        for (const field of def.fields) if (field.type === 'temperature') expect(field.limit).toBeUndefined();
        expect(def.sourceUrl).toContain('/SL/');
      }
    });
  }
  it('keeps existing German defaults independent of the interface language', () => {
    for (const lang of ['de', 'en', 'sl'] as const) {
      const field = fromDraft(starterDraft('chill', lang)).fields[0]!;
      expect(field.type).toBe('temperature');
      if (field.type === 'temperature') expect(field.limit).toMatchObject({ fromEquipment: true, profile: 'chilled' });
    }
  });
});
