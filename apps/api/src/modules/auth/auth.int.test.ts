import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../../app.ts';
import { loadEnv } from '../../config/env.ts';
import { createTestContext, registerUser, sessionCookieFrom, VALID_REGISTRATION } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

describe('POST /api/auth/register', () => {
  it('creates a user, starts a session and never returns the password hash', async () => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { ...VALID_REGISTRATION, email: 'Ada@Example.com', username: 'Ada' },
    });
    expect(response.statusCode).toBe(201);
    const me = response.json();
    expect(me).toMatchObject({
      email: 'ada@example.com',
      username: 'ada',
      locale: 'tr',
      timezone: 'Europe/Istanbul',
      onboardingCompleted: false,
      tracks: [],
    });
    expect(response.body).not.toContain('passwordHash');

    const cookie = response.cookies.find((entry) => entry.name === 'frc_session');
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/' });

    const stored = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'ada@example.com' } });
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it('stores only a hash of the session token', async () => {
    const response = await ctx.app.inject({ method: 'POST', url: '/api/auth/register', payload: VALID_REGISTRATION });
    const token = sessionCookieFrom(response).split('=')[1];
    const sessions = await ctx.prisma.session.findMany();
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.id).not.toBe(token);
  });

  it('rejects duplicate emails and usernames case-insensitively', async () => {
    await registerUser(ctx.app);
    const sameEmail = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { ...VALID_REGISTRATION, email: 'ADA@example.com', username: 'other' },
    });
    expect(sameEmail.statusCode).toBe(409);
    expect(sameEmail.json().error.code).toBe('EMAIL_TAKEN');

    const sameUsername = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { ...VALID_REGISTRATION, email: 'other@example.com', username: 'ADA' },
    });
    expect(sameUsername.statusCode).toBe(409);
    expect(sameUsername.json().error.code).toBe('USERNAME_TAKEN');
  });

  it('returns field-level validation codes', async () => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { ...VALID_REGISTRATION, email: 'bad', password: 'short' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: { email: 'EMAIL_INVALID', password: 'PASSWORD_TOO_SHORT' },
    });
  });

  it('rejects cross-origin state-changing requests', async () => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      headers: { origin: 'https://evil.example' },
      payload: VALID_REGISTRATION,
    });
    expect(response.statusCode).toBe(403);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the correct password', async () => {
    await registerUser(ctx.app);
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'ADA@example.com', password: VALID_REGISTRATION.password },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().username).toBe('ada');
    expect(sessionCookieFrom(response)).toMatch(/^frc_session=/);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await registerUser(ctx.app);
    const wrongPassword = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: VALID_REGISTRATION.email, password: 'wrong password' },
    });
    const unknownEmail = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'nobody@example.com', password: 'wrong password' },
    });
    expect(wrongPassword.statusCode).toBe(401);
    expect(unknownEmail.statusCode).toBe(401);
    expect(wrongPassword.json()).toEqual(unknownEmail.json());
  });

  it('rate limits repeated failures for the same account', async () => {
    const attempt = () =>
      ctx.app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: { email: 'limited@example.com', password: 'wrong password' },
      });
    for (let i = 0; i < 10; i += 1) expect((await attempt()).statusCode).toBe(401);
    expect((await attempt()).statusCode).toBe(429);
  });
});

describe('session lifecycle', () => {
  it('authenticates /api/me with the cookie and ends on logout', async () => {
    const cookie = await registerUser(ctx.app);

    const me = await ctx.app.inject({ method: 'GET', url: '/api/me', headers: { cookie } });
    expect(me.statusCode).toBe(200);

    const logout = await ctx.app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie } });
    expect(logout.statusCode).toBe(204);
    expect(await ctx.prisma.session.count()).toBe(0);

    const after = await ctx.app.inject({ method: 'GET', url: '/api/me', headers: { cookie } });
    expect(after.statusCode).toBe(401);
    expect(after.json().error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects requests without a session', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/me' });
    expect(response.statusCode).toBe(401);
  });

  it('rejects and deletes expired sessions', async () => {
    const cookie = await registerUser(ctx.app);
    await ctx.prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    const response = await ctx.app.inject({ method: 'GET', url: '/api/me', headers: { cookie } });
    expect(response.statusCode).toBe(401);
    expect(await ctx.prisma.session.count()).toBe(0);
  });

  it('extends a session past half of its lifetime and re-sends the cookie', async () => {
    const cookie = await registerUser(ctx.app);
    const soon = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await ctx.prisma.session.updateMany({ data: { expiresAt: soon } });
    const response = await ctx.app.inject({ method: 'GET', url: '/api/me', headers: { cookie } });
    expect(response.statusCode).toBe(200);
    expect(sessionCookieFrom(response)).toBe(cookie);
    const session = await ctx.prisma.session.findFirstOrThrow();
    expect(session.expiresAt.getTime()).toBeGreaterThan(soon.getTime());
  });
});

describe('registration rate limit', () => {
  it('blocks an IP after the configured number of registrations', async () => {
    const env = loadEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent', DATABASE_URL: process.env['TEST_DATABASE_URL'] });
    const app = buildApp({
      env,
      prisma: ctx.prisma,
      authRateLimits: { loginPer15Min: 10, registerPerHour: 2, passwordCheckPer15Min: 10, passwordResetPerHour: 5 },
    });
    try {
      const attempt = (n: number) =>
        app.inject({
          method: 'POST',
          url: '/api/auth/register',
          payload: { ...VALID_REGISTRATION, email: `user${n}@example.com`, username: `user${n}` },
        });
      expect((await attempt(1)).statusCode).toBe(201);
      expect((await attempt(2)).statusCode).toBe(201);
      expect((await attempt(3)).statusCode).toBe(429);
    } finally {
      await app.close();
    }
  });
});
