import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';
import { setUserRole } from './adminUserService.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

async function signUp(username: string): Promise<{ cookie: string; id: string }> {
  const cookie = await registerUser(ctx.app, { username, email: `${username}@example.com` });
  const user = await ctx.prisma.user.findUniqueOrThrow({ where: { username }, select: { id: true } });
  return { cookie, id: user.id };
}

async function signUpAdmin(username = 'root'): Promise<{ cookie: string; id: string }> {
  const admin = await signUp(username);
  await setUserRole(ctx.prisma, null, admin.id, 'admin');
  return admin;
}

const get = (cookie: string, url: string) => ctx.app.inject({ method: 'GET', url, headers: { cookie } });
const send = (cookie: string, method: 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) =>
  ctx.app.inject({ method, url, headers: { cookie }, ...(payload ? { payload } : {}) });

describe('admin access', () => {
  it('requires a signed-in admin', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/api/admin/users' })).statusCode).toBe(401);
    const user = await signUp('ada');
    expect((await get(user.cookie, '/api/admin/users')).statusCode).toBe(403);
    expect((await get(user.cookie, '/api/me')).json().role).toBe('user');

    const admin = await signUpAdmin();
    expect((await get(admin.cookie, '/api/admin/users')).statusCode).toBe(200);
    expect((await get(admin.cookie, '/api/me')).json().role).toBe('admin');
  });

  it('takes effect immediately when the role is removed', async () => {
    const admin = await signUpAdmin();
    await setUserRole(ctx.prisma, null, admin.id, 'user');
    expect((await get(admin.cookie, '/api/admin/users')).statusCode).toBe(403);
  });
});

describe('GET /api/admin/users', () => {
  it('lists users newest first and searches by username or e-mail prefix', async () => {
    const admin = await signUpAdmin();
    await signUp('ada');
    await signUp('a_b');
    await signUp('grace');

    const all = (await get(admin.cookie, '/api/admin/users')).json();
    expect(all.total).toBe(4);
    expect(all.users.map((user: { username: string }) => user.username)).toEqual(['grace', 'a_b', 'ada', 'root']);

    const byUsername = (await get(admin.cookie, '/api/admin/users?q=a_')).json();
    expect(byUsername.users.map((user: { username: string }) => user.username)).toEqual(['a_b']);
    const byEmail = (await get(admin.cookie, '/api/admin/users?q=grace@')).json();
    expect(byEmail.users.map((user: { username: string }) => user.username)).toEqual(['grace']);

    const invalid = await get(admin.cookie, '/api/admin/users?page=0');
    expect(invalid.json().error.fields).toEqual({ page: 'PAGE_INVALID' });
  });
});

describe('roles and suspension', () => {
  it('changes roles with an audit entry, but never the admin’s own', async () => {
    const admin = await signUpAdmin();
    const ada = await signUp('ada');

    const promoted = await send(admin.cookie, 'PUT', `/api/admin/users/${ada.id}/role`, { role: 'admin' });
    expect(promoted.json()).toMatchObject({
      role: 'admin',
      audit: [{ action: 'role_changed', actorUsername: 'root' }],
    });
    expect(promoted.json().audit[0].data).toEqual({ from: 'user', to: 'admin' });

    const self = await send(admin.cookie, 'PUT', `/api/admin/users/${admin.id}/role`, { role: 'user' });
    expect(self.json().error.code).toBe('CANNOT_MODIFY_SELF');
    const invalid = await send(admin.cookie, 'PUT', `/api/admin/users/${ada.id}/role`, { role: 'owner' });
    expect(invalid.json().error.fields).toEqual({ role: 'ROLE_INVALID' });
    const missing = await get(admin.cookie, '/api/admin/users/not-a-uuid');
    expect(missing.json().error.fields).toEqual({ id: 'ID_INVALID' });
  });

  it('suspends a user: sessions end, sign-in and listings stop until unsuspended', async () => {
    const admin = await signUpAdmin();
    const ada = await signUp('ada');
    const grace = await signUp('grace');

    const suspended = await send(admin.cookie, 'POST', `/api/admin/users/${ada.id}/suspension`);
    expect(suspended.json()).toMatchObject({ activeSessions: 0, audit: [{ action: 'user_suspended' }] });
    expect(suspended.json().suspendedAt).not.toBeNull();
    expect((await get(ada.cookie, '/api/me')).statusCode).toBe(401);

    const login = () =>
      ctx.app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: { email: 'ada@example.com', password: 'correct horse battery' },
      });
    expect((await login()).json().error.code).toBe('ACCOUNT_SUSPENDED');
    const search = await get(grace.cookie, '/api/users?q=ad');
    expect(search.json().users).toEqual([]);

    await send(admin.cookie, 'DELETE', `/api/admin/users/${ada.id}/suspension`);
    expect((await login()).statusCode).toBe(200);
  });

  it('does not suspend admins or the admin themself', async () => {
    const admin = await signUpAdmin();
    const other = await signUpAdmin('boss');
    expect((await send(admin.cookie, 'POST', `/api/admin/users/${other.id}/suspension`)).json().error.code).toBe(
      'CANNOT_SUSPEND_ADMIN',
    );
    expect((await send(admin.cookie, 'POST', `/api/admin/users/${admin.id}/suspension`)).json().error.code).toBe(
      'CANNOT_MODIFY_SELF',
    );
  });

  it('revokes all sessions of a user and records it', async () => {
    const admin = await signUpAdmin();
    const ada = await signUp('ada');
    const revoked = await send(admin.cookie, 'POST', `/api/admin/users/${ada.id}/sessions/revoke`);
    expect(revoked.json()).toMatchObject({
      activeSessions: 0,
      audit: [{ action: 'sessions_revoked', data: { sessions: 1 } }],
    });
    expect((await get(ada.cookie, '/api/me')).statusCode).toBe(401);

    const audit = (await get(admin.cookie, '/api/admin/audit')).json();
    expect(audit.entries.map((entry: { action: string }) => entry.action)).toEqual([
      'sessions_revoked',
      'role_changed',
    ]);
    expect(audit.entries[1]).toMatchObject({ actorUsername: null, targetLabel: 'root' });
  });
});
