import type { CodeOrderingView, LessonPlayDto, LessonResultDto } from '@frc/shared';
import type { FastifyInstance } from 'fastify';

/**
 * Plays fixture lesson b-1 (see fixtures/content.ts). By default every exercise is answered right
 * on the first try; `mistake` answers "pick" wrong first, `stopAfterMistake` leaves the attempt there.
 * Returns the lesson result, or null when the lesson was not finished.
 */
export async function playLessonB1(
  app: FastifyInstance,
  cookie: string,
  options: { mistake?: boolean; stopAfterMistake?: boolean } = {},
): Promise<LessonResultDto | null> {
  const lesson: LessonPlayDto = (
    await app.inject({ method: 'POST', url: '/api/lessons/b-1/attempts', headers: { cookie } })
  ).json();
  const send = (exerciseKey: string, answer: Record<string, unknown>) =>
    app.inject({
      method: 'POST',
      url: `/api/attempts/${lesson.attemptId}/answers`,
      headers: { cookie },
      payload: { exerciseKey, answer },
    });
  if (options.mistake || options.stopAfterMistake) await send('pick', { selected: ['b'] });
  if (options.stopAfterMistake) return null;
  await send('pick', { selected: ['a'] });
  await send('judge', { value: true });
  const block = lesson.blocks.find((entry) => entry.kind === 'exercise' && entry.exercise.key === 'order');
  if (block?.kind !== 'exercise') throw new Error('missing ordering exercise');
  const view = block.exercise as CodeOrderingView;
  const order = ['int a = 1;', 'int b = a;', 'int c = b;'].map(
    (code) => view.lines.find((line) => line.code === code)?.id,
  );
  return ((await send('order', { order })).json().result as LessonResultDto | null) ?? null;
}
