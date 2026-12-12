/**
 * Admin role CLI (the first admin cannot be appointed from the web app).
 *   node src/scripts/admin.ts grant <username>
 *   node src/scripts/admin.ts revoke <username>
 * Changes are written to the audit log without an actor.
 */
import { usernameSchema } from '@frc/shared';
import { loadEnv } from '../config/env.ts';
import { createPrismaClient } from '../lib/db.ts';
import { setUserRole } from '../modules/admin/adminUserService.ts';

async function main(command: string | undefined, rawUsername: string | undefined): Promise<void> {
  if ((command !== 'grant' && command !== 'revoke') || !rawUsername) {
    throw new Error('Usage: admin.ts <grant|revoke> <username>');
  }
  const username = usernameSchema.parse(rawUsername);
  const prisma = createPrismaClient(loadEnv().DATABASE_URL);
  try {
    const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
    if (!user) throw new Error(`No user named "${username}".`);
    const detail = await setUserRole(prisma, null, user.id, command === 'grant' ? 'admin' : 'user');
    console.log(`@${detail.username} is now ${detail.role}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main(process.argv[2], process.argv[3]).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
