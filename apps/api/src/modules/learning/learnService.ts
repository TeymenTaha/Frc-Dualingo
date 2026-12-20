import {
  localizedTextSchema,
  type ProgressStatus,
  type LearnTrackDto,
  type LessonNodeDto,
  type NextLessonDto,
  type PathDetailDto,
  type PathSummaryDto,
  type StageDto,
  type TrackProgressDto,
} from '@frc/shared';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { toTrackDto } from '../tracks/trackService.ts';
import { computePathProgress, isPathComplete, type PathProgress, type PathStructure } from './progress.ts';

const localized = (value: unknown) => localizedTextSchema.parse(value);

/** Every active (non-archived) path with its ordered stages and lessons. */
async function loadActivePaths(db: Db) {
  return db.path.findMany({
    where: { archivedAt: null },
    orderBy: [{ track: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
    include: {
      track: { select: { slug: true } },
      prerequisites: { select: { requiredPathId: true } },
      stages: {
        where: { archivedAt: null },
        orderBy: { sortOrder: 'asc' },
        include: {
          lessons: {
            where: { archivedAt: null },
            orderBy: { sortOrder: 'asc' },
            select: {
              id: true,
              slug: true,
              title: true,
              description: true,
              // Lessons with active exercises have a playable body (the importer writes both together).
              _count: { select: { exercises: { where: { archivedAt: null } } } },
            },
          },
        },
      },
    },
  });
}

type LoadedPath = Awaited<ReturnType<typeof loadActivePaths>>[number];

function toStructure(path: LoadedPath): PathStructure {
  return {
    id: path.id,
    prerequisitePathIds: path.prerequisites.map((entry) => entry.requiredPathId),
    stages: path.stages.map((stage) => ({ lessonIds: stage.lessons.map((lesson) => lesson.id) })),
  };
}

/**
 * Loads content and the user's completions, and computes progress for every path.
 * Admins see everything unlocked so they can review any lesson; the role is read here, never from the client.
 */
export async function loadLearningState(db: Db, userId: string) {
  const [paths, completions, user] = await Promise.all([
    loadActivePaths(db),
    db.lessonCompletion.findMany({ where: { userId }, select: { lessonId: true } }),
    db.user.findUnique({ where: { id: userId }, select: { role: true } }),
  ]);
  const unlockAll = user?.role === 'ADMIN';
  const completedLessonIds = new Set(completions.map((completion) => completion.lessonId));
  const structures = new Map(paths.map((path) => [path.id, toStructure(path)]));
  const completedPathIds = new Set(
    [...structures.values()].filter((structure) => isPathComplete(structure, completedLessonIds)).map((s) => s.id),
  );
  const progress = new Map<string, PathProgress>();
  for (const [id, structure] of structures) {
    progress.set(id, computePathProgress(structure, completedLessonIds, completedPathIds, unlockAll));
  }
  return { paths, progress, completedPathIds, pathsById: new Map(paths.map((path) => [path.id, path])) };
}

type LearningState = Awaited<ReturnType<typeof loadLearningState>>;

function progressOf(state: LearningState, pathId: string): PathProgress {
  const progress = state.progress.get(pathId);
  if (!progress) throw new Error(`Missing progress for path ${pathId}`);
  return progress;
}

function toPathSummary(state: LearningState, path: LoadedPath): PathSummaryDto {
  const progress = progressOf(state, path.id);
  return {
    slug: path.slug,
    trackSlug: path.track.slug,
    title: localized(path.title),
    description: localized(path.description),
    status: progress.status,
    completedLessons: progress.completedLessons,
    totalLessons: progress.totalLessons,
    prerequisites: path.prerequisites.flatMap(({ requiredPathId }) => {
      const required = state.pathsById.get(requiredPathId);
      if (!required) return [];
      return [
        {
          slug: required.slug,
          trackSlug: required.track.slug,
          title: localized(required.title),
          completed: state.completedPathIds.has(required.id),
        },
      ];
    }),
  };
}

/** Learning is limited to the tracks the user has selected. */
export async function assertTrackSelected(db: Db, userId: string, trackSlug: string): Promise<void> {
  const selected = await db.userTrack.findFirst({ where: { userId, track: { slug: trackSlug } }, select: { trackId: true } });
  if (!selected) throw new AppError('FORBIDDEN', 'Track is not selected');
}

export async function getLearnTrack(db: Db, userId: string, trackSlug: string): Promise<LearnTrackDto> {
  const track = await db.track.findUnique({ where: { slug: trackSlug } });
  if (!track) throw new AppError('NOT_FOUND', 'Track not found');
  await assertTrackSelected(db, userId, trackSlug);

  const state = await loadLearningState(db, userId);
  const paths = state.paths.filter((path) => path.trackId === track.id).map((path) => toPathSummary(state, path));
  const current = paths.find((path) => path.status === 'available') ?? paths[0];
  return { track: toTrackDto(track), paths, currentPathSlug: current?.slug ?? null };
}

export async function getPathDetail(db: Db, userId: string, pathSlug: string): Promise<PathDetailDto> {
  const state = await loadLearningState(db, userId);
  const path = state.paths.find((entry) => entry.slug === pathSlug);
  if (!path) throw new AppError('NOT_FOUND', 'Path not found');
  await assertTrackSelected(db, userId, path.track.slug);

  const progress = progressOf(state, path.id);
  const stages = path.stages.map(
    (stage, index): StageDto => ({
      slug: stage.slug,
      title: localized(stage.title),
      description: stage.description === null ? null : localized(stage.description),
      status: progress.stageStatuses[index] ?? 'locked',
      lessons: stage.lessons.map(
        (lesson): LessonNodeDto => ({
          slug: lesson.slug,
          title: localized(lesson.title),
          description: localized(lesson.description),
          status: progress.lessonStatuses.get(lesson.id) ?? 'locked',
          ready: lesson._count.exercises > 0,
        }),
      ),
    }),
  );
  return { ...toPathSummary(state, path), stages };
}

/** Server-side unlock status of one lesson for a user (null if it is not part of active content). */
export async function getLessonStatus(db: Db, userId: string, lessonId: string): Promise<ProgressStatus | null> {
  const state = await loadLearningState(db, userId);
  for (const progress of state.progress.values()) {
    const status = progress.lessonStatuses.get(lessonId);
    if (status) return status;
  }
  return null;
}

/** The first unlocked, playable lesson of a track in curriculum order (null if none). */
function findNextLesson(state: LearningState, trackSlug: string): NextLessonDto | null {
  for (const path of state.paths.filter((entry) => entry.track.slug === trackSlug)) {
    const progress = progressOf(state, path.id);
    for (const [stageIndex, stage] of path.stages.entries()) {
      const lessonIndex = stage.lessons.findIndex(
        (lesson) => progress.lessonStatuses.get(lesson.id) === 'available' && lesson._count.exercises > 0,
      );
      const lesson = stage.lessons[lessonIndex];
      if (!lesson) continue;
      return {
        slug: lesson.slug,
        title: localized(lesson.title),
        description: localized(lesson.description),
        trackSlug,
        pathSlug: path.slug,
        pathTitle: localized(path.title),
        stageNumber: stageIndex + 1,
        stageLessons: stage.lessons.map((entry) => progress.lessonStatuses.get(entry.id) ?? 'locked'),
        lessonIndex,
        pathCompletedLessons: progress.completedLessons,
        pathTotalLessons: progress.totalLessons,
      };
    }
  }
  return null;
}

/** The dashboard's view of learning: the next lesson in the active track and progress per selected track. */
export async function getLearningOverview(
  db: Db,
  userId: string,
  activeTrackSlug: string | null,
): Promise<{ next: NextLessonDto | null; tracks: TrackProgressDto[] }> {
  const [state, selected] = await Promise.all([
    loadLearningState(db, userId),
    db.userTrack.findMany({ where: { userId }, include: { track: true }, orderBy: { track: { sortOrder: 'asc' } } }),
  ]);
  const tracks = selected.map(({ track }): TrackProgressDto => {
    const totals = { completedLessons: 0, totalLessons: 0 };
    for (const path of state.paths.filter((entry) => entry.trackId === track.id)) {
      const progress = progressOf(state, path.id);
      totals.completedLessons += progress.completedLessons;
      totals.totalLessons += progress.totalLessons;
    }
    return { slug: track.slug, name: localized(track.name), ...totals };
  });
  return { next: activeTrackSlug ? findNextLesson(state, activeTrackSlug) : null, tracks };
}
