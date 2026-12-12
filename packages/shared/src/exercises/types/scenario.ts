import { z } from 'zod';
import { diagramSchema, type Diagram } from '../../content/diagramSchema.ts';
import { contentSlugSchema } from '../../content/schemas.ts';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import {
  checkUnique,
  exerciseBaseShape,
  opaqueId,
  optionIdSchema,
  shuffled,
  type Evaluation,
  type ExerciseContext,
  type ExerciseViewBase,
} from '../common.ts';

const MAX_DEPTH = 6;

const decisionNodeSchema = z
  .object({
    id: contentSlugSchema,
    text: localizedTextSchema,
    choices: z
      .array(z.object({ id: optionIdSchema, text: localizedTextSchema, next: contentSlugSchema }).strict())
      .min(2)
      .max(4),
  })
  .strict();

/** An ending's text is the consequence; it is sent only with the graded result. */
const endingNodeSchema = z
  .object({ id: contentSlugSchema, text: localizedTextSchema, outcome: z.enum(['success', 'failure']) })
  .strict();

/**
 * Branching scenario: a small acyclic graph of decisions. The learner walks from `start` to an
 * ending; the answer is correct when the ending is a success.
 */
export const scenarioSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('scenario'),
    diagram: diagramSchema.optional(),
    start: contentSlugSchema,
    nodes: z.array(z.union([decisionNodeSchema, endingNodeSchema])).min(3).max(15),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    const byId = new Map(exercise.nodes.map((node) => [node.id, node]));
    checkUnique(
      exercise.nodes.map((node) => node.id),
      'node id',
      ctx,
    );
    if (!byId.has(exercise.start)) {
      ctx.addIssue({ code: 'custom', message: `Start node "${exercise.start}" does not exist` });
      return;
    }
    for (const node of exercise.nodes) {
      if (!('choices' in node)) continue;
      checkUnique(
        node.choices.map((choice) => choice.id),
        `choice id in "${node.id}"`,
        ctx,
      );
      for (const choice of node.choices) {
        if (!byId.has(choice.next)) ctx.addIssue({ code: 'custom', message: `Choice "${choice.id}" leads to a missing node` });
      }
    }
    // Depth-first walk: detects cycles, overly deep paths and unreachable nodes.
    const reached = new Set<string>();
    const walk = (id: string, trail: string[]): void => {
      if (trail.includes(id)) {
        ctx.addIssue({ code: 'custom', message: `Scenario has a cycle through "${id}"` });
        return;
      }
      if (trail.length > MAX_DEPTH) {
        ctx.addIssue({ code: 'custom', message: `Scenario is deeper than ${MAX_DEPTH} decisions` });
        return;
      }
      reached.add(id);
      const node = byId.get(id);
      if (node && 'choices' in node) for (const choice of node.choices) walk(choice.next, [...trail, id]);
    };
    walk(exercise.start, []);
    for (const node of exercise.nodes) {
      if (!reached.has(node.id)) ctx.addIssue({ code: 'custom', message: `Node "${node.id}" is unreachable` });
    }
    const outcomes = new Set(exercise.nodes.flatMap((node) => ('outcome' in node ? [node.outcome] : [])));
    if (!outcomes.has('success') || !outcomes.has('failure')) {
      ctx.addIssue({ code: 'custom', message: 'A scenario needs at least one success and one failure ending' });
    }
  });

export type ScenarioExercise = z.infer<typeof scenarioSchema>;

export interface ScenarioNodeView {
  id: string;
  /** Null for endings: their text arrives with the graded result. */
  text: LocalizedText | null;
  choices: { id: string; text: LocalizedText; next: string }[] | null;
}

export interface ScenarioView extends ExerciseViewBase {
  type: 'scenario';
  diagram: Diagram | null;
  start: string;
  nodes: ScenarioNodeView[];
}

export const scenarioAnswerSchema = z.object({ path: z.array(z.string().max(20)).min(1).max(MAX_DEPTH + 1) }).strict();
export type ScenarioAnswer = z.infer<typeof scenarioAnswerSchema>;

export function toScenarioView(exercise: ScenarioExercise, ctx: ExerciseContext): Omit<ScenarioView, keyof ExerciseViewBase> {
  const seed = `${ctx.seed}:${exercise.key}`;
  const nodeId = (id: string) => opaqueId(seed, `node:${id}`);
  return {
    type: 'scenario',
    diagram: exercise.diagram ?? null,
    start: nodeId(exercise.start),
    nodes: exercise.nodes.map((node) =>
      'choices' in node
        ? {
            id: nodeId(node.id),
            text: node.text,
            choices: shuffled(
              node.choices.map((choice) => ({
                id: opaqueId(seed, `choice:${node.id}:${choice.id}`),
                text: choice.text,
                next: nodeId(choice.next),
              })),
              `${seed}:${node.id}`,
            ),
          }
        : { id: nodeId(node.id), text: null, choices: null },
    ),
  };
}

export function evaluateScenario(exercise: ScenarioExercise, answer: ScenarioAnswer, ctx: ExerciseContext): Evaluation {
  const seed = `${ctx.seed}:${exercise.key}`;
  const byId = new Map(exercise.nodes.map((node) => [node.id, node]));

  // A choice is a mistake when no success ending can be reached after taking it.
  const canSucceed = (id: string): boolean => {
    const node = byId.get(id);
    if (!node) return false;
    return 'outcome' in node ? node.outcome === 'success' : node.choices.some((choice) => canSucceed(choice.next));
  };

  let current = byId.get(exercise.start);
  const mistakes: string[] = [];
  for (const choiceId of answer.path) {
    if (!current || !('choices' in current)) return { correct: false, mistakes: answer.path, feedback: [] };
    const from: typeof current = current;
    const choice = from.choices.find((candidate) => opaqueId(seed, `choice:${from.id}:${candidate.id}`) === choiceId);
    if (!choice) return { correct: false, mistakes: answer.path, feedback: [] };
    if (!canSucceed(choice.next)) mistakes.push(choiceId);
    current = byId.get(choice.next);
  }
  if (!current || !('outcome' in current)) return { correct: false, mistakes: answer.path, feedback: [] };
  return { correct: current.outcome === 'success', mistakes, feedback: [current.text] };
}
