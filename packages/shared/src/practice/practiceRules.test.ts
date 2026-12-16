import { describe, expect, it } from 'vitest';
import { dueAtForBox, MAX_REVIEW_BOX, nextReview } from './practiceRules.ts';

const now = new Date('2026-12-16T10:00:00Z');
const hoursFromNow = (date: Date) => (date.getTime() - now.getTime()) / 3_600_000;

describe('practice schedule', () => {
  it('makes box 0 due at once and later boxes due a few hours early', () => {
    expect(dueAtForBox(0, now)).toEqual(now);
    expect(hoursFromNow(dueAtForBox(1, now))).toBe(20);
    expect(hoursFromNow(dueAtForBox(2, now))).toBe(68);
    expect(hoursFromNow(dueAtForBox(MAX_REVIEW_BOX, now))).toBe(30 * 24 - 4);
  });

  it('moves up one box when right, back to box 0 (due tomorrow) when wrong, and stops at the last box', () => {
    expect(nextReview(0, true, now).box).toBe(1);
    expect(nextReview(3, true, now).box).toBe(4);
    expect(nextReview(MAX_REVIEW_BOX, true, now).box).toBe(MAX_REVIEW_BOX);
    expect(nextReview(4, false, now)).toEqual({ box: 0, dueAt: dueAtForBox(1, now) });
  });
});
