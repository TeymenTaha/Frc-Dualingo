import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser, sessionCookieFrom, VALID_REGISTRATION } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

const login = (password: string) =>
  ctx.app.inject({ method: 'POST', url: '/api/auth/login', payload: { email: VALID_REGISTRATION.email, password } });
const me = (cookie: string) => ctx.app.inject({ method: 'GET', url: '/api/me', headers: { cookie } });

describe('POST /api/me/password', () => {
  const change = (cookie: string, payload: object) =>
    ctx.app.inject({ method: 'POST', url: '/api/me/password', headers: { cookie }, payload });

  it('changes the password and signs out other sessions only', async () => {
    const current = await registerUser(ctx.app);
    const other = sessionCookieFrom(await login(VALID_REGISTRATION.password));

    const response = await change(current, {
      currentPassword: VALID_REGISTRATION.password,
      newPassword: 'a brand new passphrase',
    });
    expect(response.statusCode).toBe(204);
    expect((await me(current)).statusCode).toBe(200);
    expect((await me(other)).statusCode).toBe(401);
    expect((await login(VALID_REGISTRATION.password)).statusCode).toBe(401);
    expect((await login('a brand new passphrase')).statusCode).toBe(200);
  });

  it('rejects a wrong current password, an unchanged or weak new one', async () => {
    const cookie = await registerUser(ctx.app);
    const wrong = await change(cookie, { currentPassword: 'not my password', newPassword: 'a brand new passphrase' });
    expect(wrong.json().error.fields).toEqual({ currentPassword: 'PASSWORD_INCORRECT' });
    const same = await change(cookie, {
      currentPassword: VALID_REGISTRATION.password,
      newPassword: VALID_REGISTRATION.password,
    });
    expect(same.json().error.fields).toEqual({ newPassword: 'PASSWORD_UNCHANGED' });
    const weak = await change(cookie, { currentPassword: VALID_REGISTRATION.password, newPassword: 'short' });
    expect(weak.json().error.fields).toEqual({ newPassword: 'PASSWORD_TOO_SHORT' });
    expect((await ctx.app.inject({ method: 'POST', url: '/api/me/password', payload: {} })).statusCode).toBe(401);
  });

  it('limits password attempts per user', async () => {
    const cookie = await registerUser(ctx.app);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await change(cookie, { currentPassword: `wrong ${attempt}`, newPassword: 'a brand new passphrase' });
    }
    const limited = await change(cookie, {
      currentPassword: VALID_REGISTRATION.password,
      newPassword: 'a brand new passphrase',
    });
    expect(limited.statusCode).toBe(429);
  });
});

describe('DELETE /api/me', () => {
  const remove = (cookie: string, password: string) =>
    ctx.app.inject({ method: 'DELETE', url: '/api/me', headers: { cookie }, payload: { password } });

  it('deletes the account with everything it owns, after confirming the password', async () => {
    const cookie = await registerUser(ctx.app);
    const friend = await registerUser(ctx.app, { email: 'grace@example.com', username: 'grace' });
    await ctx.app.inject({
      method: 'POST',
      url: '/api/me/friends/requests',
      headers: { cookie },
      payload: { username: 'grace' },
    });

    expect((await remove(cookie, 'not my password')).json().error.fields).toEqual({ password: 'PASSWORD_INCORRECT' });
    expect(await ctx.prisma.user.count()).toBe(2);

    const response = await remove(cookie, VALID_REGISTRATION.password);
    expect(response.statusCode).toBe(204);
    expect(response.cookies.find((c) => c.name === 'frc_session')?.value).toBe('');
    expect((await me(cookie)).statusCode).toBe(401);
    expect(await ctx.prisma.user.count()).toBe(1);
    expect(await ctx.prisma.friendship.count()).toBe(0);
    expect(await ctx.prisma.notification.count()).toBe(0);
    expect(await ctx.prisma.session.count({ where: { user: { username: 'ada' } } })).toBe(0);
    expect((await me(friend)).statusCode).toBe(200);
    expect((await login(VALID_REGISTRATION.password)).statusCode).toBe(401);
  });
});
