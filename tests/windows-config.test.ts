import { describe, expect, it } from 'vitest';
import { windowsConfigurationError } from '../src/server/windows-config.ts';

describe('Windows local configuration', () => {
  const DATA_KEY = Buffer.alloc(32, 42).toString('base64');
  it('requires an explicit PostgreSQL database and encryption key', () => {
    expect(windowsConfigurationError({})).toMatch(/DATABASE_URL/);
    expect(windowsConfigurationError({ DATABASE_URL: 'http://example.com/db', DATA_KEY })).toMatch(/DATABASE_URL/);
    expect(windowsConfigurationError({ DATABASE_URL: 'postgres://localhost/', DATA_KEY })).toMatch(/DATABASE_URL/);
    expect(windowsConfigurationError({ DATABASE_URL: 'postgres://localhost/db' })).toMatch(/DATA_KEY/);
    expect(windowsConfigurationError({ DATABASE_URL: 'postgres://localhost/db', DATA_KEY: 'short' })).toMatch(/DATA_KEY/);
    expect(windowsConfigurationError({ DATABASE_URL: 'postgres://localhost/db', DATA_KEY })).toBeNull();
  });
});
