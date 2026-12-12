const DAY_MS = 24 * 60 * 60 * 1000;

export interface WeekWindow {
  /** Inclusive start: Monday 00:00 UTC. */
  start: Date;
  /** Exclusive end: the next Monday 00:00 UTC. */
  end: Date;
}

/**
 * The leaderboard week containing `now`, shifted by `offset` weeks (-1 = the previous week).
 * Leaderboards are global, so the week boundary is UTC for everyone (see ARCHITECTURE D8).
 */
export function leaderboardWeek(now: Date, offset = 0): WeekWindow {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  const start = midnight - daysSinceMonday * DAY_MS + offset * 7 * DAY_MS;
  return { start: new Date(start), end: new Date(start + 7 * DAY_MS) };
}
