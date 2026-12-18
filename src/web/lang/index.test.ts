import { describe, expect, it } from 'vitest';
import { languageFromCookie, text } from './index.ts';

describe('unavailable server language', () => {
  it('uses only a valid language cookie as a fallback', () => {
    expect(languageFromCookie('other=x; ui_lang=sl; session=y')).toBe('sl');
    expect(languageFromCookie('ui_lang=en')).toBe('en');
    expect(languageFromCookie('not_ui_lang=sl; ui_lang=xx')).toBeNull();
    expect(languageFromCookie('')).toBeNull();
  });
  it('translates the error and retains its brand in all interface languages', () => {
    for (const lang of ['de', 'en', 'sl'] as const) {
      expect(text(lang, 'app.unavailable.title', { brand: 'OpenHACCP' })).toContain('OpenHACCP');
      expect(text(lang, 'app.unavailable.detail')).not.toBe('app.unavailable.detail');
      expect(text(lang, 'app.unavailable.retry')).not.toBe('app.unavailable.retry');
    }
    expect(text('sl', 'app.unavailable.retry')).toBe('Poskusi znova');
    expect(text('en', 'app.unavailable.retry')).toBe('Try again');
  });
});
