import { z } from 'zod';
import { localizedTextSchema } from './localizedText.ts';

/**
 * Shapes of the content source files under `content/`.
 * Slugs are globally unique per kind (track, path, stage, lesson) and are the stable
 * identity used by the importer: renaming a slug creates a new item.
 */

export const contentSlugSchema = z
  .string()
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slugs use lowercase letters, digits and single hyphens');

/** `content/tracks/<track>/track.json` */
export const trackFileSchema = z
  .object({
    slug: contentSlugSchema,
    sortOrder: z.number().int().min(1),
    name: localizedTextSchema,
    description: localizedTextSchema,
    /** Path slugs in display order; each must have a file in `paths/`. */
    paths: z.array(contentSlugSchema),
  })
  .strict();

export const lessonOutlineSchema = z
  .object({
    slug: contentSlugSchema,
    title: localizedTextSchema,
    description: localizedTextSchema,
  })
  .strict();

export const stageSchema = z
  .object({
    slug: contentSlugSchema,
    title: localizedTextSchema,
    description: localizedTextSchema.optional(),
    lessons: z.array(lessonOutlineSchema).min(1),
  })
  .strict();

/** `content/tracks/<track>/paths/<path>.json` */
export const pathFileSchema = z
  .object({
    slug: contentSlugSchema,
    title: localizedTextSchema,
    description: localizedTextSchema,
    /**
     * Paths (from any track) that must be completed first.
     * Omitted: the previous path of the same track. Empty array: no prerequisites.
     */
    requires: z.array(contentSlugSchema).optional(),
    stages: z.array(stageSchema).min(1),
  })
  .strict();

export type TrackFile = z.infer<typeof trackFileSchema>;
export type PathFile = z.infer<typeof pathFileSchema>;
export type StageContent = z.infer<typeof stageSchema>;
export type LessonOutline = z.infer<typeof lessonOutlineSchema>;
