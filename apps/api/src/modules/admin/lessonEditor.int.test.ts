import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { lessonB1 } from '../../test/fixtures/content.ts';
import { createTestContext, registerUser } from '../../test/testApp.ts';
import { setUserRole } from './adminUserService.ts';

// A content folder with the fixture's lesson b-1 and one image.
const contentDir = mkdtempSync(join(tmpdir(), 'frc-editor-'));
mkdirSync(join(contentDir, 'tracks', 'software', 'lessons'), { recursive: true });
mkdirSync(join(contentDir, 'media'));
writeFileSync(join(contentDir, 'tracks', 'software', 'lessons', 'b-1.json'), JSON.stringify(lessonB1()));
writeFileSync(join(contentDir, 'media', 'chassis.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');

const ctx = createTestContext({ contentDir });

beforeEach(() => ctx.reset());
afterAll(async () => {
  await ctx.close();
  rmSync(contentDir, { recursive: true, force: true });
});

async function adminCookie(): Promise<string> {
  const cookie = await registerUser(ctx.app, { username: 'root', email: 'root@example.com' });
  const user = await ctx.prisma.user.findUniqueOrThrow({ where: { username: 'root' }, select: { id: true } });
  await setUserRole(ctx.prisma, null, user.id, 'admin');
  return cookie;
}

const exportDraft = (cookie: string, payload: object) =>
  ctx.app.inject({ method: 'POST', url: '/api/admin/content/editor/export', headers: { cookie }, payload });

describe('lesson editor', () => {
  it('is for admins only', async () => {
    const cookie = await registerUser(ctx.app, { username: 'ada', email: 'ada@example.com' });
    const response = await ctx.app.inject({ method: 'GET', url: '/api/admin/content/editor', headers: { cookie } });
    expect(response.statusCode).toBe(403);
    expect((await exportDraft(cookie, { track: 'software', lesson: lessonB1() })).statusCode).toBe(403);
  });

  it('lists tracks, concepts and media files', async () => {
    const cookie = await adminCookie();
    const context = (
      await ctx.app.inject({ method: 'GET', url: '/api/admin/content/editor', headers: { cookie } })
    ).json();
    expect(context.tracks.map((track: { slug: string }) => track.slug)).toEqual([
      'software',
      'mechanical',
      'electronics',
      'pr',
    ]);
    expect(context.concepts.map((concept: { slug: string }) => concept.slug)).toEqual(['integer', 'variable']);
    expect(context.media).toEqual([{ file: 'chassis.svg', url: expect.stringMatching(/^\/media\/chassis\.svg\?v=/) }]);
  });

  it('reads a lesson file from the content folder', async () => {
    const cookie = await adminCookie();
    const read = (slug: string) =>
      ctx.app.inject({ method: 'GET', url: `/api/admin/content/editor/lessons/${slug}`, headers: { cookie } });
    expect((await read('b-1')).json()).toEqual({ slug: 'b-1', track: 'software', file: lessonB1() });
    // b-2 is in the database but has no file here; unknown slugs are 404 too.
    expect((await read('b-2')).statusCode).toBe(404);
    expect((await read('nope')).statusCode).toBe(404);
  });

  it('returns the file text for a valid draft, keeping its key order', async () => {
    const cookie = await adminCookie();
    const draft = { ...lessonB1(), slug: 'b-9' };
    const result = (await exportDraft(cookie, { track: 'electronics', lesson: draft })).json();
    expect(result).toEqual({
      problems: [],
      path: 'content/tracks/electronics/lessons/b-9.json',
      text: `${JSON.stringify(draft, null, 2)}\n`,
    });
  });

  it('reports schema and reference problems instead of a file', async () => {
    const cookie = await adminCookie();
    const lesson = lessonB1();
    lesson.blocks[0] = {
      kind: 'text',
      body: { en: 'See [[concept:gearbox|gearboxes]]', tr: 'x' },
      image: { file: 'missing.svg', alt: { en: 'a', tr: 'a' }, credit: 'me' },
    };
    const references = (await exportDraft(cookie, { track: 'software', lesson })).json();
    expect(references.text).toBeNull();
    expect(references.problems).toEqual([
      'Lesson "b-1" references unknown concept "gearbox"',
      'Lesson "b-1" shows image "missing.svg" but media/ has no such file',
    ]);

    const schema = (await exportDraft(cookie, { track: 'software', lesson: { slug: 'Bad Slug', blocks: [] } })).json();
    expect(schema.path).toBeNull();
    expect(schema.problems.length).toBeGreaterThan(0);
    expect((await exportDraft(cookie, { track: 'rocketry', lesson })).statusCode).toBe(404);
  });
});
