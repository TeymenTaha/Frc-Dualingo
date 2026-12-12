import { z } from 'zod';
import {
  exerciseBaseShape,
  opaqueId,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

/**
 * Lines authored in the correct order (indentation kept). Lines with identical text are
 * interchangeable, because grading compares the resulting code, not line identities.
 */
export const codeOrderingSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('code-ordering'),
    lines: z.array(z.string().min(1).max(200)).min(3).max(12),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    if (new Set(exercise.lines).size < 2) ctx.addIssue({ code: 'custom', message: 'Lines must not all be identical' });
  });

export type CodeOrderingExercise = z.infer<typeof codeOrderingSchema>;

export interface CodeOrderingView extends ExerciseViewBase {
  type: 'code-ordering';
  /** Shuffled lines with opaque ids. */
  lines: { id: string; code: string }[];
}

export const codeOrderingAnswerSchema = z.object({ order: z.array(z.string().max(20)).min(1).max(12) }).strict();
export type CodeOrderingAnswer = z.infer<typeof codeOrderingAnswerSchema>;

function viewLines(exercise: CodeOrderingExercise, ctx: ExerciseContext) {
  const seed = `${ctx.seed}:${exercise.key}`;
  return exercise.lines.map((code, index) => ({ id: opaqueId(seed, String(index)), code }));
}

export function toCodeOrderingView(
  exercise: CodeOrderingExercise,
  ctx: ExerciseContext,
): Omit<CodeOrderingView, keyof ExerciseViewBase> {
  return { type: 'code-ordering', lines: shuffled(viewLines(exercise, ctx), `${ctx.seed}:${exercise.key}`, true) };
}

export function evaluateCodeOrdering(
  exercise: CodeOrderingExercise,
  answer: CodeOrderingAnswer,
  ctx: ExerciseContext,
): Evaluation {
  const codeById = new Map(viewLines(exercise, ctx).map((line) => [line.id, line.code]));
  const valid =
    answer.order.length === exercise.lines.length &&
    new Set(answer.order).size === answer.order.length &&
    answer.order.every((id) => codeById.has(id));
  if (!valid) return { correct: false, mistakes: answer.order, feedback: [] };
  const mistakes = answer.order.filter((id, index) => codeById.get(id) !== exercise.lines[index]);
  return { correct: mistakes.length === 0, mistakes, feedback: [] };
}
