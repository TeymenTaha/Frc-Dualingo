import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { contentFixture } from '../../test/fixtures/content.ts';
import { createTestContext, registerUser } from '../../test/testApp.ts';
import { importContent } from './importContent.ts';
import { resolveContent } from './resolveContent.ts';

const ctx = createTestContext();

afterEach(async () => {
  await ctx.reset();
  // Leave the shared fixture content exactly as globalSetup imported it.
  await importContent(ctx.prisma, resolveContent(contentFixture()));
});
afterAll(() => ctx.close());

describe('importContent', () => {
  it('stores ordered paths, stages, lessons and prerequisites', async () => {
    const advanced = await ctx.prisma.path.findUniqueOrThrow({
      where: { slug: 'advanced' },
      include: { prerequisites: { include: { requiredPath: true } }, stages: { include: { lessons: true } } },
    });
    expect(advanced.sortOrder).toBe(2);
    expect(advanced.prerequisites.map((p) => p.requiredPath.slug).sort()).toEqual(['basics', 'wiring']);
    expect(advanced.stages[0]?.lessons.map((lesson) => [lesson.slug, lesson.sortOrder])).toEqual([
      ['a-1', 1],
      ['a-2', 2],
    ]);
    const stage = await ctx.prisma.stage.findUniqueOrThrow({ where: { slug: 'basics-1' } });
    expect(stage.description).toBeNull();
  });

  it('stores lesson bodies and exercises, and archives removed exercises', async () => {
    const lesson = await ctx.prisma.lesson.findUniqueOrThrow({
      where: { slug: 'b-1' },
      include: { exercises: { orderBy: { sortOrder: 'asc' } } },
    });
    expect(lesson.body).toEqual([
      {
        kind: 'text',
        body: { en: 'Intro to [[concept:variable|variables]]', tr: 'Intro to [[concept:variable|variables]] (tr)' },
        code: 'int x = 1;',
      },
      { kind: 'exercise', key: 'pick' },
      { kind: 'exercise', key: 'judge' },
      { kind: 'exercise', key: 'order' },
    ]);
    expect(lesson.exercises.map((exercise) => [exercise.key, exercise.type])).toEqual([
      ['pick', 'multiple-choice'],
      ['judge', 'true-false'],
      ['order', 'code-ordering'],
    ]);
    expect((await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug: 'b-2' } })).body).toBeNull();

    const bundle = contentFixture();
    const body = bundle.tracks[0]?.lessons[0];
    if (body) body.blocks = body.blocks.filter((block) => block.kind !== 'exercise' || block.exercise.key !== 'judge');
    const summary = await importContent(ctx.prisma, resolveContent(bundle));
    expect(summary.archived.exercises).toBe(1);
    const judge = await ctx.prisma.exercise.findFirstOrThrow({ where: { key: 'judge' } });
    expect(judge.archivedAt).not.toBeNull();
  });

  it('is idempotent', async () => {
    const before = await ctx.prisma.lesson.findMany({ orderBy: { slug: 'asc' } });
    const summary = await importContent(ctx.prisma, resolveContent(contentFixture()));
    const after = await ctx.prisma.lesson.findMany({ orderBy: { slug: 'asc' } });
    expect(after.map((lesson) => lesson.id)).toEqual(before.map((lesson) => lesson.id));
    expect(summary.archived).toEqual({ paths: 0, stages: 0, lessons: 0, exercises: 0, concepts: 0 });
    expect(summary).toMatchObject({ lessonBodies: 1, exercises: 3 });
  });

  it('archives removed lessons without losing progress and restores them when re-added', async () => {
    await registerUser(ctx.app);
    const user = await ctx.prisma.user.findFirstOrThrow();
    const lesson = await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug: 'b-2' } });
    await ctx.prisma.lessonCompletion.create({ data: { userId: user.id, lessonId: lesson.id, bestScore: 100 } });

    const bundle = contentFixture();
    const stage = bundle.tracks[0]?.paths[0]?.stages[0];
    if (stage) stage.lessons = stage.lessons.filter((entry) => entry.slug !== 'b-2');
    const summary = await importContent(ctx.prisma, resolveContent(bundle));
    expect(summary.archived.lessons).toBe(1);

    const archived = await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug: 'b-2' } });
    expect(archived.archivedAt).not.toBeNull();
    expect(await ctx.prisma.lessonCompletion.count()).toBe(1);

    await importContent(ctx.prisma, resolveContent(contentFixture()));
    const restored = await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug: 'b-2' } });
    expect(restored.archivedAt).toBeNull();
    expect(restored.id).toBe(lesson.id);
  });

  it('stores lesson images with versioned URLs', async () => {
    const bundle = contentFixture();
    const intro = bundle.tracks[0]?.lessons[0]?.blocks[0];
    if (intro?.kind !== 'text') throw new Error('fixture changed');
    intro.image = {
      file: 'battery.svg',
      alt: { en: 'A battery', tr: 'Bir akü' },
      caption: { en: '12 V', tr: '12 V' },
      credit: 'Drawn for FRC Learn',
    };
    bundle.media.set('battery.svg', 'abc123');
    await importContent(ctx.prisma, resolveContent(bundle));
    const lesson = await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug: 'b-1' } });
    expect((lesson.body as { image?: unknown }[])[0]?.image).toEqual({
      src: '/media/battery.svg?v=abc123',
      alt: { en: 'A battery', tr: 'Bir akü' },
      caption: { en: '12 V', tr: '12 V' },
    });
    await importContent(ctx.prisma, resolveContent(contentFixture()));
  });
});
