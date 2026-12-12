import type { Db } from '../../lib/db.ts';

/** Teams are created on demand by number; there is no separate team creation flow. */
export async function resolveTeamId(db: Db, frcNumber: number | null): Promise<string | null> {
  if (frcNumber === null) return null;
  const team = await db.team.upsert({
    where: { frcNumber },
    create: { frcNumber },
    update: {},
    select: { id: true },
  });
  return team.id;
}
