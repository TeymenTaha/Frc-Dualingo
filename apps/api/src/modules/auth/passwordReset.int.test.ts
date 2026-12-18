import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../../app.ts';
import { loadEnv } from '../../config/env.ts';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

const requestReset = (email: string, ip = '10.0.0.1') =>
  ctx.app.inject({ method: 'POST', url: '/api/auth/password-reset', payload: { email }, remoteAddress: ip });

// Rate limits live in memory for the whole file, so every test uses its own IP addresses and e-mails.
const confirm = (token: string, newPassword: string, ip = '10.1.0.1') =>
  ctx.app.inject({
    method: 'POST',
    url: '/api/auth/password-reset/confirm',
    payload: { token, newPassword },
    remoteAddress: ip,
  });

const login = (email: string, password: string) =>
  ctx.app.inject({ method: 'POST', url: '/api/auth/login', payload: { email, password } });

/** The token from the last e-mail's link. */
function lastToken(): string {
  const text = ctx.sentMail.at(-1)?.text ?? '';
  const match = /\/reset-password\?token=([A-Za-z0-9_-]{43})/.exec(text);
  if (!match?.[1]) throw new Error(`no reset link in: ${text}`);
  return match[1];
}

const NEW_PASSWORD = 'brand-new-password-42';

describe('password reset by e-mail', () => {
  it('e-mails a one-time link that sets a new password and signs out every session', async () => {
    const cookie = await registerUser(ctx.app, { email: 'ada@example.com', username: 'ada' });
    await ctx.prisma.user.update({ where: { username: 'ada' }, data: { locale: 'tr' } });

    const response = await requestReset('Ada@Example.com');
    expect(response.statusCode).toBe(202);
    expect(ctx.sentMail).toHaveLength(1);
    expect(ctx.sentMail[0]).toMatchObject({ to: 'ada@example.com', subject: 'FRC Learn şifre sıfırlama' });
    expect(ctx.sentMail[0]?.text).toContain('http://localhost:5173/reset-password?token=');
    // Only the hash is stored.
    const stored = await ctx.prisma.passwordResetToken.findFirstOrThrow();
    expect(stored.tokenHash).not.toBe(lastToken());

    expect((await confirm(lastToken(), NEW_PASSWORD)).statusCode).toBe(204);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/me', headers: { cookie } })).statusCode).toBe(401);
    expect((await login('ada@example.com', NEW_PASSWORD)).statusCode).toBe(200);

    const reused = await confirm(lastToken(), 'another-password-43');
    expect(reused.statusCode).toBe(400);
    expect(reused.json().error.code).toBe('RESET_TOKEN_INVALID');
  });

  it('answers the same for unknown and suspended accounts without sending mail', async () => {
    await registerUser(ctx.app, { email: 'grace@example.com', username: 'grace' });
    await ctx.prisma.user.update({ where: { username: 'grace' }, data: { suspendedAt: new Date() } });
    expect((await requestReset('nobody@example.com')).statusCode).toBe(202);
    expect((await requestReset('grace@example.com')).statusCode).toBe(202);
    expect(ctx.sentMail).toHaveLength(0);
  });

  it('keeps only the newest link and rejects expired, unknown and malformed tokens', async () => {
    await registerUser(ctx.app, { email: 'linus@example.com', username: 'linus' });
    await requestReset('linus@example.com', '10.0.0.3');
    const first = lastToken();
    await requestReset('linus@example.com', '10.0.0.3');
    expect((await confirm(first, NEW_PASSWORD, '10.1.0.3')).json().error.code).toBe('RESET_TOKEN_INVALID');

    await ctx.prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await confirm(lastToken(), NEW_PASSWORD, '10.1.0.3')).json().error.code).toBe('RESET_TOKEN_INVALID');
    expect((await confirm('A'.repeat(43), NEW_PASSWORD, '10.1.0.3')).json().error.code).toBe('RESET_TOKEN_INVALID');
    expect((await confirm('short', NEW_PASSWORD, '10.1.0.3')).json().error.code).toBe('RESET_TOKEN_INVALID');
    expect((await confirm(lastToken(), 'short', '10.1.0.3')).json().error.fields).toEqual({ newPassword: 'PASSWORD_TOO_SHORT' });
  });

  it('limits requests per address and per IP', async () => {
    await registerUser(ctx.app, { email: 'limited@example.com', username: 'limited' });
    const codes: number[] = [];
    for (let attempt = 0; attempt < 6; attempt += 1)
      codes.push((await requestReset('limited@example.com', '10.0.0.9')).statusCode);
    expect(codes).toEqual([202, 202, 202, 202, 202, 429]);
    // Another address from another IP is not affected.
    expect((await requestReset('other@example.com', '10.0.0.10')).statusCode).toBe(202);
  });

  it('reports the feature as unavailable without a mailer', async () => {
    const env = loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL: process.env['TEST_DATABASE_URL'] ?? '',
    });
    const app = buildApp({ env, prisma: ctx.prisma, mailer: null });
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/password-reset',
      payload: { email: 'ada@example.com' },
    });
    expect(response.statusCode).toBe(503);
    expect(response.json().error.code).toBe('PASSWORD_RESET_UNAVAILABLE');
    await app.close();
  });
});
