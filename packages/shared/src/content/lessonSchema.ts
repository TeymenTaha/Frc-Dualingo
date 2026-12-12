import { z } from 'zod';
import { exerciseSchema } from '../exercises/registry.ts';
import { localizedTextSchema } from './localizedText.ts';
import { contentSlugSchema } from './schemas.ts';

export const contentSourceSchema = z
  .object({
    url: z.url(),
    title: z.string().min(1),
    /** Software version or season the fact depends on, e.g. "WPILib 2026". */
    version: z.string().min(1).optional(),
    /** ISO date (YYYY-MM-DD) the source was read. */
    accessed: z.iso.date(),
  })
  .strict();

/** Teaching text: a small markdown subset (paragraphs, lists, **bold**, `code`, fenced code). */
export const textBlockSchema = z
  .object({
    kind: z.literal('text'),
    body: localizedTextSchema,
    /** Code shown under the text; shared by both locales. */
    code: z.string().min(1).max(4000).optional(),
  })
  .strict();

export const exerciseBlockSchema = z.object({ kind: z.literal('exercise'), exercise: exerciseSchema }).strict();

/** `content/tracks/<track>/lessons/<lesson>.json` – the body of a lesson outlined in a path file. */
export const lessonFileSchema = z
  .object({
    slug: contentSlugSchema,
    sources: z.array(contentSourceSchema).min(1),
    blocks: z.array(z.discriminatedUnion('kind', [textBlockSchema, exerciseBlockSchema])).min(2),
  })
  .strict()
  .superRefine((lesson, ctx) => {
    const keys = lesson.blocks.flatMap((block) => (block.kind === 'exercise' ? [block.exercise.key] : []));
    if (keys.length === 0) ctx.addIssue({ code: 'custom', message: 'A lesson needs at least one exercise' });
    const seen = new Set<string>();
    for (const key of keys) {
      if (seen.has(key)) ctx.addIssue({ code: 'custom', message: `Duplicate exercise key "${key}"` });
      seen.add(key);
    }
  });

export type ContentSource = z.infer<typeof contentSourceSchema>;
export type TextBlock = z.infer<typeof textBlockSchema>;
export type LessonFile = z.infer<typeof lessonFileSchema>;

/** Body of `POST /api/attempts/:attemptId/answers`; the answer shape is checked per exercise type. */
export const submitAnswerInputSchema = z
  .object({ exerciseKey: contentSlugSchema, answer: z.record(z.string(), z.unknown()) })
  .strict();

export type SubmitAnswerInput = z.input<typeof submitAnswerInputSchema>;
