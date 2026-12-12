/**
 * Streak rules. A day counts when the user completed at least one lesson (new or practice) on
 * that calendar day in their own time zone. Days are `YYYY-MM-DD` keys (see `localDayKey`).
 */

/** Adds whole days to a `YYYY-MM-DD` key (calendar arithmetic, independent of time zones). */
export function addDays(dayKey: string, days: number): string {
  const date = new Date(`${dayKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export interface StreakState {
  /** Consecutive active days ending today, or yesterday if today has no activity yet. */
  current: number;
  activeToday: boolean;
}

/**
 * The current streak. A streak that ended yesterday is still current: the user has until the end
 * of today to extend it.
 */
export function currentStreak(activeDays: ReadonlySet<string>, today: string): StreakState {
  const activeToday = activeDays.has(today);
  let day = activeToday ? today : addDays(today, -1);
  let current = 0;
  while (activeDays.has(day)) {
    current++;
    day = addDays(day, -1);
  }
  return { current, activeToday };
}

/** The longest run of consecutive active days. */
export function longestStreak(activeDays: Iterable<string>): number {
  const days = new Set(activeDays);
  let longest = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue; // not the start of a run
    let length = 1;
    while (days.has(addDays(day, length))) length++;
    longest = Math.max(longest, length);
  }
  return longest;
}
