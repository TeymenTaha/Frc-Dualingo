import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app.ts';
import { loadEnv } from '../config/env.ts';
import { createPrismaClient } from '../lib/db.ts';
import { SESSION_COOKIE } from '../modules/auth/cookies.ts';
import { CONTENT_SECURITY_POLICY } from './securityHeaders.ts';

const databaseUrl = process.env['TEST_DATABASE_URL'] ?? '';
const prisma = createPrismaClient(databaseUrl);
const env = (nodeEnv: 'test' | 'production') =>
  loadEnv({ NODE_ENV: nodeEnv, LOG_LEVEL: 'silent', DATABASE_URL: databaseUrl });
afterAll(() => prisma.$disconnect());

describe('security headers', () => {
  it('sets the policy headers and keeps API responses out of caches', async () => {
    const app = buildApp({ env: env('test'), prisma });
    const response = await app.inject({ method: 'GET', url: '/api/tracks' });
    expect(response.statusCode).toBe(200);
    expect(response.headers).toMatchObject({
      'content-security-policy': CONTENT_SECURITY_POLICY,
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'cache-control': 'no-store',
    });
    expect(response.headers['strict-transport-security']).toBeUndefined();
    // Error responses carry them too.
    const missing = await app.inject({ method: 'GET', url: '/api/nope' });
    expect(missing.headers['x-content-type-options']).toBe('nosniff');
    await app.close();
  });

  it('adds HSTS in production', async () => {
    const app = buildApp({ env: env('production'), prisma });
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.headers['strict-transport-security']).toBe('max-age=31536000');
    await app.close();
  });
});

describe('request rate limit', () => {
  it('limits per session and per IP, made-up cookies included, but never the health check', async () => {
    const app = buildApp({
      env: env('test'),
      prisma,
      requestRateLimits: { perIpPerMinute: 6, perSessionPerMinute: 2 },
    });
    const get = (cookie?: string, url = '/api/tracks') =>
      app.inject({ method: 'GET', url, ...(cookie ? { headers: { cookie: `${SESSION_COOKIE}=${cookie}` } } : {}) });

    expect((await get('a')).statusCode).toBe(200);
    expect((await get('a')).statusCode).toBe(200);
    const limited = await get('a');
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe('TOO_MANY_REQUESTS');

    // A different cookie has its own session budget, but the IP budget (6) still runs out.
    expect((await get('b')).statusCode).toBe(200);
    expect((await get('c')).statusCode).toBe(200);
    expect((await get('d')).statusCode).toBe(200);
    expect((await get('e')).statusCode).toBe(429);

    expect((await get(undefined, '/api/health')).statusCode).toBe(200);
    await app.close();
  });
});
