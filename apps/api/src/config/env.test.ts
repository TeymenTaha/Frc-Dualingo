import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.ts';

const DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';

describe('loadEnv', () => {
  it('applies defaults', () => {
    expect(loadEnv({ DATABASE_URL })).toMatchObject({
      API_PORT: 3000,
      NODE_ENV: 'development',
      SESSION_TTL_DAYS: 30,
    });
  });

  it('rejects an invalid port', () => {
    expect(() => loadEnv({ DATABASE_URL, API_PORT: 'abc' })).toThrow(/Invalid environment configuration/);
  });

  it('requires a PostgreSQL database URL', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ DATABASE_URL: 'mysql://localhost/db' })).toThrow(/DATABASE_URL/);
  });
});
