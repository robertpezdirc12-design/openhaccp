import { describe, expect, it } from 'vitest';
import { missingSuggestions } from './flow-wizard.ts';

describe('process wizard selection', () => {
  const label = (key: string) => ({ goods: 'Prejem živil', cooking: 'Toplotna obdelava', transport: 'Prevoz / dostava' })[key] ?? key;
  it('adds only explicitly selected names in process order', () => {
    expect(missingSuggestions(['transport', 'goods'], [], label)).toEqual(['goods', 'transport']);
    expect(missingSuggestions([], [], label)).toEqual([]);
  });
  it('only adds field and packing names explicitly selected by the user', () => {
    expect(missingSuggestions(['fieldService', 'packing', 'fieldPreparation'], [], label)).toEqual(['packing', 'fieldPreparation', 'fieldService']);
    expect(missingSuggestions([], [], label)).toEqual([]);
  });
  it('avoids exact matches without guessing whether distinct labels have the same meaning', () => {
    expect(missingSuggestions(['goods', 'cooking'], [' PREJEM ŽIVIL ', 'Kuhanje'], label)).toEqual(['cooking']);
    expect(missingSuggestions(['goods', 'goods'], [], label)).toEqual(['goods']);
  });
});
