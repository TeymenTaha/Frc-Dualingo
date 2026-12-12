import type { AchievementListDto, DashboardDto } from '@frc/shared';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';

/** Root key for streak, goal and achievement data; invalidate after completions and concept marks. */
export const gamificationQueryKey = ['gamification'] as const;

export function useDashboard() {
  return useQuery({
    queryKey: [...gamificationQueryKey, 'dashboard'],
    queryFn: () => apiRequest<DashboardDto>('GET', '/me/dashboard'),
  });
}

export function useAchievements() {
  return useQuery({
    queryKey: [...gamificationQueryKey, 'achievements'],
    queryFn: () => apiRequest<AchievementListDto>('GET', '/me/achievements'),
  });
}
