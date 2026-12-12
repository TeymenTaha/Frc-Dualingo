import type {
  MeDto,
  OnboardingInput,
  PublicProfileDto,
  UpdateSettingsInput,
  UpdateTeamInput,
  UpdateTracksInput,
} from '@frc/shared';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';
import { useMeMutation } from '../auth/authApi.ts';

export function useCompleteOnboarding() {
  return useMeMutation((input: OnboardingInput) => apiRequest<MeDto>('PUT', '/me/onboarding', input));
}

export function useUpdateTracks() {
  return useMeMutation((input: UpdateTracksInput) => apiRequest<MeDto>('PUT', '/me/tracks', input));
}

export function useUpdateTeam() {
  return useMeMutation((input: UpdateTeamInput) => apiRequest<MeDto>('PUT', '/me/team', input));
}

export function useUpdateSettings() {
  return useMeMutation((input: UpdateSettingsInput) => apiRequest<MeDto>('PATCH', '/me/settings', input));
}

export function usePublicProfile(username: string) {
  return useQuery({
    queryKey: ['users', username.toLowerCase()],
    queryFn: () => apiRequest<PublicProfileDto>('GET', `/users/${encodeURIComponent(username)}`),
  });
}
