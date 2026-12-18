import { describe, expect, it } from 'vitest';
import { agents } from './catalog/agents.ts';
import { core } from './catalog/core.ts';
import { product } from './catalog/product.ts';
import { shell } from './catalog/shell.ts';

const placeholders = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

describe('interface language catalogs', () => {
  for (const [name, catalog] of Object.entries({ agents, core, product, shell })) {
    it(`${name} has all keys and placeholders in English and Slovenian`, () => {
      const de: Record<string, string> = catalog.de;
      for (const translated of [catalog.en, catalog.sl] as Record<string, string>[]) {
        expect(Object.keys(translated).sort()).toEqual(Object.keys(de).sort());
        for (const [key, value] of Object.entries(de)) {
          expect(translated[key], key).toBeTruthy();
          expect(placeholders(translated[key]!), key).toEqual(placeholders(value));
        }
      }
    });
  }
});
