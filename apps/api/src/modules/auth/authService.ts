import type { MeDto, loginInputSchema, registerInputSchema } from '@frc/shared';
import type { z } from 'zod';
import { isUniqueViolation, type PrismaClient } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { getMe } from '../users/userService.ts';
import { hashPassword, verifyAgainstDummy, verifyPassword } from './password.ts';
import { createSession, type IssuedSession, type SessionConfig } from './sessionService.ts';

type RegisterData = z.output<typeof registerInputSchema>;
type LoginData = z.output<typeof loginInputSchema>;

export interface AuthResult {
  me: MeDto;
  session: IssuedSession;
}

async function assertAvailable(prisma: PrismaClient, email: string, username: string): Promise<void> {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true },
  });
  if (!existing) return;
  if (existing.email === email) throw new AppError('EMAIL_TAKEN', 'Email is already registered');
  throw new AppError('USERNAME_TAKEN', 'Username is already taken');
}

export async function register(prisma: PrismaClient, input: RegisterData, config: SessionConfig): Promise<AuthResult> {
  await assertAvailable(prisma, input.email, input.username);
  const passwordHash = await hashPassword(input.password);
  let userId: string;
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        username: input.username,
        passwordHash,
        locale: input.locale,
        timezone: input.timezone,
      },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    // Lost a race with a concurrent registration: report which field collided.
    if (isUniqueViolation(error)) await assertAvailable(prisma, input.email, input.username);
    throw error;
  }
  const session = await createSession(prisma, userId, config);
  return { me: await getMe(prisma, userId), session };
}

export async function login(prisma: PrismaClient, input: LoginData, config: SessionConfig): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, passwordHash: true, suspendedAt: true },
  });
  if (!user) {
    await verifyAgainstDummy(input.password);
    throw new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  if (!(await verifyPassword(user.passwordHash, input.password))) {
    throw new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  // Checked after the password, so the suspension is only revealed to the account holder.
  if (user.suspendedAt) throw new AppError('ACCOUNT_SUSPENDED', 'This account is suspended');
  const session = await createSession(prisma, user.id, config);
  return { me: await getMe(prisma, user.id), session };
}
