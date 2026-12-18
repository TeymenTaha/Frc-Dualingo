import { z } from 'zod';
import { localizedTextSchema } from './localizedText.ts';

/**
 * Diagrams are authored declaratively (a small, safe subset of SVG) instead of as SVG files:
 * labels stay localizable, colors follow the UI theme through semantic tones, and nothing is
 * ever injected as raw markup. Coordinates use the diagram's own viewBox units.
 */
export const diagramToneSchema = z.enum([
  'default',
  'muted',
  'accent',
  'success',
  'warning',
  'danger',
  'metal',
  'red',
  'black',
  'yellow',
  'green',
]);
export type DiagramTone = z.infer<typeof diagramToneSchema>;

/** outline: stroke only; soft: tinted fill + stroke; solid: filled. */
export const diagramFillSchema = z.enum(['outline', 'soft', 'solid']);

export const coordinateSchema = z.number().finite().min(0).max(2000);
const sizeSchema = z.number().finite().positive().max(2000);

const shapeStyle = {
  tone: diagramToneSchema.optional(),
  fill: diagramFillSchema.optional(),
  dashed: z.boolean().optional(),
};

const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/;

export const diagramElementSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('rect'),
      x: coordinateSchema,
      y: coordinateSchema,
      width: sizeSchema,
      height: sizeSchema,
      ...shapeStyle,
    })
    .strict(),
  z
    .object({ kind: z.literal('circle'), cx: coordinateSchema, cy: coordinateSchema, r: sizeSchema, ...shapeStyle })
    .strict(),
  z
    .object({
      kind: z.literal('line'),
      x1: coordinateSchema,
      y1: coordinateSchema,
      x2: coordinateSchema,
      y2: coordinateSchema,
      tone: diagramToneSchema.optional(),
      width: z.number().positive().max(20).optional(),
      dashed: z.boolean().optional(),
      arrow: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('path'),
      d: z.string().min(1).max(2000).regex(PATH_DATA, 'Invalid path data'),
      ...shapeStyle,
    })
    .strict(),
  z
    .object({
      kind: z.literal('text'),
      x: coordinateSchema,
      y: coordinateSchema,
      text: localizedTextSchema,
      size: z.enum(['sm', 'md', 'lg']).optional(),
      anchor: z.enum(['start', 'middle', 'end']).optional(),
      tone: diagramToneSchema.optional(),
      bold: z.boolean().optional(),
    })
    .strict(),
]);
export type DiagramElement = z.infer<typeof diagramElementSchema>;

export const diagramSchema = z
  .object({
    width: sizeSchema,
    height: sizeSchema,
    /** Accessible description of the whole picture (what a screen reader announces). */
    description: localizedTextSchema,
    elements: z.array(diagramElementSchema).max(200),
  })
  .strict();
export type Diagram = z.infer<typeof diagramSchema>;

/** Rectangle or circle in diagram units, used for clickable regions. */
export const diagramAreaSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('rect'),
      x: coordinateSchema,
      y: coordinateSchema,
      width: sizeSchema,
      height: sizeSchema,
    })
    .strict(),
  z.object({ kind: z.literal('circle'), cx: coordinateSchema, cy: coordinateSchema, r: sizeSchema }).strict(),
]);
export type DiagramArea = z.infer<typeof diagramAreaSchema>;

/** Checks that an area lies inside the diagram. */
export function areaInside(area: DiagramArea, width: number, height: number): boolean {
  return area.kind === 'rect'
    ? area.x + area.width <= width && area.y + area.height <= height
    : area.cx - area.r >= 0 && area.cy - area.r >= 0 && area.cx + area.r <= width && area.cy + area.r <= height;
}
