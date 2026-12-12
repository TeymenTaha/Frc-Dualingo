import {
  userSearchQuerySchema,
  type FriendRelation,
  type FriendsDto,
  type LeaderboardDto,
  type LeaderboardScope,
  type LeaderboardWeekName,
  type UserSearchDto,
} from '@frc/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';
import { notificationsQueryKey } from '../notifications/notificationsApi.ts';

/** Root key for friends, search and leaderboards; invalidate after XP changes and friend actions. */
export const socialQueryKey = ['social'] as const;

export function useFriends() {
  return useQuery({
    queryKey: [...socialQueryKey, 'friends'],
    queryFn: () => apiRequest<FriendsDto>('GET', '/me/friends'),
  });
}

/** Searches once the query is a valid username prefix; keeps the last results while typing. */
export function useUserSearch(query: string) {
  const parsed = userSearchQuerySchema.safeParse({ q: query });
  const q = parsed.success ? parsed.data.q : null;
  return useQuery({
    queryKey: [...socialQueryKey, 'search', q],
    queryFn: () => apiRequest<UserSearchDto>('GET', `/users?q=${encodeURIComponent(q ?? '')}`),
    enabled: q !== null,
    placeholderData: keepPreviousData,
  });
}

export function useLeaderboard(scope: LeaderboardScope, week: LeaderboardWeekName) {
  return useQuery({
    queryKey: [...socialQueryKey, 'leaderboard', scope, week],
    queryFn: () => apiRequest<LeaderboardDto>('GET', `/leaderboards?scope=${scope}&week=${week}`),
    placeholderData: keepPreviousData,
  });
}

export type FriendAction = 'request' | 'accept' | 'remove';

/** One mutation for every friend action, so a row can show a single pending state. */
export function useFriendAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, username }: { action: FriendAction; username: string }) => {
      const name = encodeURIComponent(username);
      switch (action) {
        case 'request':
          return apiRequest<{ relation: FriendRelation }>('POST', '/me/friends/requests', { username });
        case 'accept':
          return apiRequest<{ relation: FriendRelation }>('POST', `/me/friends/requests/${name}/accept`);
        case 'remove':
          return apiRequest<undefined>('DELETE', `/me/friends/${name}`);
      }
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: socialQueryKey }),
        // Public profiles show the relation too.
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        // Accepting or declining clears the matching request notification.
        queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
      ]),
  });
}
