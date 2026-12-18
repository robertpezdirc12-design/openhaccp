import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILES, profileLabel } from '../src/server/haccp/limits.ts';
import { pdfName } from '../src/server/haccp-export/run.ts';
import { PROBLEM_TEXTS } from '../src/server/lang/catalog/problems.ts';
import { problemText } from '../src/server/http/problem.ts';
import { en as packEn } from '../src/server/packs/i18n/en.ts';
import { sl as packSl } from '../src/server/packs/i18n/sl.ts';
import { de } from '../src/web/i18n/de.ts';
import { sl } from '../src/web/i18n/sl.ts';
import { translate } from '../src/web/i18n/index.ts';

const holes = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

describe('Slovenian translations', () => {
  it('translates only unchanged default profile labels and localizes PDF filenames', () => {
    for (const p of DEFAULT_PROFILES) {
      expect(profileLabel(p.key, p.label, 'sl')).not.toBe(p.label);
      expect(profileLabel(p.key, 'Moje ime', 'sl')).toBe('Moje ime');
      expect(profileLabel(p.key, p.label, 'en')).toBe(p.label);
      expect(profileLabel(p.key, p.label, 'de')).toBe(p.label);
    }
    expect(pdfName('123', 'sl')).toBe('Samokontrole-123.pdf');
    expect(pdfName('123', 'de')).toBe('Eigenkontrollen-123.pdf');
    expect(pdfName('123', 'en')).toBe('Self-checks-123.pdf');
  });

  it('covers capture texts and retains their placeholders', () => {
    expect(Object.keys(sl).sort()).toEqual(Object.keys(de).sort());
    for (const key of Object.keys(de) as (keyof typeof de)[]) {
      expect(sl[key], key).toBeTruthy();
      expect(holes(sl[key]!), key).toEqual(holes(de[key]));
    }
    expect(translate('sl', 'today.progress', { done: 2, total: 3 })).toBe('Opravljenih 2 od 3 kontrol');
  });

  it('covers all shipped pack texts', () => {
    expect(Object.keys(packSl).sort()).toEqual(Object.keys(packEn).sort());
    for (const [key, english] of Object.entries(packEn)) {
      expect(packSl[key], key).toBeTruthy();
      expect(holes(packSl[key]!), key).toEqual(holes(english));
    }
  });

  it('covers problem texts and preserves placeholders and translated nouns', () => {
    for (const [source, , translated] of PROBLEM_TEXTS) {
      expect(translated, source).toBeTruthy();
      expect(holes(translated), source).toEqual(holes(source));
    }
    expect(problemText('sl', 'Gerät nicht gefunden.')).toBe('Ni najdeno: Naprava.');
    expect(problemText('sl', 'Wähle höchstens 31 Tage.')).toBe('Izberi največ 31 dni.');
  });
});
