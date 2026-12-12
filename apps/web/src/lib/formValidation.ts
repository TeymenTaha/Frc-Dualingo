import { VALIDATION_CODES, type ValidationCode } from '@frc/shared';
import type { z } from 'zod';

export type FieldErrors = Partial<Record<string, ValidationCode>>;

/** Client-side validation with the same shared schemas the API uses; returns the first code per field. */
export function validateForm<Schema extends z.ZodType>(
  schema: Schema,
  values: unknown,
): { data: z.output<Schema>; errors: null } | { data: null; errors: FieldErrors } {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data, errors: null };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.') || '_';
    const code = (VALIDATION_CODES as readonly string[]).includes(issue.message)
      ? (issue.message as ValidationCode)
      : 'REQUIRED';
    errors[field] ??= code;
  }
  return { data: null, errors };
}
