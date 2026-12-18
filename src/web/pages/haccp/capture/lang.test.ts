import { describe, expect, it } from 'vitest';
import { LANGS } from '../../../../shared/haccp/i18n.ts';
import { translate } from '../../../i18n/index.ts';
import { ApiError } from '../../../lib/api.ts';
import { problemCodeText, problemText } from './lang.ts';

describe('capture problem translations', () => {
  it('uses the selected capture language for a full offline queue', () => {
    const error = new ApiError({ type: 'offline-full', title: 'Speicher voll – bitte online gehen.', status: 0 });
    for (const lang of LANGS) {
      const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);
      expect(problemText(error, t, lang)).toEqual({ code: 'offline-full', text: translate(lang, 'offline.full'), detail: undefined });
      expect(problemCodeText('offline-full', t)).toBe(translate(lang, 'offline.full'));
    }
    expect(problemText(error, (key) => translate('sl', key), 'sl').text).toBe('Shramba je polna – poveži se z omrežjem.');
  });

  it('preserves fallback titles and German details without leaking details into another capture language', () => {
    const error = new ApiError({ type: 'https://example.org/problems/unknown', title: 'Naslov', detail: 'Podrobnost', status: 400 });
    expect(problemText(error, (key) => translate('sl', key), 'sl')).toEqual({ code: 'unknown', text: 'Naslov', detail: undefined });
    expect(problemText(error, (key) => translate('de', key), 'de')).toEqual({ code: 'unknown', text: 'Naslov', detail: 'Podrobnost' });
    expect(problemCodeText('unknown', (key) => translate('sl', key))).toBe('unknown');
  });
});
