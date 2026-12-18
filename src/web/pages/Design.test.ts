import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Me } from '../../shared/auth.ts';
import { Design } from './Design.tsx';

const state = vi.hoisted(() => ({ lang: 'sl' as 'sl' | 'de' }));
vi.mock('../lang/index.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../lang/index.ts')>(),
  useUiLang: () => ({ lang: state.lang, setLang: async () => undefined }),
}));

const me = { roles: ['Inhaber:in'] } as Me;

describe('design reference', () => {
  it('shows examples and descriptions in Slovenian', () => {
    state.lang = 'sl';
    const html = renderToStaticMarkup(createElement(Design, { me }));
    expect(html).toContain('Oblikovanje');
    expect(html).toContain('Hladilnica 1');
    expect(html).toContain('Shrani kontrolo');
    expect(html).toContain('Nobena kontrola še ni načrtovana');
    expect(html).not.toContain('Kühlraum 1');
  });

  it('keeps the original German examples', () => {
    state.lang = 'de';
    const html = renderToStaticMarkup(createElement(Design, { me }));
    expect(html).toContain('Gestaltung');
    expect(html).toContain('Kühlraum 1');
    expect(html).toContain('Kontrolle speichern');
  });
});
