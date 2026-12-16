import { exerciseSchema, localizedTextSchema, type Exercise, type TextBlockDto } from '@frc/shared';
import { z } from 'zod';

/** Lesson body as stored in `lessons.body`: text blocks as authored, exercises by key. */
export const storedLessonBodySchema = z.array(
  z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('text'),
      body: localizedTextSchema,
      code: z.string().optional(),
      image: z
        .object({ src: z.string(), alt: localizedTextSchema, caption: localizedTextSchema.optional() })
        .optional(),
    }),
    z.object({ kind: z.literal('exercise'), key: z.string() }),
  ]),
);

export type StoredLessonBlock = z.infer<typeof storedLessonBodySchema>[number];

/** The API shape of a stored teaching block (played lessons and the admin review). */
export function toTextBlockDto(block: Extract<StoredLessonBlock, { kind: 'text' }>): TextBlockDto {
  return {
    kind: 'text',
    body: block.body,
    code: block.code ?? null,
    image: block.image ? { src: block.image.src, alt: block.image.alt, caption: block.image.caption ?? null } : null,
  };
}

/** Exercises are validated on import; a failure here means the stored data is corrupt. */
export function parseExercise(data: unknown): Exercise {
  return exerciseSchema.parse(data);
}
