import { useState } from 'react';
import { ApiError } from '../../lib/apiClient.ts';
import type { FieldErrors } from '../../lib/formValidation.ts';

/**
 * Field errors from client validation or from the API's VALIDATION_FAILED response,
 * plus whether a form-level error message should be shown for a failed request.
 */
export function useFormErrors() {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // A request error that is not shown next to a field. Kept apart from the mutation's own error,
  // so editing a field (which clears its error) never turns a field error into a form message.
  const [formError, setFormError] = useState<unknown>(null);
  return {
    fieldErrors,
    setFieldErrors,
    formError,
    clearFieldErrors: () => {
      setFieldErrors({});
      setFormError(null);
    },
    /** Removes one field's error, typically when the user edits that field. */
    clearFieldError: (field: string) =>
      setFieldErrors((current) => {
        if (!(field in current)) return current;
        return Object.fromEntries(Object.entries(current).filter(([key]) => key !== field));
      }),
    /**
     * Copies API field errors into state. Returns true only when every reported field is
     * rendered by the form (`visibleFields`); otherwise the error becomes `formError`.
     */
    applyApiError: (error: unknown, visibleFields: readonly string[]): boolean => {
      if (error instanceof ApiError) {
        const fields = Object.keys(error.fields);
        if (fields.length > 0 && fields.every((field) => visibleFields.includes(field))) {
          setFieldErrors(error.fields);
          return true;
        }
      }
      setFormError(error);
      return false;
    },
  };
}
