import type {
  ChangePasswordInput,
  ConfirmPasswordResetInput,
  DeleteAccountInput,
  LoginInput,
  MeDto,
  RegisterInput,
  RequestPasswordResetInput,
} from '@frc/shared';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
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

/** Forgets the signed-in user and every cached query after the server ended the session. */
function forgetSession(queryClient: QueryClient): void {
  // Update `me` in place so mounted observers (route guards) see the sign-out;
  // `queryClient.clear()` would detach them from the cache instead.
  queryClient.setQueryData(meQueryKey, null);
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== meQueryKey[0] });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<undefined>('POST', '/auth/logout'),
    onSuccess: () => forgetSession(queryClient),
  });
}

/** Changes the password; other devices are signed out, this one stays signed in. */
export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => apiRequest<undefined>('POST', '/me/password', input),
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DeleteAccountInput) => apiRequest<undefined>('DELETE', '/me', input),
    onSuccess: () => forgetSession(queryClient),
  });
}

/** Asks for a reset link; the server answers the same whether or not the address has an account. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (input: RequestPasswordResetInput) => apiRequest<undefined>('POST', '/auth/password-reset', input),
  });
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: (input: ConfirmPasswordResetInput) => apiRequest<undefined>('POST', '/auth/password-reset/confirm', input),
  });
}
