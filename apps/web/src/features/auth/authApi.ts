import type { LoginInput, MeDto, RegisterInput } from '@frc/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest } from '../../lib/apiClient.ts';

export const meQueryKey = ['me'] as const;

/** Current user, or null when signed out. */
export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: async (): Promise<MeDto | null> => {
      try {
        return await apiRequest<MeDto>('GET', '/me');
      } catch (error) {
        if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return null;
        throw error;
      }
    },
  });
}

/** Mutation helper: every account mutation returns the updated MeDto. */
export function useMeMutation<Input>(request: (input: Input) => Promise<MeDto>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: (me) => queryClient.setQueryData(meQueryKey, me),
  });
}

export function useLogin() {
  return useMeMutation((input: LoginInput) => apiRequest<MeDto>('POST', '/auth/login', input));
}

export function useRegister() {
  return useMeMutation((input: RegisterInput) => apiRequest<MeDto>('POST', '/auth/register', input));
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<undefined>('POST', '/auth/logout'),
    onSuccess: () => {
      // Update `me` in place so mounted observers (route guards) see the sign-out;
      // `queryClient.clear()` would detach them from the cache instead.
      queryClient.setQueryData(meQueryKey, null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== meQueryKey[0] });
    },
  });
}
