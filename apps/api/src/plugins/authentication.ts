import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Db } from '../lib/db.ts';
import { AppError } from '../lib/errors.ts';
import { SESSION_COOKIE, clearSessionCookie, setSessionCookie } from '../modules/auth/cookies.ts';
import { validateSession, type SessionConfig } from '../modules/auth/sessionService.ts';

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by `requireAuth`; null on routes that do not require authentication. */
    userId: string | null;
  }
}

export type RequireAuth = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

/** Builds the `requireAuth` preHandler that resolves the session cookie to a user id. */
export function createRequireAuth(db: Db, config: SessionConfig & { secureCookies: boolean }): RequireAuth {
  return async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    const session = token ? await validateSession(db, token, config) : null;
    if (!token || !session) {
      if (token) clearSessionCookie(reply, config.secureCookies);
      throw new AppError('UNAUTHENTICATED', 'Authentication required');
    }
    if (session.renewed) setSessionCookie(reply, token, session.expiresAt, config.secureCookies);
    request.userId = session.userId;
  };
}

export function registerAuthentication(app: FastifyInstance): void {
  app.decorateRequest('userId', null);
}

/** Narrows `request.userId` inside handlers protected by `requireAuth`. */
export function authenticatedUserId(request: FastifyRequest): string {
  if (!request.userId) throw new AppError('UNAUTHENTICATED', 'Authentication required');
  return request.userId;
}
