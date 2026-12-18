import { z } from 'zod';
import { usernameSchema } from './fields.ts';

export const friendRequestInputSchema = z.object({ username: usernameSchema });

export type FriendRequestInput = z.input<typeof friendRequestInputSchema>;

export const USER_SEARCH_MIN_LENGTH = 2;

/** Username prefix search; only characters a username can contain. */
export const userSearchQuerySchema = z.object({
  q: z
    .string({ error: 'REQUIRED' })
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{2,20}$/, { error: 'SEARCH_INVALID' }),
});

/** `region`: the user's team's region (e.g. a province); `country`: its top-level region. Both include sub-regions. */
export const LEADERBOARD_SCOPES = ['friends', 'team', 'region', 'country', 'global'] as const;
export type LeaderboardScope = (typeof LEADERBOARD_SCOPES)[number];

export const LEADERBOARD_WEEKS = ['current', 'previous'] as const;
export type LeaderboardWeekName = (typeof LEADERBOARD_WEEKS)[number];

export const leaderboardQuerySchema = z.object({
  scope: z.enum(LEADERBOARD_SCOPES, { error: 'SCOPE_INVALID' }),
  week: z.enum(LEADERBOARD_WEEKS, { error: 'WEEK_INVALID' }).default('current'),
});
