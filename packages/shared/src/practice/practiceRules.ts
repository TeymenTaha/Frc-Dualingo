import { XP_RULES } from '../gamification/xpRules.ts';

/**
 * Practice: spaced repetition over exercises of completed lessons (Leitner boxes).
 * A wrong answer sends an exercise to box 0; each right answer moves it one box up, so it comes back
 * after 1, 3, 7, 14 and then every 30 days. A mistake made in a lesson is due at once ("review your
 * mistakes"); one made in practice was already retried in that session, so it comes back the next day.
 */

/** Days to wait before an exercise in each box is due again. */
export const REVIEW_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const MAX_REVIEW_BOX = REVIEW_INTERVAL_DAYS.length - 1;

/** Exercises answered right on the first try in a lesson start here (due in 3 days). */
export const FIRST_TRY_CORRECT_BOX = 2;

/** At most this many exercises per practice session. */
export const PRACTICE_SESSION_SIZE = 10;

/** XP for a completed practice session; only the first few sessions of a day earn it. */
export const PRACTICE_XP = XP_RULES.practiceSession;
export const PRACTICE_XP_SESSIONS_PER_DAY = 3;

const HOUR_MS = 60 * 60 * 1000;
/** "Due in N days" means a bit earlier, so practising at roughly the same time each day works. */
const DUE_EARLY_HOURS = 4;

export interface ReviewState {
  box: number;
  dueAt: Date;
}

export function dueAtForBox(box: number, now: Date): Date {
  const days = REVIEW_INTERVAL_DAYS[Math.min(Math.max(box, 0), MAX_REVIEW_BOX)] ?? 0;
  if (days === 0) return now;
  return new Date(now.getTime() + (days * 24 - DUE_EARLY_HOURS) * HOUR_MS);
}

/** The next state after the first answer in a practice session (later retries in it do not count). */
export function nextReview(box: number, correct: boolean, now: Date): ReviewState {
  if (!correct) return { box: 0, dueAt: dueAtForBox(1, now) };
  const next = Math.min(box + 1, MAX_REVIEW_BOX);
  return { box: next, dueAt: dueAtForBox(next, now) };
}
