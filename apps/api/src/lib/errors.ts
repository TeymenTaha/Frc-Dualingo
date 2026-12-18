import type { ApiErrorCode, ValidationCode } from '@frc/shared';

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  USERNAME_TAKEN: 409,
  TOO_MANY_REQUESTS: 429,
  LESSON_LOCKED: 403,
  LESSON_NOT_READY: 409,
  ATTEMPT_CLOSED: 409,
  ALREADY_ANSWERED: 409,
  NOTHING_TO_PRACTICE: 409,
  INVALID_ANSWER: 400,
  CANNOT_FRIEND_SELF: 400,
  ALREADY_FRIENDS: 409,
  FRIEND_REQUEST_EXISTS: 409,
  ACCOUNT_SUSPENDED: 403,
  CANNOT_MODIFY_SELF: 400,
  CANNOT_SUSPEND_ADMIN: 409,
  REGION_CODE_TAKEN: 409,
  REGION_IN_USE: 409,
  RESET_TOKEN_INVALID: 400,
  PASSWORD_RESET_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
};

/** Expected, client-facing error. Anything else is reported as INTERNAL_ERROR. */
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly statusCode: number;
  readonly fields: Record<string, ValidationCode> | undefined;

  constructor(code: ApiErrorCode, message: string, fields?: Record<string, ValidationCode>) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = STATUS_BY_CODE[code];
    this.fields = fields;
  }
}
