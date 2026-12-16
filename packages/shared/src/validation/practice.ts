import { z } from 'zod';
import { contentSlugSchema } from '../content/schemas.ts';

/** What to practise: every due exercise, one track's, or one lesson's mistakes. */
export const startPracticeInputSchema = z.discriminatedUnion('scope', [
  z.object({ scope: z.literal('all') }).strict(),
  z.object({ scope: z.literal('track'), trackSlug: contentSlugSchema }).strict(),
  z.object({ scope: z.literal('lesson'), lessonSlug: contentSlugSchema }).strict(),
]);

export type StartPracticeInput = z.input<typeof startPracticeInputSchema>;

/** Practice exercises come from many lessons, so they are named by id instead of key. */
export const submitPracticeAnswerInputSchema = z
  .object({ exerciseId: z.uuid({ error: 'ID_INVALID' }), answer: z.record(z.string(), z.unknown()) })
  .strict();

export type SubmitPracticeAnswerInput = z.input<typeof submitPracticeAnswerInputSchema>;

export const practiceSummaryQuerySchema = z.object({ track: contentSlugSchema.optional() });
