import { z } from 'zod';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import {
  checkUnique,
  codeSchema,
  exerciseBaseShape,
  optionIdSchema,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

/**
 * Predict what a deterministic snippet prints.
 * Either choose from `options` (with `correct`), or type the output (`accepted`).
 */
export const outputPredictionSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('output-prediction'),
    code: codeSchema,
    options: z
      .array(z.object({ id: optionIdSchema, output: z.string().min(1).max(200), feedback: localizedTextSchema.optional() }).strict())
      .min(2)
      .max(5)
      .optional(),
    correct: optionIdSchema.optional(),
    accepted: z.array(z.string().min(1).max(200)).min(1).optional(),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    const choice = exercise.options !== undefined;
    if (choice === (exercise.accepted !== undefined)) {
      ctx.addIssue({ code: 'custom', message: 'Use either "options" + "correct" or "accepted"' });
    }
    if (choice) {
      const ids = exercise.options?.map((option) => option.id) ?? [];
      checkUnique(ids, 'option id', ctx);
      if (!exercise.correct || !ids.includes(exercise.correct)) {
        ctx.addIssue({ code: 'custom', message: '"correct" must name one of the options' });
      }
    } else if (exercise.correct !== undefined) {
      ctx.addIssue({ code: 'custom', message: '"correct" is only used with "options"' });
    }
  });

export type OutputPredictionExercise = z.infer<typeof outputPredictionSchema>;

export interface OutputPredictionView extends ExerciseViewBase {
  type: 'output-prediction';
  code: string;
  /** Null: the user types the output. */
  options: { id: string; output: string }[] | null;
}

/** Option id, or the typed output. */
export const outputPredictionAnswerSchema = z.object({ value: z.string().max(500) }).strict();
export type OutputPredictionAnswer = z.infer<typeof outputPredictionAnswerSchema>;

/** Ignores trailing whitespace on each line, line-ending style and leading/trailing blank lines. */
export function normalizeOutput(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/^\n+|\n+$/g, '');
}

export function toOutputPredictionView(
  exercise: OutputPredictionExercise,
  ctx: ExerciseContext,
): Omit<OutputPredictionView, keyof ExerciseViewBase> {
  const options = exercise.options?.map(({ id, output }) => ({ id, output })) ?? null;
  return { type: 'output-prediction', code: exercise.code, options: options && shuffled(options, `${ctx.seed}:${exercise.key}`) };
}

export function evaluateOutputPrediction(exercise: OutputPredictionExercise, answer: OutputPredictionAnswer): Evaluation {
  if (exercise.options) {
    const correct = answer.value === exercise.correct;
    const chosen = exercise.options.find((option) => option.id === answer.value);
    const feedback: LocalizedText[] = !correct && chosen?.feedback ? [chosen.feedback] : [];
    return { correct, mistakes: correct ? [] : [answer.value], feedback };
  }
  const given = normalizeOutput(answer.value);
  const correct = (exercise.accepted ?? []).some((value) => normalizeOutput(value) === given);
  return { correct, mistakes: correct ? [] : ['output'], feedback: [] };
}
