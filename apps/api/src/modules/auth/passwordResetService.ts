import { createHash, randomBytes } from 'node:crypto';
import { PASSWORD_RESET_TOKEN_PATTERN, type confirmPasswordResetInputSchema } from '@frc/shared';
import type { FastifyBaseLogger } from 'fastify';
import type { z } from 'zod';
import type { PrismaClient } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import type { Mailer } from '../../lib/mailer.ts';
import { hashPassword } from './password.ts';
import { passwordResetEmail } from './passwordResetEmail.ts';

/** How long an e-mailed reset link works. */
export const PASSWORD_RESET_TTL_MINUTES = 30;

type ConfirmData = z.output<typeof confirmPasswordResetInputSchema>;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Sends a reset link when the e-mail belongs to an active account. The caller answers the same
 * way either way, and sending is not awaited, so neither the response nor its timing reveals
 * whether an account exists. A new link replaces any earlier unused one.
 */
export async function requestPasswordReset(
  prisma: PrismaClient,
  mailer: Mailer,
  options: { email: string; webOrigin: string; log: FastifyBaseLogger; now?: Date },
): Promise<void> {
  const now = options.now ?? new Date();
  const user = await prisma.user.findUnique({
    where: { email: options.email },
    select: { id: true, email: true, username: true, locale: true, suspendedAt: true },
  });
  if (!user || user.suspendedAt) return;

  const token = randomBytes(32).toString('base64url');
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MINUTES * 60_000),
      },
    }),
  ]);

  const link = `${options.webOrigin}/reset-password?token=${token}`;
  const message = passwordResetEmail({
    locale: user.locale,
    username: user.username,
    link,
    minutes: PASSWORD_RESET_TTL_MINUTES,
  });
  mailer.send({ to: user.email, ...message }).catch((error: unknown) => {
    options.log.error({ err: error, userId: user.id }, 'password reset e-mail could not be sent');
  });
}

/** Sets the new password from a valid link, uses the link up and signs out every session. */
export async function confirmPasswordReset(prisma: PrismaClient, input: ConfirmData, now = new Date()): Promise<void> {
  if (!PASSWORD_RESET_TOKEN_PATTERN.test(input.token))
    throw new AppError('RESET_TOKEN_INVALID', 'Reset link is invalid');
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(input.token) },
    select: { id: true, userId: true, expiresAt: true, usedAt: true, user: { select: { suspendedAt: true } } },
  });
  if (!record || record.usedAt || record.expiresAt <= now || record.user.suspendedAt) {
    throw new AppError('RESET_TOKEN_INVALID', 'Reset link is invalid or has expired');
  }

  const passwordHash = await hashPassword(input.newPassword);
  await prisma.$transaction(async (tx) => {
    // Claim the link first: of two concurrent requests with the same link, only one succeeds.
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: now },
    });
    if (claimed.count === 0) throw new AppError('RESET_TOKEN_INVALID', 'Reset link has already been used');
    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: record.userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId: record.userId, usedAt: null } });
  });
}
