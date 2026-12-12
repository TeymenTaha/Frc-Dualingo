import type { FastifyInstance } from 'fastify';
import { AppError } from '../lib/errors.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence in depth: SameSite=Lax cookies plus rejecting state-changing requests
 * whose Origin header names a different site. Requests without Origin (non-browser
 * clients) are allowed because they cannot carry a victim's cookies.
 */
export function registerOriginCheck(app: FastifyInstance, allowedOrigin: string): void {
  const allowed = new URL(allowedOrigin).origin;
  app.addHook('onRequest', async (request) => {
    if (SAFE_METHODS.has(request.method)) return;
    const origin = request.headers.origin;
    if (origin !== undefined && origin !== allowed) {
      throw new AppError('FORBIDDEN', 'Cross-origin request rejected');
    }
  });
}
