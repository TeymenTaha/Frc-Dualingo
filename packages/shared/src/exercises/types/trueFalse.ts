import { z } from 'zod';
import { codeSchema, exerciseBaseShape, type Evaluation, type ExerciseViewBase } from '../common.ts';

/** The prompt is the statement to judge. */
export const trueFalseSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('true-false'),
    code: codeSchema.optional(),
    answer: z.boolean(),
  })
  .strict();

export type TrueFalseExercise = z.infer<typeof trueFalseSchema>;

export interface TrueFalseView extends ExerciseViewBase {
  type: 'true-false';
  code: string | null;
}

export const trueFalseAnswerSchema = z.object({ value: z.boolean() }).strict();
export type TrueFalseAnswer = z.infer<typeof trueFalseAnswerSchema>;

export function toTrueFalseView(exercise: TrueFalseExercise): Omit<TrueFalseView, keyof ExerciseViewBase> {
  return { type: 'true-false', code: exercise.code ?? null };
}

export function evaluateTrueFalse(exercise: TrueFalseExercise, answer: TrueFalseAnswer): Evaluation {
  const correct = answer.value === exercise.answer;
  return { correct, mistakes: correct ? [] : [String(answer.value)], feedback: [] };
}
