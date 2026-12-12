import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';
import { playLessonB1 } from '../../test/lessonB1.ts';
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

describe('statistics', () => {
  async function learner(username: string): Promise<string> {
    const { cookie } = await signUp(username);
    await send(cookie, 'PUT', '/api/me/onboarding', {
      trackSlugs: ['software'],
      activeTrackSlug: 'software',
      teamNumber: null,
      dailyGoalXp: 20,
    });
    return cookie;
  }

  it('summarises users and activity in UTC days', async () => {
    const admin = await signUpAdmin();
    await playLessonB1(ctx.app, await learner('ada'));
    await learner('grace');

    const overview = (await get(admin.cookie, '/api/admin/overview')).json();
    expect(overview.users).toEqual({ total: 3, onboarded: 2, admins: 1, suspended: 0, newLast7Days: 3 });
    expect(overview.activeUsers).toEqual({ today: 1, last7Days: 1, last30Days: 1 });
    expect(overview.last7Days.lessonsCompleted).toBe(1);
    expect(overview.daily).toHaveLength(14);
    expect(overview.daily.at(-1)).toMatchObject({
      day: new Date().toISOString().slice(0, 10),
      activeUsers: 1,
      signups: 3,
      lessonsCompleted: 1,
    });
    expect(overview.daily.at(-1).xp).toBe(overview.last7Days.xp);
  });

  it('reports starters, completers and first-try accuracy per lesson and exercise', async () => {
    const admin = await signUpAdmin();
    await playLessonB1(ctx.app, await learner('ada'));
    await playLessonB1(ctx.app, await learner('grace'), { stopAfterMistake: true });

    const content = (await get(admin.cookie, '/api/admin/content')).json();
    const basics = content.tracks[0].paths[0];
    expect(basics.stages[0].lessons[0]).toMatchObject({
      slug: 'b-1',
      hasBody: true,
      exercises: 3,
      starters: 2,
      completers: 1,
      averageBestScore: 100,
    });
    expect(basics.stages[0].lessons[1]).toMatchObject({
      slug: 'b-2',
      hasBody: false,
      starters: 0,
      averageBestScore: null,
    });

    const lesson = (await get(admin.cookie, '/api/admin/content/lessons/b-1')).json();
    expect(lesson.stats).toEqual({ starters: 2, completers: 1, averageBestScore: 100 });
    expect(lesson.blocks.map((block: { kind: string }) => block.kind)).toEqual([
      'text',
      'exercise',
      'exercise',
      'exercise',
    ]);
    expect(lesson.blocks[1].exercise).toMatchObject({ key: 'pick', attempts: 2, answers: 2, firstTryCorrectRate: 0.5 });
    expect(lesson.blocks[2].exercise).toMatchObject({ key: 'judge', attempts: 1, firstTryCorrectRate: 1 });
    expect(lesson.concepts).toEqual([{ slug: 'variable', title: { en: 'variable', tr: 'variable (tr)' } }]);

    expect((await get(admin.cookie, '/api/admin/content/lessons/nope')).statusCode).toBe(404);
    expect((await get(admin.cookie, '/api/admin/content/lessons/Bad_Slug')).json().error.fields).toEqual({
      slug: 'ID_INVALID',
    });
  });
});

describe('teams and regions', () => {
  async function teamMember(username: string, teamNumber: number): Promise<void> {
    const { cookie } = await signUp(username);
    await send(cookie, 'PUT', '/api/me/onboarding', {
      trackSlugs: ['software'],
      activeTrackSlug: 'software',
      teamNumber,
      dailyGoalXp: 20,
    });
  }

  it('creates a region tree and rejects duplicate codes and cycles', async () => {
    const admin = await signUpAdmin();
    const turkey = await send(admin.cookie, 'POST', '/api/admin/regions', {
      code: 'tr',
      name: 'Türkiye',
      parentId: null,
    });
    expect(turkey.statusCode).toBe(201);
    expect(turkey.json()).toMatchObject({ code: 'TR', parent: null, teams: 0 });

    const istanbul = (
      await send(admin.cookie, 'POST', '/api/admin/regions', {
        code: 'TR-34',
        name: 'İstanbul',
        parentId: turkey.json().id,
      })
    ).json();
    expect(istanbul.parent).toMatchObject({ code: 'TR' });

    const duplicate = await send(admin.cookie, 'POST', '/api/admin/regions', {
      code: 'TR',
      name: 'Again',
      parentId: null,
    });
    expect(duplicate.json().error.code).toBe('REGION_CODE_TAKEN');
    const badCode = await send(admin.cookie, 'POST', '/api/admin/regions', {
      code: 'tr 34',
      name: 'x',
      parentId: null,
    });
    expect(badCode.json().error.fields).toEqual({ code: 'REGION_CODE_INVALID' });

    const cycle = await send(admin.cookie, 'PUT', `/api/admin/regions/${turkey.json().id}`, {
      code: 'TR',
      name: 'Türkiye',
      parentId: istanbul.id,
    });
    expect(cycle.json().error.fields).toEqual({ parentId: 'REGION_PARENT_INVALID' });

    const list = (await get(admin.cookie, '/api/admin/regions')).json();
    expect(list.regions.map((region: { code: string; children: number }) => [region.code, region.children])).toEqual([
      ['TR', 1],
      ['TR-34', 0],
    ]);
  });

  it('names teams, assigns regions and only deletes unused regions', async () => {
    const admin = await signUpAdmin();
    await teamMember('ada', 6232);
    await teamMember('grace', 6232);
    await teamMember('linus', 254);
    const region = (
      await send(admin.cookie, 'POST', '/api/admin/regions', { code: 'TR-34', name: 'İstanbul', parentId: null })
    ).json();

    const teams = (await get(admin.cookie, '/api/admin/teams')).json();
    expect(teams.teams.map((team: { frcNumber: number; members: number }) => [team.frcNumber, team.members])).toEqual([
      [254, 1],
      [6232, 2],
    ]);
    const team = (await get(admin.cookie, '/api/admin/teams?q=6232')).json().teams[0];

    const updated = await send(admin.cookie, 'PUT', `/api/admin/teams/${team.id}`, {
      name: '  Robo Turtles ',
      regionId: region.id,
    });
    expect(updated.json()).toMatchObject({ name: 'Robo Turtles', region: { code: 'TR-34' }, members: 2 });
    expect((await get(admin.cookie, '/api/admin/teams?q=turtle')).json().total).toBe(1);

    const unknownRegion = await send(admin.cookie, 'PUT', `/api/admin/teams/${team.id}`, {
      name: '',
      regionId: '01900000-0000-7000-8000-000000000000',
    });
    expect(unknownRegion.json().error.fields).toEqual({ regionId: 'ID_INVALID' });

    const inUse = await send(admin.cookie, 'DELETE', `/api/admin/regions/${region.id}`);
    expect(inUse.json().error.code).toBe('REGION_IN_USE');
    await send(admin.cookie, 'PUT', `/api/admin/teams/${team.id}`, { name: '', regionId: null });
    expect((await send(admin.cookie, 'DELETE', `/api/admin/regions/${region.id}`)).statusCode).toBe(204);

    const audit = (await get(admin.cookie, '/api/admin/audit')).json();
    expect(audit.entries.slice(0, 4).map((entry: { action: string }) => entry.action)).toEqual([
      'region_deleted',
      'team_updated',
      'team_updated',
      'region_created',
    ]);
    expect(audit.entries[1]).toMatchObject({ targetLabel: '6232', data: { name: null, region: null } });
  });
});
