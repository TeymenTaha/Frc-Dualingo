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

const optionSchema = z
  .object({
    id: optionIdSchema,
    text: localizedTextSchema,
    /** Shown when this (wrong) option is chosen; explain the misconception. */
    feedback: localizedTextSchema.optional(),
  })
  .strict();

export const multipleChoiceSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('multiple-choice'),
    code: codeSchema.optional(),
    options: z.array(optionSchema).min(2).max(6),
    /** One id: single answer. Several ids: the user must pick exactly these. */
    correct: z.array(optionIdSchema).min(1),
    /** Keep authored order (e.g. "All of the above"). */
    fixedOrder: z.boolean().optional(),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    const ids = exercise.options.map((option) => option.id);
    checkUnique(ids, 'option id', ctx);
    checkUnique(exercise.correct, 'correct id', ctx);
    for (const id of exercise.correct) {
      if (!ids.includes(id)) ctx.addIssue({ code: 'custom', message: `Correct option "${id}" does not exist` });
    }
    if (exercise.correct.length >= ids.length) {
      ctx.addIssue({ code: 'custom', message: 'At least one option must be wrong' });
    }
  });

export type MultipleChoiceExercise = z.infer<typeof multipleChoiceSchema>;

export interface MultipleChoiceView extends ExerciseViewBase {
  type: 'multiple-choice';
  code: string | null;
  options: { id: string; text: LocalizedText }[];
  multiple: boolean;
}

export const multipleChoiceAnswerSchema = z.object({ selected: z.array(optionIdSchema).min(1).max(6) }).strict();
export type MultipleChoiceAnswer = z.infer<typeof multipleChoiceAnswerSchema>;

export function toMultipleChoiceView(
  exercise: MultipleChoiceExercise,
  ctx: ExerciseContext,
): Omit<MultipleChoiceView, keyof ExerciseViewBase> {
  const options = exercise.options.map(({ id, text }) => ({ id, text }));
  return {
    type: 'multiple-choice',
    code: exercise.code ?? null,
    options: exercise.fixedOrder ? options : shuffled(options, `${ctx.seed}:${exercise.key}`),
    multiple: exercise.correct.length > 1,
  };
}

export function evaluateMultipleChoice(exercise: MultipleChoiceExercise, answer: MultipleChoiceAnswer): Evaluation {
  const wrong = answer.selected.filter((id) => !exercise.correct.includes(id));
  return {
    correct: sameSet(answer.selected, exercise.correct),
    mistakes: wrong,
    feedback: exercise.options.flatMap((option) => (wrong.includes(option.id) && option.feedback ? [option.feedback] : [])),
  };
}
