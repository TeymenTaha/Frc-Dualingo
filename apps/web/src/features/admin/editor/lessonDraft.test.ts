import { lessonFileSchema } from '@frc/shared';
import { describe, expect, it } from 'vitest';
import { draftFromFile, draftToFile, exerciseBlockProblems, freeExerciseKey, newLessonDraft } from './lessonDraft.ts';

const file = {
  slug: 'demo',
  sources: [{ url: 'https://docs.wpilib.org/', title: 'WPILib', version: 'WPILib 2026', accessed: '2026-12-18' }],
  blocks: [
    {
      kind: 'text',
      body: { en: 'Hello', tr: 'Merhaba' },
      code: 'int a = 1;',
      image: { file: 'a.svg', alt: { en: 'A', tr: 'A' }, credit: 'Drawn for FRC Learn' },
    },
    { kind: 'text', body: { en: 'Plain', tr: 'Düz' } },
    {
      kind: 'exercise',
      exercise: {
        key: 'judge',
        type: 'true-false',
        prompt: { en: 'Q', tr: 'S' },
        explanation: { en: 'E', tr: 'A' },
        answer: true,
      },
    },
  ],
};

describe('lesson draft', () => {
  it('round-trips a lesson file, omitting empty optional fields', () => {
    expect(draftToFile(draftFromFile(file))).toEqual(file);
  });

  it('keeps malformed parts so validation can report them', () => {
    const draft = draftFromFile({ slug: 'x', blocks: [{ kind: 'exercise' }] });
    expect(draft.sources).toEqual([]);
    expect(lessonFileSchema.safeParse(draftToFile(draft)).success).toBe(false);
  });

  it('checks exercise blocks on their own', () => {
    const [, exercise] = newLessonDraft('new').blocks;
    if (exercise?.kind !== 'exercise') throw new Error('expected an exercise');
    expect(exerciseBlockProblems(exercise)).toEqual([]);
    expect(exerciseBlockProblems({ ...exercise, json: '{' })[0]).toMatch(/^JSON: /);
    expect(exerciseBlockProblems({ ...exercise, json: '{"type":"true-false"}' }).length).toBeGreaterThan(0);
  });

  it('suggests unused exercise keys', () => {
    expect(freeExerciseKey(newLessonDraft('new'))).toBe('question-2');
  });
});
