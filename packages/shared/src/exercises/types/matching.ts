import { z } from 'zod';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import {
  checkUnique,
  exerciseBaseShape,
  opaqueId,
  optionIdSchema,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

/** Match every left item to its right item. Authored as correct pairs. */
export const matchingSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('matching'),
    pairs: z
      .array(z.object({ id: optionIdSchema, left: localizedTextSchema, right: localizedTextSchema }).strict())
      .min(2)
      .max(6),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    checkUnique(exercise.pairs.map((pair) => pair.id), 'pair id', ctx);
  });

export type MatchingExercise = z.infer<typeof matchingSchema>;

export interface MatchingView extends ExerciseViewBase {
  type: 'matching';
  left: { id: string; text: LocalizedText }[];
  /** Opaque ids, so the pairing cannot be read from the payload. */
  right: { id: string; text: LocalizedText }[];
}

/** `pairs[leftId] = rightId` for every left item. */
export const matchingAnswerSchema = z.object({ pairs: z.record(optionIdSchema, z.string().max(20)) }).strict();
export type MatchingAnswer = z.infer<typeof matchingAnswerSchema>;

const rightId = (ctx: ExerciseContext, exercise: MatchingExercise, pairId: string) =>
  opaqueId(`${ctx.seed}:${exercise.key}`, pairId);

export function toMatchingView(exercise: MatchingExercise, ctx: ExerciseContext): Omit<MatchingView, keyof ExerciseViewBase> {
  const seed = `${ctx.seed}:${exercise.key}`;
  return {
    type: 'matching',
    left: shuffled(exercise.pairs.map((pair) => ({ id: pair.id, text: pair.left })), `${seed}:left`),
    right: shuffled(
      exercise.pairs.map((pair) => ({ id: rightId(ctx, exercise, pair.id), text: pair.right })),
      `${seed}:right`,
      true,
    ),
  };
}

export function evaluateMatching(exercise: MatchingExercise, answer: MatchingAnswer, ctx: ExerciseContext): Evaluation {
  const mistakes = exercise.pairs
    .filter((pair) => answer.pairs[pair.id] !== rightId(ctx, exercise, pair.id))
    .map((pair) => pair.id);
  return { correct: mistakes.length === 0, mistakes, feedback: [] };
}
