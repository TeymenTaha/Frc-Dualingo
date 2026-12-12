import type { TrackDto } from '@frc/shared';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';

export function useTracks() {
  return useQuery({
    queryKey: ['tracks'],
    queryFn: () => apiRequest<TrackDto[]>('GET', '/tracks'),
    staleTime: Infinity,
  });
}
