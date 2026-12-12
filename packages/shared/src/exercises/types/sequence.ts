import { z } from 'zod';
import { diagramSchema, type Diagram } from '../../content/diagramSchema.ts';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import { exerciseBaseShape, opaqueId, shuffled, type Evaluation, type ExerciseContext, type ExerciseViewBase } from '../common.ts';

/** Put steps or parts in order (assembly order, a process, an event plan). Authored in the correct order. */
export const sequenceSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('sequence'),
    diagram: diagramSchema.optional(),
    items: z.array(localizedTextSchema).min(3).max(8),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    if (new Set(exercise.items.map((item) => item.en)).size !== exercise.items.length) {
      ctx.addIssue({ code: 'custom', message: 'Sequence items must be distinct' });
    }
  });

export type SequenceExercise = z.infer<typeof sequenceSchema>;

export interface SequenceView extends ExerciseViewBase {
  type: 'sequence';
  diagram: Diagram | null;
  items: { id: string; text: LocalizedText }[];
}

export const sequenceAnswerSchema = z.object({ order: z.array(z.string().max(20)).min(1).max(8) }).strict();
export type SequenceAnswer = z.infer<typeof sequenceAnswerSchema>;

function viewItems(exercise: SequenceExercise, ctx: ExerciseContext) {
  const seed = `${ctx.seed}:${exercise.key}`;
  return exercise.items.map((text, index) => ({ id: opaqueId(seed, String(index)), text }));
}

export function toSequenceView(exercise: SequenceExercise, ctx: ExerciseContext): Omit<SequenceView, keyof ExerciseViewBase> {
  return {
    type: 'sequence',
    diagram: exercise.diagram ?? null,
    items: shuffled(viewItems(exercise, ctx), `${ctx.seed}:${exercise.key}`, true),
  };
}

export function evaluateSequence(exercise: SequenceExercise, answer: SequenceAnswer, ctx: ExerciseContext): Evaluation {
  const ids = viewItems(exercise, ctx).map((item) => item.id);
  const valid =
    answer.order.length === ids.length && new Set(answer.order).size === ids.length && answer.order.every((id) => ids.includes(id));
  if (!valid) return { correct: false, mistakes: answer.order, feedback: [] };
  const mistakes = answer.order.filter((id, index) => ids[index] !== id);
  return { correct: mistakes.length === 0, mistakes, feedback: [] };
}
