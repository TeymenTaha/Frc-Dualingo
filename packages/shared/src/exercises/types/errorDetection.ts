import { z } from 'zod';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import {
  checkUnique,
  codeSchema,
  exerciseBaseShape,
  optionIdSchema,
  sameSet,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

/** Pick the faulty line(s) of a snippet and, optionally, the reason it is wrong. */
export const errorDetectionSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('error-detection'),
    /** Source code, shown as-is in every language. Exactly one of `code` and `text`. */
    code: codeSchema.optional(),
    /** A prose draft (email, post, plan) per language; both languages need the same lines. */
    text: localizedTextSchema.optional(),
    /** 1-based line numbers. */
    errorLines: z.array(z.number().int().min(1)).min(1).max(3),
    reason: z
      .object({
        options: z
          .array(
            z
              .object({ id: optionIdSchema, text: localizedTextSchema, feedback: localizedTextSchema.optional() })
              .strict(),
          )
          .min(2)
          .max(5),
        correct: optionIdSchema,
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    if ((exercise.code === undefined) === (exercise.text === undefined)) {
      ctx.addIssue({ code: 'custom', message: 'Give exactly one of code and text' });
      return;
    }
    let lineCount: number;
    if (exercise.text) {
      lineCount = lineCountOf(exercise.text.en);
      if (lineCountOf(exercise.text.tr) !== lineCount) {
        ctx.addIssue({ code: 'custom', message: 'The en and tr texts need the same number of lines' });
      }
      if (exercise.text.en.length > 4000 || exercise.text.tr.length > 4000) {
        ctx.addIssue({ code: 'custom', message: 'Text is longer than 4000 characters' });
      }
    } else {
      lineCount = lineCountOf(exercise.code ?? '');
    }
    checkUnique(exercise.errorLines.map(String), 'error line', ctx);
    for (const line of exercise.errorLines) {
      if (line > lineCount) ctx.addIssue({ code: 'custom', message: `Error line ${line} is past the end of the code` });
    }
    if (exercise.reason) {
      const ids = exercise.reason.options.map((option) => option.id);
      checkUnique(ids, 'reason id', ctx);
      if (!ids.includes(exercise.reason.correct))
        ctx.addIssue({ code: 'custom', message: 'Correct reason does not exist' });
    }
  });

export type ErrorDetectionExercise = z.infer<typeof errorDetectionSchema>;

function lineCountOf(source: string): number {
  return source.split('\n').length;
}

export interface ErrorDetectionView extends ExerciseViewBase {
  type: 'error-detection';
  /** Exactly one of `code` and `text` is set. */
  code: string | null;
  text: LocalizedText | null;
  /** How many lines to select. */
  errorLineCount: number;
  reasons: { id: string; text: LocalizedText }[] | null;
}

export const errorDetectionAnswerSchema = z
  .object({ lines: z.array(z.number().int().min(1)).min(1).max(3), reason: optionIdSchema.optional() })
  .strict();
export type ErrorDetectionAnswer = z.infer<typeof errorDetectionAnswerSchema>;

export function toErrorDetectionView(
  exercise: ErrorDetectionExercise,
  ctx: ExerciseContext,
): Omit<ErrorDetectionView, keyof ExerciseViewBase> {
  const reasons = exercise.reason?.options.map(({ id, text }) => ({ id, text })) ?? null;
  return {
    type: 'error-detection',
    code: exercise.code ?? null,
    text: exercise.text ?? null,
    errorLineCount: exercise.errorLines.length,
    reasons: reasons && shuffled(reasons, `${ctx.seed}:${exercise.key}`),
  };
}

export function evaluateErrorDetection(exercise: ErrorDetectionExercise, answer: ErrorDetectionAnswer): Evaluation {
  const mistakes = answer.lines.filter((line) => !exercise.errorLines.includes(line)).map((line) => `line-${line}`);
  const linesCorrect = sameSet(answer.lines.map(String), exercise.errorLines.map(String));
  const feedback: LocalizedText[] = [];
  let reasonCorrect = true;
  if (exercise.reason) {
    reasonCorrect = answer.reason === exercise.reason.correct;
    if (!reasonCorrect) {
      mistakes.push('reason');
      const chosen = exercise.reason.options.find((option) => option.id === answer.reason);
      if (chosen?.feedback) feedback.push(chosen.feedback);
    }
  }
  return { correct: linesCorrect && reasonCorrect, mistakes, feedback };
}
