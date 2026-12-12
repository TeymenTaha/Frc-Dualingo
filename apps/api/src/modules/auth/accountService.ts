import type { changePasswordInputSchema, deleteAccountInputSchema } from '@frc/shared';
import type { z } from 'zod';
import type { PrismaClient } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { hashPassword, verifyPassword } from './password.ts';
import { deleteOtherSessions } from './sessionService.ts';

type ChangePasswordData = z.output<typeof changePasswordInputSchema>;
type DeleteAccountData = z.output<typeof deleteAccountInputSchema>;

/** Rejects with a field error on `field` unless `password` is the user's current password. */
async function confirmPassword(prisma: PrismaClient, userId: string, password: string, field: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user) throw new AppError('UNAUTHENTICATED', 'Account no longer exists');
  if (!(await verifyPassword(user.passwordHash, password))) {
    throw new AppError('VALIDATION_FAILED', 'Password is incorrect', { [field]: 'PASSWORD_INCORRECT' });
  }
}

/** Sets a new password and signs out every other session; the current one stays signed in. */
export async function changePassword(
  prisma: PrismaClient,
  userId: string,
  sessionToken: string,
  input: ChangePasswordData,
): Promise<void> {
  await confirmPassword(prisma, userId, input.currentPassword, 'currentPassword');
  const passwordHash = await hashPassword(input.newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { passwordHash } });
    await deleteOtherSessions(tx, userId, sessionToken);
  });
}

/**
 * Permanently deletes the account. Every user-owned row (sessions, progress, XP, friendships,
 * notifications) is removed by the database's ON DELETE CASCADE; shared content and teams stay.
 */
export async function deleteAccount(prisma: PrismaClient, userId: string, input: DeleteAccountData): Promise<void> {
  await confirmPassword(prisma, userId, input.password, 'password');
  await prisma.user.delete({ where: { id: userId } });
}
