import type { LearnTrackDto, MeDto, PathDetailDto, SetActiveTrackInput } from '@frc/shared';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';
import { useMeMutation } from '../auth/authApi.ts';

/** Root key for all progress-dependent learning queries (invalidate after a lesson is completed). */
export const learnQueryKey = ['learn'] as const;

export function useLearnTrack(trackSlug: string) {
  return useQuery({
    queryKey: [...learnQueryKey, 'track', trackSlug],
    queryFn: () => apiRequest<LearnTrackDto>('GET', `/learn/tracks/${encodeURIComponent(trackSlug)}`),
  });
}

export function usePathDetail(pathSlug: string | null) {
  return useQuery({
    queryKey: [...learnQueryKey, 'path', pathSlug],
    queryFn: () => apiRequest<PathDetailDto>('GET', `/learn/paths/${encodeURIComponent(pathSlug ?? '')}`),
    enabled: pathSlug !== null,
  });
}

export function useSetActiveTrack() {
  return useMeMutation((input: SetActiveTrackInput) => apiRequest<MeDto>('PUT', '/me/active-track', input));
}
