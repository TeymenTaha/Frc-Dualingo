import type {
  AdminAuditListDto,
  AdminRegionDto,
  AdminRegionListDto,
  AdminTeamDto,
  AdminTeamListDto,
  AdminUpdateTeamInput,
  RegionInput,
  AdminContentDto,
  AdminLessonDto,
  AdminOverviewDto,
  AdminUserDetailDto,
  AdminUserListDto,
} from '@frc/shared';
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

export function useAdminOverview() {
  return useQuery({
    queryKey: [...adminQueryKey, 'overview'],
    queryFn: () => apiRequest<AdminOverviewDto>('GET', '/admin/overview'),
  });
}

export function useAdminContent() {
  return useQuery({
    queryKey: [...adminQueryKey, 'content'],
    queryFn: () => apiRequest<AdminContentDto>('GET', '/admin/content'),
  });
}

export function useAdminLesson(slug: string) {
  return useQuery({
    queryKey: [...adminQueryKey, 'lesson', slug],
    queryFn: () => apiRequest<AdminLessonDto>('GET', `/admin/content/lessons/${encodeURIComponent(slug)}`),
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

export function useAdminTeams(q: string, page: number) {
  return useQuery({
    queryKey: [...adminQueryKey, 'teams', q, page],
    queryFn: () => apiRequest<AdminTeamListDto>('GET', `/admin/teams?q=${encodeURIComponent(q)}&page=${page}`),
    placeholderData: keepPreviousData,
  });
}

export function useAdminRegions() {
  return useQuery({
    queryKey: [...adminQueryKey, 'regions'],
    queryFn: () => apiRequest<AdminRegionListDto>('GET', '/admin/regions'),
  });
}

/** Team and region changes affect both lists (team counts, region names) and the audit log. */
function useTeamsInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    for (const part of ['teams', 'regions', 'audit']) {
      void queryClient.invalidateQueries({ queryKey: [...adminQueryKey, part] });
    }
  };
}

export function useUpdateTeam() {
  const invalidate = useTeamsInvalidation();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AdminUpdateTeamInput }) =>
      apiRequest<AdminTeamDto>('PUT', `/admin/teams/${id}`, input),
    onSuccess: invalidate,
  });
}

/** Creates a region, or updates it when `id` is given. */
export function useSaveRegion() {
  const invalidate = useTeamsInvalidation();
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: RegionInput }) =>
      id
        ? apiRequest<AdminRegionDto>('PUT', `/admin/regions/${id}`, input)
        : apiRequest<AdminRegionDto>('POST', '/admin/regions', input),
    onSuccess: invalidate,
  });
}

export function useDeleteRegion() {
  const invalidate = useTeamsInvalidation();
  return useMutation({
    mutationFn: (id: string) => apiRequest<undefined>('DELETE', `/admin/regions/${id}`),
    onSuccess: invalidate,
  });
}
