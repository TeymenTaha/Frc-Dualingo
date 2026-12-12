import type { AdminAuditListDto, AdminUserDetailDto, AdminUserListDto } from '@frc/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';

/** Root key for every admin query. */
export const adminQueryKey = ['admin'] as const;

export function useAdminUsers(q: string, page: number) {
  return useQuery({
    queryKey: [...adminQueryKey, 'users', q, page],
    queryFn: () => apiRequest<AdminUserListDto>('GET', `/admin/users?q=${encodeURIComponent(q)}&page=${page}`),
    placeholderData: keepPreviousData,
  });
}

const userKey = (id: string) => [...adminQueryKey, 'user', id] as const;

export function useAdminUser(id: string) {
  return useQuery({
    queryKey: userKey(id),
    queryFn: () => apiRequest<AdminUserDetailDto>('GET', `/admin/users/${id}`),
  });
}

export function useAdminAudit() {
  return useQuery({
    queryKey: [...adminQueryKey, 'audit'],
    queryFn: () => apiRequest<AdminAuditListDto>('GET', '/admin/audit'),
  });
}

export type AdminUserAction = 'makeAdmin' | 'removeAdmin' | 'suspend' | 'unsuspend' | 'revokeSessions';

function runAction(id: string, action: AdminUserAction): Promise<AdminUserDetailDto> {
  const base = `/admin/users/${id}`;
  switch (action) {
    case 'makeAdmin':
      return apiRequest('PUT', `${base}/role`, { role: 'admin' });
    case 'removeAdmin':
      return apiRequest('PUT', `${base}/role`, { role: 'user' });
    case 'suspend':
      return apiRequest('POST', `${base}/suspension`);
    case 'unsuspend':
      return apiRequest('DELETE', `${base}/suspension`);
    case 'revokeSessions':
      return apiRequest('POST', `${base}/sessions/revoke`);
  }
}

/** Every action returns the updated user; lists and the audit log are refetched. */
export function useAdminUserAction(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: AdminUserAction) => runAction(id, action),
    onSuccess: (user) => {
      queryClient.setQueryData(userKey(id), user);
      void queryClient.invalidateQueries({ queryKey: [...adminQueryKey, 'users'] });
      void queryClient.invalidateQueries({ queryKey: [...adminQueryKey, 'audit'] });
    },
  });
}
