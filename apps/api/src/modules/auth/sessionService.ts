import { createHash, randomBytes } from 'node:crypto';
import type { Db } from '../../lib/db.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SessionConfig {
  ttlDays: number;
}

export interface IssuedSession {
  token: string;
  expiresAt: Date;
}

export interface ValidSession {
  userId: string;
  expiresAt: Date;
  /** True when the expiry was extended and the cookie must be re-sent. */
  renewed: boolean;
}

/** Session ids in the database are hashes, so a leaked table cannot be replayed as cookies. */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function createSession(db: Db, userId: string, config: SessionConfig): Promise<IssuedSession> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + config.ttlDays * DAY_MS);
  await db.session.create({ data: { id: hashToken(token), userId, expiresAt } });
  return { token, expiresAt };
}

/** Returns the session for a cookie token, sliding the expiry once half the lifetime has passed. */
export async function validateSession(db: Db, token: string, config: SessionConfig): Promise<ValidSession | null> {
  const id = hashToken(token);
  const session = await db.session.findUnique({ where: { id }, include: { user: { select: { suspendedAt: true } } } });
  if (!session) return null;

  const now = Date.now();
  // Suspension deletes sessions too; this also covers a session created in a race with it.
  if (session.expiresAt.getTime() <= now || session.user.suspendedAt) {
    await db.session.deleteMany({ where: { id } });
    return null;
  }

  const ttlMs = config.ttlDays * DAY_MS;
  if (session.expiresAt.getTime() - now < ttlMs / 2) {
    const expiresAt = new Date(now + ttlMs);
    await db.session.update({ where: { id }, data: { expiresAt } });
    return { userId: session.userId, expiresAt, renewed: true };
  }
  return { userId: session.userId, expiresAt: session.expiresAt, renewed: false };
}

/** Signs the user out everywhere except the session holding `keepToken`. */
export async function deleteOtherSessions(db: Db, userId: string, keepToken: string): Promise<void> {
  await db.session.deleteMany({ where: { userId, id: { not: hashToken(keepToken) } } });
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await db.session.deleteMany({ where: { id: hashToken(token) } });
}
