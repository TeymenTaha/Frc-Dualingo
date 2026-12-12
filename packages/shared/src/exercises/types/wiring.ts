import { z } from 'zod';
import { diagramSchema, diagramToneSchema, type Diagram, type DiagramTone } from '../../content/diagramSchema.ts';
import { localizedTextSchema } from '../../content/localizedText.ts';
import type { LocalizedText } from '../../i18n/locales.ts';
import { checkUnique, exerciseBaseShape, optionIdSchema, type Evaluation, type ExerciseViewBase } from '../common.ts';

const portSchema = z
  .object({
    id: optionIdSchema,
    label: localizedTextSchema,
    side: z.enum(['left', 'right', 'top', 'bottom']),
    /** Position along the side, 0 (start) to 1 (end). */
    offset: z.number().min(0).max(1).optional(),
    /** Wire color for connections from this port, e.g. yellow for CAN H. */
    tone: diagramToneSchema.optional(),
  })
  .strict();

const componentSchema = z
  .object({
    id: optionIdSchema,
    label: localizedTextSchema,
    x: z.number().min(0),
    y: z.number().min(0),
    width: z.number().positive(),
    height: z.number().positive(),
    tone: diagramToneSchema.optional(),
    ports: z.array(portSchema).min(1).max(8),
  })
  .strict();

/** `componentId.portId` */
const portRefSchema = z.string().regex(/^[a-z0-9-]{1,20}\.[a-z0-9-]{1,20}$/, 'Port references look like "component.port"');
const pairSchema = z.tuple([portRefSchema, portRefSchema]);

/**
 * Connect component ports with wires (power path, CAN chain…). Each port takes at most one wire.
 * The answer must contain exactly the required connections, in any direction and order.
 */
export const wiringSchema = z
  .object({
    ...exerciseBaseShape,
    type: z.literal('wiring'),
    /** Canvas size, accessible description and optional decorations. */
    board: diagramSchema,
    components: z.array(componentSchema).min(2).max(8),
    connections: z.array(pairSchema).min(1).max(12),
    wrongConnections: z.array(z.object({ between: pairSchema, feedback: localizedTextSchema }).strict()).max(8).optional(),
  })
  .strict()
  .superRefine((exercise, ctx) => {
    checkUnique(
      exercise.components.map((component) => component.id),
      'component id',
      ctx,
    );
    const ports = new Set<string>();
    for (const component of exercise.components) {
      checkUnique(
        component.ports.map((port) => port.id),
        `port id in "${component.id}"`,
        ctx,
      );
      for (const port of component.ports) ports.add(`${component.id}.${port.id}`);
      if (component.x + component.width > exercise.board.width || component.y + component.height > exercise.board.height) {
        ctx.addIssue({ code: 'custom', message: `Component "${component.id}" lies outside the board` });
      }
    }
    const checkPair = ([a, b]: readonly [string, string]) => {
      for (const ref of [a, b]) if (!ports.has(ref)) ctx.addIssue({ code: 'custom', message: `Unknown port "${ref}"` });
      if (a.split('.')[0] === b.split('.')[0]) ctx.addIssue({ code: 'custom', message: `"${a}" and "${b}" are on the same component` });
    };
    exercise.connections.forEach(checkPair);
    checkUnique(exercise.connections.flat(), 'port in connections (one wire per port)', ctx);
    const required = new Set(exercise.connections.map(connectionKey));
    for (const wrong of exercise.wrongConnections ?? []) {
      checkPair(wrong.between);
      if (required.has(connectionKey(wrong.between))) ctx.addIssue({ code: 'custom', message: 'A wrong connection is also required' });
    }
  });

export type WiringExercise = z.infer<typeof wiringSchema>;

export interface WiringPortView {
  /** `componentId.portId` */
  id: string;
  label: LocalizedText;
  side: 'left' | 'right' | 'top' | 'bottom';
  offset: number;
  tone: DiagramTone | null;
}

export interface WiringComponentView {
  id: string;
  label: LocalizedText;
  x: number;
  y: number;
  width: number;
  height: number;
  tone: DiagramTone | null;
  ports: WiringPortView[];
}

export interface WiringView extends ExerciseViewBase {
  type: 'wiring';
  board: Diagram;
  components: WiringComponentView[];
}

export const wiringAnswerSchema = z
  .object({ connections: z.array(z.tuple([z.string().max(41), z.string().max(41)])).min(1).max(12) })
  .strict();
export type WiringAnswer = z.infer<typeof wiringAnswerSchema>;

/** Direction-independent key of a connection; also the mistake id the UI uses for a wire. */
export function connectionKey([a, b]: readonly [string, string]): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/** Mistake id used when required connections are missing. */
export const MISSING_CONNECTIONS = 'missing';

export function toWiringView(exercise: WiringExercise): Omit<WiringView, keyof ExerciseViewBase> {
  return {
    type: 'wiring',
    board: exercise.board,
    components: exercise.components.map((component) => ({
      id: component.id,
      label: component.label,
      x: component.x,
      y: component.y,
      width: component.width,
      height: component.height,
      tone: component.tone ?? null,
      ports: component.ports.map((port) => ({
        id: `${component.id}.${port.id}`,
        label: port.label,
        side: port.side,
        offset: port.offset ?? 0.5,
        tone: port.tone ?? null,
      })),
    })),
  };
}

export function evaluateWiring(exercise: WiringExercise, answer: WiringAnswer): Evaluation {
  const required = new Set(exercise.connections.map(connectionKey));
  const given = answer.connections.map(connectionKey);
  const mistakes = [...new Set(given.filter((key) => !required.has(key)))];
  const missing = [...required].some((key) => !given.includes(key));
  if (missing) mistakes.push(MISSING_CONNECTIONS);
  const feedback: LocalizedText[] = (exercise.wrongConnections ?? [])
    .filter((wrong) => given.includes(connectionKey(wrong.between)))
    .map((wrong) => wrong.feedback);
  return { correct: mistakes.length === 0 && given.length === required.size, mistakes, feedback };
}
