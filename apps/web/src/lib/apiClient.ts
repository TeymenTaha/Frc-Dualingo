import { API_ERROR_CODES, type ApiErrorBody, type ApiErrorCode, type ValidationCode } from '@frc/shared';

/** Error thrown for every failed API call. `code` is NETWORK_ERROR when the server was unreachable. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | 'NETWORK_ERROR';
  readonly fields: Partial<Record<string, ValidationCode>>;

  constructor(status: number, code: ApiErrorCode | 'NETWORK_ERROR', message: string, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const { error } = value as { error: unknown };
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (API_ERROR_CODES as readonly unknown[]).includes(error.code)
  );
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** JSON request to the same-origin API. Cookies carry the session. */
export async function apiRequest<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Network request failed');
  }

  if (response.status === 204) return undefined as T;

  const payload: unknown = await response.json().catch(() => null);
  if (response.ok) return payload as T;

  if (isApiErrorBody(payload)) {
    throw new ApiError(response.status, payload.error.code, payload.error.message, payload.error.fields);
  }
  throw new ApiError(response.status, 'INTERNAL_ERROR', `Request failed with status ${response.status}`);
}
