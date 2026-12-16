import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../app.ts';
import { loadEnv } from '../../config/env.ts';
import { createPrismaClient } from '../../lib/db.ts';
import { createTestContext } from '../../test/testApp.ts';

const ctx = createTestContext();
afterAll(() => ctx.close());

describe('GET /api/health', () => {
  it('reports the service as healthy', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('reports 503 when the database is unreachable', async () => {
    // Nothing listens on port 1, so every query fails fast.
    const url = 'postgresql://nobody:nothing@127.0.0.1:1/none';
    const prisma = createPrismaClient(url);
    const app = buildApp({ env: loadEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent', DATABASE_URL: url }), prisma });
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: 'unavailable' });
    await app.close();
    await prisma.$disconnect();
  });

  it('returns the standard error shape for unknown routes', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/nope' });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('NOT_FOUND');
  });
});
