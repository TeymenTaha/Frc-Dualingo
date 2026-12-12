import type {
  AdminContentDto,
  AdminExerciseStatsDto,
  AdminLessonBlockDto,
  AdminLessonDto,
  AdminLessonStatsDto,
  ContentSource,
  ExerciseType,
  LocalizedText,
} from '@frc/shared';
import { Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { storedLessonBodySchema } from '../content/storedLesson.ts';

const text = (value: Prisma.JsonValue) => value as unknown as LocalizedText;

interface LessonStatsRow {
  lessonId: string;
  starters: number;
  completers: number;
  averageBestScore: number | null;
}

/** Starters, completers and average best score per lesson (all lessons, or one). */
async function lessonStats(db: Db, lessonId?: string): Promise<Map<string, AdminLessonStatsDto>> {
  const onlyAttempts = lessonId ? Prisma.sql`WHERE "lessonId" = ${lessonId}::uuid` : Prisma.empty;
  const onlyCompletions = lessonId ? Prisma.sql`WHERE "lessonId" = ${lessonId}::uuid` : Prisma.empty;
  const rows = await db.$queryRaw<LessonStatsRow[]>(Prisma.sql`
    WITH starters AS (
      SELECT "lessonId", count(DISTINCT "userId")::int AS starters FROM lesson_attempts ${onlyAttempts} GROUP BY 1
    ), completers AS (
      SELECT "lessonId", count(*)::int AS completers, round(avg("bestScore"))::int AS "averageBestScore"
      FROM lesson_completions ${onlyCompletions} GROUP BY 1
    )
    SELECT COALESCE(s."lessonId", c."lessonId") AS "lessonId",
           COALESCE(s.starters, 0) AS starters,
           COALESCE(c.completers, 0) AS completers,
           c."averageBestScore"
    FROM starters s FULL JOIN completers c ON c."lessonId" = s."lessonId"`);
  return new Map(
    rows.map((row) => [
      row.lessonId,
      { starters: row.starters, completers: row.completers, averageBestScore: row.averageBestScore },
    ]),
  );
}

const EMPTY_STATS: AdminLessonStatsDto = { starters: 0, completers: 0, averageBestScore: null };

/** The whole content tree, archived items included (flagged), with per-lesson statistics. */
export async function getContentOverview(db: Db): Promise<AdminContentDto> {
  const order = { sortOrder: 'asc' } as const;
  const [tracks, stats, exerciseCounts] = await Promise.all([
    db.track.findMany({
      orderBy: order,
      include: {
        paths: {
          orderBy: order,
          include: { stages: { orderBy: order, include: { lessons: { orderBy: order } } } },
        },
      },
    }),
    lessonStats(db),
    db.exercise.groupBy({ by: ['lessonId'], where: { archivedAt: null }, _count: { _all: true } }),
  ]);
  const exercises = new Map(exerciseCounts.map((row) => [row.lessonId, row._count._all]));

  return {
    tracks: tracks.map((track) => ({
      slug: track.slug,
      name: text(track.name),
      paths: track.paths.map((path) => ({
        slug: path.slug,
        title: text(path.title),
        archived: path.archivedAt !== null,
        stages: path.stages.map((stage) => ({
          slug: stage.slug,
          title: text(stage.title),
          archived: stage.archivedAt !== null,
          lessons: stage.lessons.map((lesson) => ({
            slug: lesson.slug,
            title: text(lesson.title),
            archived: lesson.archivedAt !== null,
            hasBody: lesson.body !== null,
            exercises: exercises.get(lesson.id) ?? 0,
            ...(stats.get(lesson.id) ?? EMPTY_STATS),
          })),
        })),
      })),
    })),
  };
}

interface ExerciseStatsRow {
  exerciseId: string;
  attempts: number;
  answers: number;
  firstCorrect: number;
}

async function exerciseStats(db: Db, lessonId: string): Promise<Map<string, ExerciseStatsRow>> {
  // The first answer per attempt (DISTINCT ON … ORDER BY createdAt) decides "correct on the first try".
  const rows = await db.$queryRaw<ExerciseStatsRow[]>(Prisma.sql`
    WITH answers AS (
      SELECT a."attemptId", a."exerciseId", a.correct, a."createdAt"
      FROM exercise_answers a JOIN exercises e ON e.id = a."exerciseId"
      WHERE e."lessonId" = ${lessonId}::uuid
    ), firsts AS (
      SELECT DISTINCT ON ("attemptId", "exerciseId") "exerciseId", correct
      FROM answers ORDER BY "attemptId", "exerciseId", "createdAt"
    )
    SELECT f."exerciseId", count(*)::int AS attempts,
           count(*) FILTER (WHERE f.correct)::int AS "firstCorrect",
           (SELECT count(*)::int FROM answers a WHERE a."exerciseId" = f."exerciseId") AS answers
    FROM firsts f GROUP BY f."exerciseId"`);
  return new Map(rows.map((row) => [row.exerciseId, row]));
}

/** One lesson as authored (both locales) with exercise statistics, for content review. */
export async function getLessonReview(db: Db, slug: string): Promise<AdminLessonDto> {
  const lesson = await db.lesson.findUnique({
    where: { slug },
    include: {
      stage: { include: { path: { include: { track: true } } } },
      exercises: { where: { archivedAt: null } },
      concepts: { orderBy: { sortOrder: 'asc' }, include: { concept: { select: { slug: true, title: true } } } },
    },
  });
  if (!lesson) throw new AppError('NOT_FOUND', 'Lesson not found');

  const [stats, perExercise] = await Promise.all([lessonStats(db, lesson.id), exerciseStats(db, lesson.id)]);
  const exercises = new Map(lesson.exercises.map((exercise) => [exercise.key, exercise]));
  const body = lesson.body === null ? [] : storedLessonBodySchema.parse(lesson.body);

  const blocks = body.flatMap((block): AdminLessonBlockDto[] => {
    if (block.kind === 'text') return [{ kind: 'text', body: block.body, code: block.code ?? null }];
    const exercise = exercises.get(block.key);
    if (!exercise) return [];
    const data = exercise.data as { prompt: LocalizedText; explanation: LocalizedText };
    const row = perExercise.get(exercise.id);
    const dto: AdminExerciseStatsDto = {
      key: exercise.key,
      type: exercise.type as ExerciseType,
      prompt: data.prompt,
      explanation: data.explanation,
      attempts: row?.attempts ?? 0,
      answers: row?.answers ?? 0,
      firstTryCorrectRate: row && row.attempts > 0 ? row.firstCorrect / row.attempts : null,
    };
    return [{ kind: 'exercise', exercise: dto }];
  });

  return {
    slug: lesson.slug,
    title: text(lesson.title),
    description: text(lesson.description),
    trackName: text(lesson.stage.path.track.name),
    pathTitle: text(lesson.stage.path.title),
    stageTitle: text(lesson.stage.title),
    archived: lesson.archivedAt !== null,
    stats: stats.get(lesson.id) ?? EMPTY_STATS,
    blocks,
    concepts: lesson.concepts.map(({ concept }) => ({ slug: concept.slug, title: text(concept.title) })),
    sources: (lesson.sources ?? []) as unknown as ContentSource[],
  };
}
