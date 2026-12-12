import { z } from 'zod';
import { areaInside, diagramAreaSchema, diagramSchema, type Diagram, type DiagramArea } from '../../content/diagramSchema.ts';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import {
  checkUnique,
  exerciseBaseShape,
  opaqueId,
  optionIdSchema,
  sameSet,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

/** Pick the correct region(s) of a diagram. Region ids are hidden behind opaque ids. */
export const hotspotSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('hotspot'),
    diagram: diagramSchema,
    regions: z
      .array(z.object({ id: optionIdSchema, area: diagramAreaSchema, feedback: localizedTextSchema.optional() }).strict())
      .min(2)
      .max(12),
    correct: z.array(optionIdSchema).min(1),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    const ids = exercise.regions.map((region) => region.id);
    checkUnique(ids, 'region id', ctx);
    checkUnique(exercise.correct, 'correct region', ctx);
    for (const id of exercise.correct) {
      if (!ids.includes(id)) ctx.addIssue({ code: 'custom', message: `Correct region "${id}" does not exist` });
    }
    if (exercise.correct.length >= exercise.regions.length) {
      ctx.addIssue({ code: 'custom', message: 'At least one region must be wrong' });
    }
    for (const region of exercise.regions) {
      if (!areaInside(region.area, exercise.diagram.width, exercise.diagram.height)) {
        ctx.addIssue({ code: 'custom', message: `Region "${region.id}" lies outside the diagram` });
      }
    }
  });

export type HotspotExercise = z.infer<typeof hotspotSchema>;

export interface HotspotView extends ExerciseViewBase {
  type: 'hotspot';
  diagram: Diagram;
  regions: { id: string; area: DiagramArea }[];
  multiple: boolean;
}

export const hotspotAnswerSchema = z.object({ selected: z.array(z.string().max(20)).min(1).max(12) }).strict();
export type HotspotAnswer = z.infer<typeof hotspotAnswerSchema>;

const regionId = (exercise: HotspotExercise, ctx: ExerciseContext, id: string) => opaqueId(`${ctx.seed}:${exercise.key}`, id);

export function toHotspotView(exercise: HotspotExercise, ctx: ExerciseContext): Omit<HotspotView, keyof ExerciseViewBase> {
  const regions = exercise.regions.map((region) => ({ id: regionId(exercise, ctx, region.id), area: region.area }));
  return {
    type: 'hotspot',
    diagram: exercise.diagram,
    regions: shuffled(regions, `${ctx.seed}:${exercise.key}`),
    multiple: exercise.correct.length > 1,
  };
}

export function evaluateHotspot(exercise: HotspotExercise, answer: HotspotAnswer, ctx: ExerciseContext): Evaluation {
  const byOpaque = new Map(exercise.regions.map((region) => [regionId(exercise, ctx, region.id), region]));
  const correctOpaque = exercise.correct.map((id) => regionId(exercise, ctx, id));
  const mistakes = answer.selected.filter((id) => !correctOpaque.includes(id));
  const feedback: LocalizedText[] = mistakes.flatMap((id) => {
    const text = byOpaque.get(id)?.feedback;
    return text ? [text] : [];
  });
  return { correct: sameSet(answer.selected, correctOpaque), mistakes, feedback };
}
