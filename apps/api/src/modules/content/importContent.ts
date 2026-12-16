import { Prisma } from '../../generated/prisma/client.ts';
import type { PrismaClient } from '../../lib/db.ts';
import type { Exercise, LessonFile } from '@frc/shared';
import type { ResolvedContent } from './contentBundle.ts';
import { mediaUrl } from './media.ts';
import type { StoredLessonBlock } from './storedLesson.ts';

/** Text blocks as authored, with image files resolved to versioned URLs; exercises by key. */
function lessonBody(file: LessonFile, media: ReadonlyMap<string, string>): StoredLessonBlock[] {
  return file.blocks.map((block): StoredLessonBlock => {
    if (block.kind === 'exercise') return { kind: 'exercise', key: block.exercise.key };
    const { image, ...text } = block;
    if (!image) return text;
    const src = mediaUrl(image.file, media.get(image.file) ?? '');
    return { ...text, image: { src, alt: image.alt, ...(image.caption ? { caption: image.caption } : {}) } };
  });
}

function exercisesOf(file: LessonFile): Exercise[] {
  return file.blocks.flatMap((block) => (block.kind === 'exercise' ? [block.exercise] : []));
}

export interface ImportSummary {
  tracks: number;
  paths: number;
  stages: number;
  lessons: number;
  /** Lessons with a playable body. */
  lessonBodies: number;
  exercises: number;
  concepts: number;
  archived: { paths: number; stages: number; lessons: number; exercises: number; concepts: number };
}

/**
 * Synchronizes the database with resolved content in one transaction.
 * Items are matched by slug. Items missing from the content are archived (not deleted)
 * so existing user progress keeps pointing at valid rows; re-adding a slug restores it.
 */
