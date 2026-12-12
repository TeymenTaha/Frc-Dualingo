import { VALIDATION_CODES, type ValidationCode } from '@frc/shared';
import type { z } from 'zod';
import { AppError } from './errors.ts';

function toValidationCode(message: string): ValidationCode {
  return (VALIDATION_CODES as readonly string[]).includes(message) ? (message as ValidationCode) : 'REQUIRED';
}

/** Validates untrusted input; throws VALIDATION_FAILED with per-field codes. */
export function parseInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fields: Record<string, ValidationCode> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join('.') || '_';
    fields[path] ??= toValidationCode(issue.message);
  }
  throw new AppError('VALIDATION_FAILED', 'Request validation failed', fields);
}
