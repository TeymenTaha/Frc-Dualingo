import { localizedTextSchema } from '@frc/shared';
import { z } from 'zod';

/** Lesson body as stored in `lessons.body`: text blocks as authored, exercises by key. */
export const storedLessonBodySchema = z.array(
  z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('text'), body: localizedTextSchema, code: z.string().optional() }),
    z.object({ kind: z.literal('exercise'), key: z.string() }),
  ]),
);

export type StoredLessonBlock = z.infer<typeof storedLessonBodySchema>[number];
