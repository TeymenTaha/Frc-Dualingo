import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { AppError } from '../lib/errors.ts';
import { RateLimiter } from '../lib/rateLimiter.ts';
import { SESSION_COOKIE } from '../modules/auth/cookies.ts';

export interface RequestRateLimits {
  /** Requests per minute from one IP address. High, because a whole team may share one school network. */
  perIpPerMinute: number;
  /** Requests per minute with one session cookie. */
  perSessionPerMinute: number;
}

export const DEFAULT_REQUEST_RATE_LIMITS: RequestRateLimits = { perIpPerMinute: 1200, perSessionPerMinute: 300 };

const MINUTE_MS = 60_000;

/**
 * API-wide flood protection on top of the stricter auth limits. Every request counts against its
 * IP; requests with a session cookie also count against that session (keyed by the cookie's hash,
 * so tokens are not kept in memory). Made-up cookies cannot escape the IP limit.
 * Register inside the /api scope so cookies are already parsed.
 */
export function registerRequestRateLimit(app: FastifyInstance, limits: RequestRateLimits): void {
  const ipLimiter = new RateLimiter(limits.perIpPerMinute, MINUTE_MS);
  const sessionLimiter = new RateLimiter(limits.perSessionPerMinute, MINUTE_MS);
  app.addHook('onRequest', async (request) => {
    if (request.url === '/api/health') return;
    const token = request.cookies[SESSION_COOKIE];
    const sessionOk = token ? sessionLimiter.consume(createHash('sha256').update(token).digest('hex')) : true;
    if (!ipLimiter.consume(request.ip) || !sessionOk) {
      throw new AppError('TOO_MANY_REQUESTS', 'Too many requests');
    }
  });
}
