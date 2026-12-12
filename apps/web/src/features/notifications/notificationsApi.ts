import type { NotificationListDto } from '@frc/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';

/** Root key for notification queries; invalidate after actions that can create notifications. */
export const notificationsQueryKey = ['notifications'] as const;
const unreadKey = [...notificationsQueryKey, 'unread'] as const;

/** Polled so new friend requests show up without a reload; also refetched on window focus. */
export function useUnreadCount() {
  return useQuery({
    queryKey: unreadKey,
    queryFn: () => apiRequest<{ unread: number }>('GET', '/me/notifications/unread-count'),
    refetchInterval: 60_000,
    select: (data) => data.unread,
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: [...notificationsQueryKey, 'list'],
    queryFn: () => apiRequest<NotificationListDto>('GET', '/me/notifications'),
  });
}

/** Marks everything read; the open list keeps its unread markers until the next visit. */
export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<undefined>('POST', '/me/notifications/read'),
    onSuccess: () => queryClient.setQueryData(unreadKey, { unread: 0 }),
  });
}