export async function importContent(prisma: PrismaClient, content: ResolvedContent): Promise<ImportSummary> {
  return prisma.$transaction(
    async (tx) => {
      const trackIds = new Map<string, string>();
      for (const track of content.tracks) {
        const data = { name: track.name, description: track.description, sortOrder: track.sortOrder };
        const row = await tx.track.upsert({
          where: { slug: track.slug },
          create: { slug: track.slug, ...data },
          update: data,
          select: { id: true },
        });
        trackIds.set(track.slug, row.id);
      }

      const bodies = new Map(content.lessonFiles.map((file) => [file.slug, file]));
      let exerciseCount = 0;
      let archivedExercises = 0;
      const pathIds = new Map<string, string>();
      const stageSlugs: string[] = [];
      const lessonSlugs: string[] = [];
      const lessonIds = new Map<string, string>();
      for (const path of content.paths) {
        const trackId = trackIds.get(path.trackSlug);
        if (!trackId) throw new Error(`Track ${path.trackSlug} was not imported`);
        const pathData = {
          trackId,
          title: path.title,
          description: path.description,
          sortOrder: path.sortOrder,
          archivedAt: null,
        };
        const pathRow = await tx.path.upsert({
          where: { slug: path.slug },
          create: { slug: path.slug, ...pathData },
          update: pathData,
          select: { id: true },
        });
        pathIds.set(path.slug, pathRow.id);

        for (const [stageIndex, stage] of path.stages.entries()) {
          const stageData = {
            pathId: pathRow.id,
            title: stage.title,
            // SQL NULL in a JSON column must be written as Prisma.DbNull.
            description: stage.description ?? Prisma.DbNull,
            sortOrder: stageIndex + 1,
            archivedAt: null,
          };
          const stageRow = await tx.stage.upsert({
            where: { slug: stage.slug },
            create: { slug: stage.slug, ...stageData },
            update: stageData,
            select: { id: true },
          });
          stageSlugs.push(stage.slug);

          for (const [lessonIndex, lesson] of stage.lessons.entries()) {
            const file = bodies.get(lesson.slug);
            const lessonData = {
              stageId: stageRow.id,
              title: lesson.title,
              description: lesson.description,
              sortOrder: lessonIndex + 1,
              archivedAt: null,
              body: file ? lessonBody(file, content.media) : Prisma.DbNull,
              sources: file ? file.sources : Prisma.DbNull,
            };
            const lessonRow = await tx.lesson.upsert({
              where: { slug: lesson.slug },
              create: { slug: lesson.slug, ...lessonData },
              update: lessonData,
              select: { id: true },
            });
            lessonSlugs.push(lesson.slug);
            lessonIds.set(lesson.slug, lessonRow.id);

            const exercises = file ? exercisesOf(file) : [];
            for (const [exerciseIndex, exercise] of exercises.entries()) {
              const exerciseData = {
                type: exercise.type,
                data: exercise,
                sortOrder: exerciseIndex + 1,
                archivedAt: null,
              };
              await tx.exercise.upsert({
                where: { lessonId_key: { lessonId: lessonRow.id, key: exercise.key } },
                create: { lessonId: lessonRow.id, key: exercise.key, ...exerciseData },
                update: exerciseData,
              });
            }
            exerciseCount += exercises.length;
            archivedExercises += (
              await tx.exercise.updateMany({
                where: {
                  lessonId: lessonRow.id,
                  key: { notIn: exercises.map((exercise) => exercise.key) },
                  archivedAt: null,
                },
                data: { archivedAt: new Date() },
              })
            ).count;
          }
        }
      }

      // Prerequisites are fully replaced from content.
      await tx.pathPrerequisite.deleteMany({});
      await tx.pathPrerequisite.createMany({
        data: content.paths.flatMap((path) =>
          path.prerequisiteSlugs.map((required) => ({
            pathId: pathIds.get(path.slug) ?? '',
            requiredPathId: pathIds.get(required) ?? '',
          })),
        ),
      });

      // Concepts after lessons: lesson links need both ids.
      const conceptIds = new Map<string, string>();
      for (const concept of content.concepts) {
        const trackId = trackIds.get(concept.track);
        if (!trackId) throw new Error(`Track ${concept.track} was not imported`);
        const conceptData = {
          trackId,
          title: concept.title,
          summary: concept.summary,
          detail: concept.detail,
          usage: concept.usage,
          examples: concept.examples,
          diagram: concept.diagram ?? Prisma.DbNull,
          sources: concept.sources,
          archivedAt: null,
        };
        const row = await tx.concept.upsert({
          where: { slug: concept.slug },
          create: { slug: concept.slug, ...conceptData },
          update: conceptData,
          select: { id: true },
        });
        conceptIds.set(concept.slug, row.id);
      }
      const conceptId = (slug: string) => {
        const id = conceptIds.get(slug);
        if (!id) throw new Error(`Concept ${slug} was not imported`);
        return id;
      };
      // Relations and lesson links are derived data: fully replaced from content.
      await tx.conceptRelation.deleteMany({});
      await tx.conceptRelation.createMany({
        data: content.concepts.flatMap((concept) =>
          concept.related.map((related, index) => ({
            conceptId: conceptId(concept.slug),
            relatedId: conceptId(related),
            sortOrder: index + 1,
          })),
        ),
      });
      await tx.lessonConcept.deleteMany({});
      await tx.lessonConcept.createMany({
        data: [...content.lessonConcepts].flatMap(([lessonSlug, slugs]) => {
          const lessonId = lessonIds.get(lessonSlug);
          return lessonId
            ? slugs.map((slug, index) => ({ lessonId, conceptId: conceptId(slug), sortOrder: index + 1 }))
            : [];
        }),
      });

      const now = new Date();
      const archived = {
        paths: (
          await tx.path.updateMany({
            where: { slug: { notIn: [...pathIds.keys()] }, archivedAt: null },
            data: { archivedAt: now },
          })
        ).count,
        stages: (
          await tx.stage.updateMany({
            where: { slug: { notIn: stageSlugs }, archivedAt: null },
            data: { archivedAt: now },
          })
        ).count,
        lessons: (
          await tx.lesson.updateMany({
            where: { slug: { notIn: lessonSlugs }, archivedAt: null },
            data: { archivedAt: now },
          })
        ).count,
        concepts: (
          await tx.concept.updateMany({
            where: { slug: { notIn: [...conceptIds.keys()] }, archivedAt: null },
            data: { archivedAt: now },
          })
        ).count,
      };

      return {
        tracks: content.tracks.length,
        paths: content.paths.length,
        stages: stageSlugs.length,
        lessons: lessonSlugs.length,
        lessonBodies: bodies.size,
        exercises: exerciseCount,
        concepts: conceptIds.size,
        archived: { ...archived, exercises: archivedExercises },
      };
    },
    { timeout: 60_000 },
  );
}
