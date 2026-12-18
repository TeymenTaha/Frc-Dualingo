import {
  changePasswordInputSchema,
  confirmPasswordResetInputSchema,
  deleteAccountInputSchema,
  loginInputSchema,
  registerInputSchema,
  requestPasswordResetInputSchema,
} from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import type { PrismaClient } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import type { Mailer } from '../../lib/mailer.ts';
import { RateLimiter } from '../../lib/rateLimiter.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { changePassword, deleteAccount } from './accountService.ts';
import { clearSessionCookie, SESSION_COOKIE, setSessionCookie } from './cookies.ts';
import { login, register } from './authService.ts';
import { confirmPasswordReset, requestPasswordReset } from './passwordResetService.ts';
import { deleteSession, type SessionConfig } from './sessionService.ts';

const MINUTE_MS = 60_000;

export interface AuthRateLimits {
  /** Login attempts per IP + email per 15 minutes (reset after a successful login). */
  loginPer15Min: number;
  /** Registrations per IP per hour. */
  registerPerHour: number;
  /** Password confirmations (password change, account deletion) per signed-in user per 15 minutes. */
  passwordCheckPer15Min: number;
  /** Password reset requests per IP and, separately, per e-mail address per hour; also link uses per IP. */
  passwordResetPerHour: number;
}

export const DEFAULT_AUTH_RATE_LIMITS: AuthRateLimits = {
  loginPer15Min: 10,
  registerPerHour: 10,
  passwordCheckPer15Min: 10,
  passwordResetPerHour: 5,
};

export interface AuthRouteOptions {
  prisma: PrismaClient;
  session: SessionConfig;
  secureCookies: boolean;
  rateLimits: AuthRateLimits;
  requireAuth: RequireAuth;
  /** Null turns password reset off (no SMTP configured). */
  mailer: Mailer | null;
  /** Public origin of the web app, for links in e-mails. */
  webOrigin: string;
}

export function authRoutes({
  prisma,
  session,
  secureCookies,
  rateLimits,
  requireAuth,
  mailer,
  webOrigin,
}: AuthRouteOptions): FastifyPluginAsync {
  return async (app) => {
    const loginLimiter = new RateLimiter(rateLimits.loginPer15Min, 15 * MINUTE_MS);
    const registerLimiter = new RateLimiter(rateLimits.registerPerHour, 60 * MINUTE_MS);
    const passwordCheckLimiter = new RateLimiter(rateLimits.passwordCheckPer15Min, 15 * MINUTE_MS);
    const passwordResetLimiter = new RateLimiter(rateLimits.passwordResetPerHour, 60 * MINUTE_MS);

    /** Limits password guessing through a stolen session. */
    function consumePasswordCheck(userId: string): void {
      if (!passwordCheckLimiter.consume(userId)) {
        throw new AppError('TOO_MANY_REQUESTS', 'Too many password attempts');
      }
    }

    app.post('/auth/register', async (request, reply) => {
      if (!registerLimiter.consume(request.ip)) {
        throw new AppError('TOO_MANY_REQUESTS', 'Too many registration attempts');
      }
      const input = parseInput(registerInputSchema, request.body);
      const result = await register(prisma, input, session);
      setSessionCookie(reply, result.session.token, result.session.expiresAt, secureCookies);
      return reply.status(201).send(result.me);
    });

    app.post('/auth/login', async (request, reply) => {
      const input = parseInput(loginInputSchema, request.body);
      const limiterKey = `${request.ip}:${input.email}`;
      if (!loginLimiter.consume(limiterKey)) {
        throw new AppError('TOO_MANY_REQUESTS', 'Too many login attempts');
      }
      const result = await login(prisma, input, session);
      loginLimiter.reset(limiterKey);
      setSessionCookie(reply, result.session.token, result.session.expiresAt, secureCookies);
      return result.me;
    });

    app.post('/auth/logout', async (request, reply) => {
      const token = request.cookies[SESSION_COOKIE];
      if (token) await deleteSession(prisma, token);
      clearSessionCookie(reply, secureCookies);
      return reply.status(204).send();
    });

    // Answers 202 whether or not the address has an account, so it cannot be used to find accounts.
    app.post('/auth/password-reset', async (request, reply) => {
      const input = parseInput(requestPasswordResetInputSchema, request.body);
      if (!mailer) throw new AppError('PASSWORD_RESET_UNAVAILABLE', 'Password reset by e-mail is not configured');
      const byIp = passwordResetLimiter.consume(`request-ip:${request.ip}`);
      const byEmail = passwordResetLimiter.consume(`request-email:${input.email}`);
      if (!byIp || !byEmail) throw new AppError('TOO_MANY_REQUESTS', 'Too many password reset requests');
      await requestPasswordReset(prisma, mailer, { email: input.email, webOrigin, log: request.log });
      return reply.status(202).send();
    });

    app.post('/auth/password-reset/confirm', async (request, reply) => {
      if (!passwordResetLimiter.consume(`confirm-ip:${request.ip}`)) {
        throw new AppError('TOO_MANY_REQUESTS', 'Too many password reset attempts');
      }
      await confirmPasswordReset(prisma, parseInput(confirmPasswordResetInputSchema, request.body));
      return reply.status(204).send();
    });

    app.post('/me/password', { preHandler: requireAuth }, async (request, reply) => {
      const userId = authenticatedUserId(request);
      const input = parseInput(changePasswordInputSchema, request.body);
      consumePasswordCheck(userId);
      // requireAuth guarantees the cookie is present and valid.
      await changePassword(prisma, userId, request.cookies[SESSION_COOKIE] ?? '', input);
      return reply.status(204).send();
    });

    app.delete('/me', { preHandler: requireAuth }, async (request, reply) => {
      const userId = authenticatedUserId(request);
      const input = parseInput(deleteAccountInputSchema, request.body);
      consumePasswordCheck(userId);
      await deleteAccount(prisma, userId, input);
      clearSessionCookie(reply, secureCookies);
      return reply.status(204).send();
    });
  };
}
