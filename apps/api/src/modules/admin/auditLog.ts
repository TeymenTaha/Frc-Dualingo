import type { AdminActionName, AdminAuditEntryDto } from '@frc/shared';
import type { AdminAction, Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';

export type AuditData = Record<string, string | number | boolean | null>;

export interface AuditRecord {
  /** Null for changes made from the command line. */
  actorId: string | null;
  action: AdminActionName;
  targetId: string;
  targetLabel: string;
  data?: AuditData;
}

const toDbAction = (action: AdminActionName) => action.toUpperCase() as AdminAction;
const fromDbAction = (action: AdminAction) => action.toLowerCase() as AdminActionName;

/** Records an admin change. Call it in the same transaction as the change itself. */
export async function recordAdminAction(db: Db, record: AuditRecord): Promise<void> {
  await db.adminAuditEntry.create({
    data: {
      actorId: record.actorId,
      action: toDbAction(record.action),
      targetId: record.targetId,
      targetLabel: record.targetLabel,
      data: record.data ?? {},
    },
  });
}

const auditInclude = { actor: { select: { username: true } } } satisfies Prisma.AdminAuditEntryInclude;

type AuditRow = Prisma.AdminAuditEntryGetPayload<{ include: typeof auditInclude }>;

function toAuditDto(row: AuditRow): AdminAuditEntryDto {
  return {
    id: row.id,
    action: fromDbAction(row.action),
    actorUsername: row.actor?.username ?? null,
    targetId: row.targetId,
    targetLabel: row.targetLabel,
    data: (row.data ?? {}) as AuditData,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Newest entries first, optionally only those about one target. */
export async function listAuditEntries(
  db: Db,
  options: { targetId?: string; limit: number },
): Promise<AdminAuditEntryDto[]> {
  const rows = await db.adminAuditEntry.findMany({
    where: options.targetId ? { targetId: options.targetId } : {},
    include: auditInclude,
    orderBy: { createdAt: 'desc' },
    take: options.limit,
  });
  return rows.map(toAuditDto);
}
