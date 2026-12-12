import { z } from 'zod';
import {
  checkUnique,
  codeSchema,
  exerciseBaseShape,
  optionIdSchema,
  placeholderIds,
  sameSet,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

const tokenSchema = z.string().min(1).max(60);

/**
 * Code with `{{id}}` blanks filled from a token bank. `blanks[id]` lists accepted token texts;
 * every accepted token must be in `bank`, which also holds distractors. Code is compared, never run.
 */
export const codeCompletionSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('code-completion'),
    code: codeSchema,
    bank: z.array(tokenSchema).min(2).max(12),
    blanks: z.record(optionIdSchema, z.array(tokenSchema).min(1)),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    const found = placeholderIds(exercise.code);
    checkUnique(found, 'blank', ctx);
    if (!sameSet(found, Object.keys(exercise.blanks)) || found.length === 0) {
      ctx.addIssue({ code: 'custom', message: 'Code blanks {{id}} must match the keys of "blanks"' });
    }
    for (const [blank, accepted] of Object.entries(exercise.blanks)) {
      for (const token of accepted) {
        if (!exercise.bank.includes(token)) {
          ctx.addIssue({ code: 'custom', message: `Blank "${blank}" accepts "${token}", which is not in the bank` });
        }
      }
    }
  });

export type CodeCompletionExercise = z.infer<typeof codeCompletionSchema>;

export interface CodeCompletionView extends ExerciseViewBase {
  type: 'code-completion';
  /** Code containing `{{id}}` blanks. */
  code: string;
  blankIds: string[];
  /** Token texts; the same text may appear more than once. */
  bank: string[];
}

/** `blanks[id]` = chosen token text. */
export const codeCompletionAnswerSchema = z.object({ blanks: z.record(optionIdSchema, tokenSchema) }).strict();
export type CodeCompletionAnswer = z.infer<typeof codeCompletionAnswerSchema>;

export function toCodeCompletionView(
  exercise: CodeCompletionExercise,
  ctx: ExerciseContext,
): Omit<CodeCompletionView, keyof ExerciseViewBase> {
  return {
    type: 'code-completion',
    code: exercise.code,
    blankIds: placeholderIds(exercise.code),
    bank: shuffled(exercise.bank, `${ctx.seed}:${exercise.key}`),
  };
}

export function evaluateCodeCompletion(exercise: CodeCompletionExercise, answer: CodeCompletionAnswer): Evaluation {
  const mistakes = Object.entries(exercise.blanks)
    .filter(([id, accepted]) => {
      const given = answer.blanks[id];
      return given === undefined || !accepted.includes(given);
    })
    .map(([id]) => id);
  return { correct: mistakes.length === 0, mistakes, feedback: [] };
}
