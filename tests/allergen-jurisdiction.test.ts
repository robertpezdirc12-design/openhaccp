import { describe, expect, it } from 'vitest';
import { allergenSheetLegalText } from '../src/server/pdf/allergens.ts';
import type { UiLang } from '../src/shared/lang.ts';

describe('allergen document jurisdiction is independent of language', () => {
  for (const lang of ['de', 'en', 'sl'] as UiLang[]) {
    it(`${lang}: includes only the selected jurisdiction and limits the German oral notice`, () => {
      const de = allergenSheetLegalText(lang, 'DE', true);
      const si = allergenSheetLegalText(lang, 'SI', true);
      const unset = allergenSheetLegalText(lang, null, true);
      expect(de.basis).toContain('LMIDV');
      expect(de.oral?.text).toContain('LMIDV');
      expect(allergenSheetLegalText(lang, 'DE', false).oral).toBeNull();
      expect(si.basis).not.toContain('LMIDV');
      expect(si.basis).toMatch(/3/);
      expect(si.oral).toBeNull();
      expect(unset.basis).not.toContain('LMIDV');
      expect(unset.oral).toBeNull();
      expect(unset.basis).toContain('1169/2011');
    });
  }
});
