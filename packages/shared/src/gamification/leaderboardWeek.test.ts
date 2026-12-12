import { describe, expect, it } from 'vitest';
import { leaderboardWeek } from './leaderboardWeek.ts';

describe('leaderboardWeek', () => {
  it('starts on Monday 00:00 UTC', () => {
    // 2026-12-12 is a Saturday.
    expect(leaderboardWeek(new Date('2026-12-12T15:30:00Z'))).toEqual({
      start: new Date('2026-12-07T00:00:00Z'),
      end: new Date('2026-12-14T00:00:00Z'),
    });
  });

  it('treats Monday 00:00 as the start of a new week and Sunday as the end of the old one', () => {
    expect(leaderboardWeek(new Date('2026-12-14T00:00:00Z')).start).toEqual(new Date('2026-12-14T00:00:00Z'));
    expect(leaderboardWeek(new Date('2026-12-13T23:59:59Z')).start).toEqual(new Date('2026-12-07T00:00:00Z'));
  });

  it('shifts by whole weeks across month and year boundaries', () => {
    expect(leaderboardWeek(new Date('2027-01-02T10:00:00Z'), -1)).toEqual({
      start: new Date('2026-12-21T00:00:00Z'),
      end: new Date('2026-12-28T00:00:00Z'),
    });
  });
});
