/**
 * XP reward rules. The server is the only place these are applied; the client only displays
 * what the server awarded. Every award has a scope that, together with the unique ledger key
 * (user, reason, source, day key), makes repeated completions unable to farm XP.
 */

export const XP_RULES = {
  /** First time a lesson is completed. */
  lessonCompleted: 10,
  /** Completing a lesson with every exercise right on the first try; once per lesson. */
  lessonPerfect: 5,
  /** Completing an already completed lesson again; once per lesson per day. */
  lessonPractice: 3,
  /** A completed practice session; the first PRACTICE_XP_SESSIONS_PER_DAY sessions of a day. */
  practiceSession: 5,
} as const;

export const XP_REASONS = ['LESSON_COMPLETED', 'LESSON_PERFECT', 'LESSON_PRACTICE', 'PRACTICE_SESSION'] as const;
export type XpReason = (typeof XP_REASONS)[number];

/** `once`: at most once per source ever. `daily`: at most once per source per local day. */
export type XpScope = 'once' | 'daily';

export interface XpAward {
  reason: XpReason;
  amount: number;
  scope: XpScope;
}

export interface LessonCompletionFacts {
  /** The user had never completed this lesson before. */
  firstCompletion: boolean;
  /** Every exercise was answered correctly on the first try. */
  perfect: boolean;
}

/** Candidate awards; the ledger's uniqueness decides which are actually granted. */
export function lessonCompletionAwards({ firstCompletion, perfect }: LessonCompletionFacts): XpAward[] {
  const awards: XpAward[] = firstCompletion
    ? [{ reason: 'LESSON_COMPLETED', amount: XP_RULES.lessonCompleted, scope: 'once' }]
    : [{ reason: 'LESSON_PRACTICE', amount: XP_RULES.lessonPractice, scope: 'daily' }];
  if (perfect) awards.push({ reason: 'LESSON_PERFECT', amount: XP_RULES.lessonPerfect, scope: 'once' });
  return awards;
}

/** Lesson score in percent: share of exercises answered correctly on the first try. */
export function lessonScore(firstTryCorrect: number, exerciseCount: number): number {
  return exerciseCount === 0 ? 0 : Math.round((firstTryCorrect / exerciseCount) * 100);
}

/** Calendar day (YYYY-MM-DD) of `date` in the given IANA time zone. */
export function localDayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** Ledger day key for an award scope. */
export function xpDayKey(scope: XpScope, date: Date, timeZone: string): string {
  return scope === 'once' ? 'once' : localDayKey(date, timeZone);
}
