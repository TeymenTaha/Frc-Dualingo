import type { AnswerResultDto, LessonBlockDto, LessonResultDto } from '@frc/shared';
import { describe, expect, it } from 'vitest';
import { initialSession, isFinished, lessonSessionReducer as reduce } from './lessonSession.ts';

const text = { en: 'x', tr: 'x' };
const blocks = [
  { kind: 'text', body: text, code: null },
  { kind: 'exercise' },
  { kind: 'exercise' },
] as LessonBlockDto[];
const answer = (correct: boolean, finished = false): AnswerResultDto => ({
  correct,
  mistakes: [],
  feedback: [],
  explanation: text,
  result: finished
    ? {
        score: 50,
        perfect: false,
        firstCompletion: true,
        xpAwarded: [],
        totalXp: 10,
        streak: { current: 1, longest: 1, activeToday: true },
        dailyGoal: { xp: 10, goal: 20, reached: false, reachedNow: false },
        newAchievements: [],
      }
    : null,
});

describe('lessonSessionReducer', () => {
  it('moves through text and correctly answered exercises', () => {
    let state = initialSession<LessonResultDto>(blocks);
    state = reduce(state, { type: 'continue' });
    expect(state.queue).toEqual([1, 2]);
    state = reduce(reduce(state, { type: 'checked', answer: answer(true) }), { type: 'continue' });
    expect(state).toMatchObject({ queue: [2], completedSteps: 2, checked: null });
  });

  it('sends a wrong exercise to the end and counts its rounds', () => {
    let state = reduce(initialSession<LessonResultDto>(blocks), { type: 'continue' });
    state = reduce(reduce(state, { type: 'checked', answer: answer(false) }), { type: 'continue' });
    expect(state).toMatchObject({ queue: [2, 1], completedSteps: 1, rounds: { 1: 1 } });

    state = reduce(reduce(state, { type: 'checked', answer: answer(true) }), { type: 'continue' });
    state = reduce(state, { type: 'checked', answer: answer(true, true) });
    expect(state.result?.score).toBe(50);
    state = reduce(state, { type: 'continue' });
    expect(isFinished(state)).toBe(true);
    expect(state.completedSteps).toBe(3);
  });
});
