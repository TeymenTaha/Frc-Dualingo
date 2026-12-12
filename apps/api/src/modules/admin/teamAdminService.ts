import {
  ADMIN_PAGE_SIZE,
  type AdminRegionDto,
  type AdminRegionListDto,
  type AdminTeamDto,
  type AdminTeamListDto,
} from '@frc/shared';
import type { z } from 'zod';
import type { regionInputSchema, adminUpdateTeamInputSchema } from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';
import { isUniqueViolation, type Db, type PrismaClient } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { recordAdminAction } from './auditLog.ts';

type TeamData = z.output<typeof adminUpdateTeamInputSchema>;
type RegionData = z.output<typeof regionInputSchema>;

const regionRef = { select: { id: true, code: true, name: true } } as const;

const teamSelect = {
  id: true,
  frcNumber: true,
  name: true,
  region: regionRef,
  _count: { select: { members: true } },
} satisfies Prisma.TeamSelect;

type TeamRow = Prisma.TeamGetPayload<{ select: typeof teamSelect }>;

function toTeamDto(row: TeamRow): AdminTeamDto {
  return { id: row.id, frcNumber: row.frcNumber, name: row.name, region: row.region, members: row._count.members };
}

export async function listTeams(db: Db, query: { q: string; page: number }): Promise<AdminTeamListDto> {
  const where: Prisma.TeamWhereInput = !query.q
    ? {}
    : /^\d{1,5}$/.test(query.q)
      ? { frcNumber: Number(query.q) }
      : { name: { contains: query.q, mode: 'insensitive' } };
  const [total, rows] = await Promise.all([
    db.team.count({ where }),
    db.team.findMany({
      where,
      select: teamSelect,
      orderBy: { frcNumber: 'asc' },
      skip: (query.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
  ]);
  return { teams: rows.map(toTeamDto), total, page: query.page, pageSize: ADMIN_PAGE_SIZE };
}

async function assertRegionExists(db: Db, regionId: string | null, field: string): Promise<void> {
  if (regionId === null) return;
  const region = await db.region.findUnique({ where: { id: regionId }, select: { id: true } });
  if (!region) throw new AppError('VALIDATION_FAILED', 'Region not found', { [field]: 'ID_INVALID' });
}

export async function updateTeam(
  prisma: PrismaClient,
  actorId: string,
  teamId: string,
  input: TeamData,
): Promise<AdminTeamDto> {
  return prisma.$transaction(async (tx) => {
    const team = await tx.team.findUnique({ where: { id: teamId }, select: { frcNumber: true } });
    if (!team) throw new AppError('NOT_FOUND', 'Team not found');
    await assertRegionExists(tx, input.regionId, 'regionId');
    const updated = await tx.team.update({
      where: { id: teamId },
      data: { name: input.name, regionId: input.regionId },
      select: teamSelect,
    });
    await recordAdminAction(tx, {
      actorId,
      action: 'team_updated',
      targetId: teamId,
      targetLabel: String(team.frcNumber),
      data: { name: updated.name, region: updated.region?.code ?? null },
    });
    return toTeamDto(updated);
  });
}

// ---------------------------------------------------------------------------
// Regions: a tree (country > region) used by teams; the basis for regional leaderboards.
// ---------------------------------------------------------------------------

const regionSelect = {
  id: true,
  code: true,
  name: true,
  parent: regionRef,
  _count: { select: { teams: true, children: true } },
} satisfies Prisma.RegionSelect;

type RegionRow = Prisma.RegionGetPayload<{ select: typeof regionSelect }>;

function toRegionDto(row: RegionRow): AdminRegionDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    parent: row.parent,
    teams: row._count.teams,
    children: row._count.children,
  };
}

export async function listRegions(db: Db): Promise<AdminRegionListDto> {
  const rows = await db.region.findMany({ select: regionSelect, orderBy: { code: 'asc' } });
  return { regions: rows.map(toRegionDto) };
}

/** A region's parent must exist and must not be the region itself or one of its descendants. */
async function assertValidParent(db: Db, regionId: string | null, parentId: string | null): Promise<void> {
  if (parentId === null) return;
  await assertRegionExists(db, parentId, 'parentId');
  let current: string | null = parentId;
  while (current !== null) {
    if (current === regionId) {
      throw new AppError('VALIDATION_FAILED', 'Region cannot be its own ancestor', {
        parentId: 'REGION_PARENT_INVALID',
      });
    }
    const parent: { parentId: string | null } | null = await db.region.findUnique({
      where: { id: current },
      select: { parentId: true },
    });
    current = parent?.parentId ?? null;
  }
}

async function withUniqueCode<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError('REGION_CODE_TAKEN', 'Region code is already used');
    throw error;
  }
}

export async function createRegion(prisma: PrismaClient, actorId: string, input: RegionData): Promise<AdminRegionDto> {
  return withUniqueCode(() =>
    prisma.$transaction(async (tx) => {
      await assertValidParent(tx, null, input.parentId);
      const row = await tx.region.create({ data: input, select: regionSelect });
      await recordAdminAction(tx, {
        actorId,
        action: 'region_created',
        targetId: row.id,
        targetLabel: row.code,
        data: { name: row.name },
      });
      return toRegionDto(row);
    }),
  );
}

export async function updateRegion(
  prisma: PrismaClient,
  actorId: string,
  regionId: string,
  input: RegionData,
): Promise<AdminRegionDto> {
  return withUniqueCode(() =>
    prisma.$transaction(async (tx) => {
      const existing = await tx.region.findUnique({ where: { id: regionId }, select: { code: true } });
      if (!existing) throw new AppError('NOT_FOUND', 'Region not found');
      await assertValidParent(tx, regionId, input.parentId);
      const row = await tx.region.update({ where: { id: regionId }, data: input, select: regionSelect });
      await recordAdminAction(tx, {
        actorId,
        action: 'region_updated',
        targetId: regionId,
        targetLabel: row.code,
        data: { previousCode: existing.code, name: row.name },
      });
      return toRegionDto(row);
    }),
  );
}

/** Only unused regions (no teams, no sub-regions) can be deleted. */
export async function deleteRegion(prisma: PrismaClient, actorId: string, regionId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const row = await tx.region.findUnique({ where: { id: regionId }, select: regionSelect });
    if (!row) throw new AppError('NOT_FOUND', 'Region not found');
    if (row._count.teams > 0 || row._count.children > 0) {
      throw new AppError('REGION_IN_USE', 'Region still has teams or sub-regions');
    }
    await tx.region.delete({ where: { id: regionId } });
    await recordAdminAction(tx, { actorId, action: 'region_deleted', targetId: regionId, targetLabel: row.code });
  });
}
