import { z } from 'zod';
import { diagramSchema, type Diagram } from '../../content/diagramSchema.ts';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import { exerciseBaseShape, type Evaluation, type ExerciseViewBase } from '../common.ts';

const valueSchema = z.number().finite().min(-1e9).max(1e9);

/** A calculated number with an absolute tolerance, e.g. a gear ratio or a current. */
export const numericSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('numeric'),
    diagram: diagramSchema.optional(),
    answer: valueSchema,
    /** Accepted absolute deviation from `answer` (same unit). */
    tolerance: z.number().finite().min(0).max(1e9),
    /** Unit shown next to the input, e.g. { en: 'rpm', tr: 'dev/dk' }. */
    unit: localizedTextSchema.optional(),
    /** Typical wrong results (e.g. an inverted ratio) with targeted feedback. */
    commonMistakes: z.array(z.object({ value: valueSchema, feedback: localizedTextSchema }).strict()).max(5).optional(),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    for (const mistake of exercise.commonMistakes ?? []) {
      if (Math.abs(mistake.value - exercise.answer) <= exercise.tolerance * 2) {
        ctx.addIssue({ code: 'custom', message: `Common mistake ${mistake.value} is too close to the answer` });
      }
    }
  });

export type NumericExercise = z.infer<typeof numericSchema>;

export interface NumericView extends ExerciseViewBase {
  type: 'numeric';
  diagram: Diagram | null;
  unit: LocalizedText | null;
}

export const numericAnswerSchema = z.object({ value: valueSchema }).strict();
export type NumericAnswer = z.infer<typeof numericAnswerSchema>;

export function toNumericView(exercise: NumericExercise): Omit<NumericView, keyof ExerciseViewBase> {
  return { type: 'numeric', diagram: exercise.diagram ?? null, unit: exercise.unit ?? null };
}

/** Absorbs floating-point noise such as 0.1 + 0.2. */
function within(value: number, target: number, tolerance: number): boolean {
  return Math.abs(value - target) <= tolerance + 1e-9 * Math.max(1, Math.abs(target));
}

export function evaluateNumeric(exercise: NumericExercise, answer: NumericAnswer): Evaluation {
  if (within(answer.value, exercise.answer, exercise.tolerance)) return { correct: true, mistakes: [], feedback: [] };
  const known = exercise.commonMistakes?.find((mistake) => within(answer.value, mistake.value, exercise.tolerance));
  return { correct: false, mistakes: ['value'], feedback: known ? [known.feedback] : [] };
}
