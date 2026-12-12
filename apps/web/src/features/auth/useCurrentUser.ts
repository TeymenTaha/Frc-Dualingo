import type { MeDto } from '@frc/shared';
import { useMe } from './authApi.ts';

/** The signed-in user. Only use below `RequireAuth`, which guarantees the user is loaded. */
export function useCurrentUser(): MeDto {
  const { data } = useMe();
  if (!data) throw new Error('useCurrentUser must be used below <RequireAuth>');
  return data;
}
