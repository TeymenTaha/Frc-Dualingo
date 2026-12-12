import { describe, expect, it } from 'vitest';
import { lessonCompletionAwards, lessonScore, localDayKey, xpDayKey } from './xpRules.ts';

describe('lessonCompletionAwards', () => {
  it('gives completion XP and the perfect bonus the first time', () => {
    expect(lessonCompletionAwards({ firstCompletion: true, perfect: true })).toEqual([
      { reason: 'LESSON_COMPLETED', amount: 10, scope: 'once' },
      { reason: 'LESSON_PERFECT', amount: 5, scope: 'once' },
    ]);
  });

  it('gives daily practice XP on repeats', () => {
    expect(lessonCompletionAwards({ firstCompletion: false, perfect: false })).toEqual([
      { reason: 'LESSON_PRACTICE', amount: 3, scope: 'daily' },
    ]);
  });
});

describe('day keys', () => {
  it('uses the user time zone', () => {
    const date = new Date('2026-12-12T22:30:00Z');
    expect(localDayKey(date, 'UTC')).toBe('2026-12-12');
    expect(localDayKey(date, 'Europe/Istanbul')).toBe('2026-12-13');
    expect(xpDayKey('once', date, 'UTC')).toBe('once');
  });

  it('scores first-try correctness', () => {
    expect(lessonScore(3, 4)).toBe(75);
    expect(lessonScore(0, 0)).toBe(0);
  });
});
