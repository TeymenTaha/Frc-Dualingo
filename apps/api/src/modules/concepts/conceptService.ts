import {
  conceptExampleSchema,
  diagramSchema,
  localizedTextSchema,
  type ConceptDto,
  type ConceptLessonDto,
  type ConceptListDto,
  type ConceptStatus,
  type ConceptSummaryDto,
} from '@frc/shared';
import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { unlockAchievements } from '../gamification/gamificationService.ts';
import { getLessonStatus } from '../learning/learnService.ts';
import { toTrackDto } from '../tracks/trackService.ts';

// JSON columns are validated on the way out so malformed content fails loudly.
const localized = (value: unknown) => localizedTextSchema.parse(value);
const examplesSchema = z.array(conceptExampleSchema);

/** Active lessons that reference a concept, with what is needed to order them in the curriculum. */
const lessonLinks = {
  where: { lesson: { archivedAt: null, stage: { archivedAt: null, path: { archivedAt: null } } } },
  select: {
    sortOrder: true,
    lesson: {
      select: {
        id: true,
        slug: true,
        title: true,
        sortOrder: true,
        stage: {
          select: {
            sortOrder: true,
            path: { select: { slug: true, sortOrder: true, track: { select: { slug: true, sortOrder: true } } } },
          },
        },
      },
    },
  },
} satisfies Prisma.Concept$lessonsArgs;

type LessonLink = Prisma.LessonConceptGetPayload<typeof lessonLinks>;

/** The first lesson in curriculum order (track, path, stage, lesson) that references the concept. */
function firstLesson(links: LessonLink[]): LessonLink['lesson'] | null {
  const sorted = [...links].sort((a, b) => compareOrder(curriculumOrder(a), curriculumOrder(b)));
  return sorted[0]?.lesson ?? null;
}

/** Track, path, stage and lesson order, then the concept's first appearance within the lesson. */
function curriculumOrder({ lesson, sortOrder }: LessonLink): number[] {
  return [lesson.stage.path.track.sortOrder, lesson.stage.path.sortOrder, lesson.stage.sortOrder, lesson.sortOrder, sortOrder];
}

