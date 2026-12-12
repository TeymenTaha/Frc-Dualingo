import { useState } from 'react';
import { ApiError } from '../../lib/apiClient.ts';
import type { FieldErrors } from '../../lib/formValidation.ts';

/**
 * Field errors from client validation or from the API's VALIDATION_FAILED response,
 * plus whether a form-level error message should be shown for a failed request.
 */
export function useFormErrors() {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  return {
    fieldErrors,
    setFieldErrors,
    clearFieldErrors: () => setFieldErrors({}),
    /** Removes one field's error, typically when the user edits that field. */
    clearFieldError: (field: string) =>
      setFieldErrors((current) => {
        if (!(field in current)) return current;
        return Object.fromEntries(Object.entries(current).filter(([key]) => key !== field));
      }),
    /**
     * Copies API field errors into state. Returns true only when every reported field is
     * rendered by the form (`visibleFields`); otherwise the caller shows a form-level message.
     */
    applyApiError: (error: unknown, visibleFields: readonly string[]): boolean => {
      if (!(error instanceof ApiError)) return false;
      const fields = Object.keys(error.fields);
      if (fields.length > 0 && fields.every((field) => visibleFields.includes(field))) {
        setFieldErrors(error.fields);
        return true;
      }
      return false;
    },
  };
}
