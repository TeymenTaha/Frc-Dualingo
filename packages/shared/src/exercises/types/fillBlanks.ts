import { z } from 'zod';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import {
  checkPlaceholders,
  checkUnique,
  exerciseBaseShape,
  normalizeAnswer,
  optionIdSchema,
  placeholderIds,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

/**
 * Text with `{{id}}` blanks.
 * - With `bank`: the user picks bank options; `blanks[id]` lists accepted option ids.
 * - Without `bank`: the user types; `blanks[id]` lists accepted answers. Typed answers must be
 *   language-neutral (numbers, units, code terms) because both locales share them.
 */
export const fillBlanksSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('fill-blanks'),
    text: localizedTextSchema,
    bank: z
      .array(z.object({ id: optionIdSchema, text: localizedTextSchema }).strict())
      .min(2)
      .max(10)
      .optional(),
    blanks: z.record(optionIdSchema, z.array(z.string().trim().min(1).max(60)).min(1)),
    caseSensitive: z.boolean().optional(),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    const blankIds = Object.keys(exercise.blanks);
    if (blankIds.length === 0) ctx.addIssue({ code: 'custom', message: 'At least one blank is required' });
    checkPlaceholders(exercise.text, blankIds, ctx);
    if (!exercise.bank) return;
    const ids = exercise.bank.map((option) => option.id);
    checkUnique(ids, 'bank id', ctx);
    for (const [blank, accepted] of Object.entries(exercise.blanks)) {
      for (const id of accepted) {
        if (!ids.includes(id)) ctx.addIssue({ code: 'custom', message: `Blank "${blank}" accepts unknown bank id "${id}"` });
      }
    }
  });

export type FillBlanksExercise = z.infer<typeof fillBlanksSchema>;

export interface FillBlanksView extends ExerciseViewBase {
  type: 'fill-blanks';
  text: LocalizedText;
  /** Blank ids in order of appearance. */
  blankIds: string[];
  /** Null: typed answers. */
  bank: { id: string; text: LocalizedText }[] | null;
}

export const fillBlanksAnswerSchema = z.object({ blanks: z.record(optionIdSchema, z.string().max(100)) }).strict();
export type FillBlanksAnswer = z.infer<typeof fillBlanksAnswerSchema>;

export function toFillBlanksView(
  exercise: FillBlanksExercise,
  ctx: ExerciseContext,
): Omit<FillBlanksView, keyof ExerciseViewBase> {
  return {
    type: 'fill-blanks',
    text: exercise.text,
    blankIds: placeholderIds(exercise.text.en),
    bank: exercise.bank ? shuffled(exercise.bank, `${ctx.seed}:${exercise.key}`) : null,
  };
}

export function evaluateFillBlanks(exercise: FillBlanksExercise, answer: FillBlanksAnswer): Evaluation {
  const mistakes = Object.entries(exercise.blanks)
    .filter(([id, accepted]) => {
      const given = answer.blanks[id];
      if (given === undefined) return true;
      if (exercise.bank) return !accepted.includes(given);
      const normalized = normalizeAnswer(given, exercise.caseSensitive);
      return !accepted.some((value) => normalizeAnswer(value, exercise.caseSensitive) === normalized);
    })
    .map(([id]) => id);
  return { correct: mistakes.length === 0, mistakes, feedback: [] };
}