function compareOrder(a: number[], b: number[]): number {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const diff = (a[index] ?? 0) - (b[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function toLessonRef(lesson: LessonLink['lesson']): Omit<ConceptLessonDto, 'status'> {
  return {
    slug: lesson.slug,
    title: localized(lesson.title),
    trackSlug: lesson.stage.path.track.slug,
    pathSlug: lesson.stage.path.slug,
  };
}

/** Learned if marked by the user; seen if the user completed a lesson that references it. */
async function userState(db: Db, userId: string, conceptIds: string[]) {
  const [learned, seen] = await Promise.all([
    db.userConcept.findMany({ where: { userId, conceptId: { in: conceptIds } }, select: { conceptId: true, learnedAt: true } }),
    db.lessonConcept.findMany({
      where: { conceptId: { in: conceptIds }, lesson: { completions: { some: { userId } } } },
      select: { conceptId: true },
      distinct: ['conceptId'],
    }),
  ]);
  const learnedAt = new Map(learned.map((row) => [row.conceptId, row.learnedAt]));
  const seenIds = new Set(seen.map((row) => row.conceptId));
  return (conceptId: string): { status: ConceptStatus; learnedAt: string | null } => {
    const at = learnedAt.get(conceptId);
    if (at) return { status: 'learned', learnedAt: at.toISOString() };
    return { status: seenIds.has(conceptId) ? 'seen' : 'new', learnedAt: null };
  };
}

async function findConcept(db: Db, slug: string) {
  const concept = await db.concept.findUnique({ where: { slug }, select: { id: true, archivedAt: true } });
  if (!concept || concept.archivedAt) throw new AppError('NOT_FOUND', 'Concept not found');
  return concept;
}

/** A knowledge card. Concepts are shared reference content: any signed-in user may read them. */
export async function getConcept(db: Db, userId: string, slug: string): Promise<ConceptDto> {
  const concept = await db.concept.findUnique({
    where: { slug },
    include: {
      track: true,
      lessons: lessonLinks,
      relations: {
        where: { related: { archivedAt: null } },
        orderBy: { sortOrder: 'asc' },
        select: { related: { select: { slug: true, title: true } } },
      },
    },
  });
  if (!concept || concept.archivedAt) throw new AppError('NOT_FOUND', 'Concept not found');

  const state = (await userState(db, userId, [concept.id]))(concept.id);
  const lesson = firstLesson(concept.lessons);
  let introducedIn: ConceptLessonDto | null = null;
  if (lesson) {
    const selected = await db.userTrack.count({ where: { userId, track: { slug: lesson.stage.path.track.slug } } });
    const status = selected > 0 ? await getLessonStatus(db, userId, lesson.id) : null;
    introducedIn = { ...toLessonRef(lesson), status: status ?? 'unavailable' };
  }

  return {
    slug: concept.slug,
    trackSlug: concept.track.slug,
    track: toTrackDto(concept.track),
    title: localized(concept.title),
    summary: localized(concept.summary),
    detail: localized(concept.detail),
    usage: localized(concept.usage),
    examples: examplesSchema.parse(concept.examples),
    diagram: concept.diagram === null ? null : diagramSchema.parse(concept.diagram),
    related: concept.relations.map(({ related }) => ({ slug: related.slug, title: localized(related.title) })),
    introducedIn,
    ...state,
  };
}

/**
 * Concepts the user has learned or met in a completed lesson: learned ones first (most recent
 * first), then seen ones in curriculum order. Filtering and search happen on the client: the list
 * is bounded by the user's own progress.
 */
export async function listMyConcepts(db: Db, userId: string): Promise<ConceptListDto> {
  const concepts = await db.concept.findMany({
    where: {
      archivedAt: null,
      OR: [{ learners: { some: { userId } } }, { lessons: { some: { lesson: { completions: { some: { userId } } } } } }],
    },
    include: { track: { select: { slug: true } }, lessons: lessonLinks },
  });
  const stateOf = await userState(
    db,
    userId,
    concepts.map((concept) => concept.id),
  );

  const summaries = concepts.map((concept): ConceptSummaryDto & { order: number[] } => {
    const first = [...concept.lessons].sort((a, b) => compareOrder(curriculumOrder(a), curriculumOrder(b)))[0];
    const lesson = first?.lesson ?? null;
    return {
      slug: concept.slug,
      trackSlug: concept.track.slug,
      title: localized(concept.title),
      summary: localized(concept.summary),
      introducedIn: lesson ? toLessonRef(lesson) : null,
      ...stateOf(concept.id),
      order: first ? curriculumOrder(first) : [Number.MAX_SAFE_INTEGER],
    };
  });
  summaries.sort((a, b) => {
    if (a.learnedAt !== null || b.learnedAt !== null) {
      if (a.learnedAt === null) return 1;
      if (b.learnedAt === null) return -1;
      return b.learnedAt.localeCompare(a.learnedAt);
    }
    return compareOrder(a.order, b.order) || a.slug.localeCompare(b.slug);
  });
  return { concepts: summaries.map(({ order: _order, ...summary }) => summary) };
}

/** Marks or unmarks a concept as learned. Idempotent; learning is self-reported and earns no XP. */
export async function setConceptLearned(
  db: Db,
  userId: string,
  slug: string,
  learned: boolean,
): Promise<{ status: ConceptStatus; learnedAt: string | null }> {
  const concept = await findConcept(db, slug);
  if (learned) {
    await db.userConcept.upsert({
      where: { userId_conceptId: { userId, conceptId: concept.id } },
      create: { userId, conceptId: concept.id },
      update: {},
    });
    await unlockAchievements(db, userId, new Date());
  } else {
    await db.userConcept.deleteMany({ where: { userId, conceptId: concept.id } });
  }
  return (await userState(db, userId, [concept.id]))(concept.id);
}
