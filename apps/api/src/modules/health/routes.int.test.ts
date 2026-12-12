import { afterAll, describe, expect, it } from 'vitest';
import { createTestContext } from '../../test/testApp.ts';

const ctx = createTestContext();
afterAll(() => ctx.close());

describe('GET /api/health', () => {
  it('reports the service as healthy', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('returns the standard error shape for unknown routes', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/nope' });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('NOT_FOUND');
  });
});
