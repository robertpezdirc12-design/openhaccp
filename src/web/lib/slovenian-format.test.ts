import { describe, expect, it } from 'vitest';
import { formatDate } from '../../shared/haccp/format.ts';
import { text } from '../lang/index.ts';
import { dayHead } from '../pages/haccp/record/entry.tsx';
import { matches } from './commands.ts';
import { bytes, day, localeOf } from './format.ts';
import { nav } from './nav.ts';

describe('Slovenian formatting and navigation search', () => {
  it('formats dates, weekdays and numbers for the selected language', () => {
    expect(localeOf('sl')).toBe('sl-SI');
    expect(localeOf('de')).toBe('de-DE');
    expect(localeOf('en')).toBe('en-GB');
    expect(day('2026-12-14', 'sl')).toBe('14. 12. 2026');
    expect(formatDate('2026-12-14', 'sl')).toBe('14. 12. 2026');
    expect(day('2026-12-14', 'de')).toBe('14.12.2026');
    expect(day('2026-12-14', 'en')).toBe('14/12/2026');
    expect(dayHead('2026-12-14', 'sl').toLowerCase()).toContain('ponedeljek');
    expect(bytes(1536, 'sl')).toBe('1,5 KB');
  });

  it('finds navigation by Slovenian synonyms as well as existing languages', () => {
    const plan = nav.find((item) => item.path === '/plan')!;
    const command = { id: plan.path, label: text('sl', plan.label), keywords: plan.keywords, run: () => undefined };
    for (const query of ['naprave', 'predloge', 'obmocja', 'geräte', 'equipment']) expect(matches(command, query), query).toBe(true);
    const suppliers = nav.find((item) => item.path === '/lieferanten')!;
    expect(matches({ id: suppliers.path, label: text('sl', suppliers.label), keywords: suppliers.keywords, run: () => undefined }, 'prejem blaga')).toBe(true);
  });
});
