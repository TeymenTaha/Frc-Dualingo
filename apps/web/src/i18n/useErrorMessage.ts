import type { ValidationCode } from '@frc/shared';
import { ApiError } from '../lib/apiClient.ts';
import { useTranslation } from './useTranslation.ts';

/** Translates API errors and validation codes into user-facing messages. */
export function useErrorMessage() {
  const { t } = useTranslation();
  return {
    errorMessage: (error: unknown): string => {
      if (error instanceof ApiError) {
        return error.code === 'NETWORK_ERROR' ? t('errors.network') : t(`errors.api.${error.code}`);
      }
      return t('errors.api.INTERNAL_ERROR');
    },
    fieldMessage: (code: ValidationCode | undefined): string | undefined =>
      code ? t(`errors.validation.${code}`) : undefined,
  };
}
