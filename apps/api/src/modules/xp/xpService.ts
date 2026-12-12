import { xpDayKey, type XpAward, type XpAwardDto } from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';

/**
 * Writes candidate awards to the ledger. The ledger's unique key (user, reason, source, day key)
 * silently drops awards whose scope was already used, so only new ones are granted and counted.
 */
export async function grantXp(
  tx: Prisma.TransactionClient,
  input: { userId: string; sourceId: string; awards: readonly XpAward[]; timeZone: string; now: Date },
): Promise<{ granted: XpAwardDto[]; totalXp: number }> {
  const granted: XpAwardDto[] = [];
  for (const award of input.awards) {
    const { count } = await tx.xpTransaction.createMany({
      data: [
        {
          userId: input.userId,
          amount: award.amount,
          reason: award.reason,
          sourceId: input.sourceId,
          dayKey: xpDayKey(award.scope, input.now, input.timeZone),
          createdAt: input.now,
        },
      ],
      skipDuplicates: true,
    });
    if (count === 1) granted.push({ reason: award.reason, amount: award.amount });
  }

  const gained = granted.reduce((sum, award) => sum + award.amount, 0);
  const stats = await tx.userStats.upsert({
    where: { userId: input.userId },
    create: { userId: input.userId, totalXp: gained },
    update: { totalXp: { increment: gained } },
    select: { totalXp: true },
  });
  return { granted, totalXp: stats.totalXp };
}
