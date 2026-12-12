import type {
  MeDto,
  PublicProfileDto,
  onboardingInputSchema,
  setActiveTrackInputSchema,
  updateSettingsInputSchema,
  updateTeamInputSchema,
  updateTracksInputSchema,
} from '@frc/shared';
import type { z } from 'zod';
import type { Db, PrismaClient } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { resolveTeamId } from '../teams/teamService.ts';
import { resolveTrackIds } from '../tracks/trackService.ts';
import { toMeDto, toPublicProfileDto, userDtoInclude } from './userMapper.ts';

export async function getMe(db: Db, userId: string): Promise<MeDto> {
  const user = await db.user.findUnique({ where: { id: userId }, include: userDtoInclude });
  if (!user) throw new AppError('UNAUTHENTICATED', 'Account no longer exists');
  return toMeDto(user);
}

export async function getPublicProfile(db: Db, username: string): Promise<PublicProfileDto> {
  const user = await db.user.findUnique({ where: { username: username.toLowerCase() }, include: userDtoInclude });
  if (!user) throw new AppError('NOT_FOUND', 'User not found');
  return toPublicProfileDto(user);
}

// Services receive input already validated by the route (see lib/validation.ts).
type OnboardingData = z.output<typeof onboardingInputSchema>;
type TrackSelectionData = z.output<typeof updateTracksInputSchema>;
type TeamData = z.output<typeof updateTeamInputSchema>;
type SettingsData = z.output<typeof updateSettingsInputSchema>;
type ActiveTrackData = z.output<typeof setActiveTrackInputSchema>;

/** Replaces the user's track selection, keeping `selectedAt` of tracks that stay selected. */
async function applyTrackSelection(
  db: Db,
  userId: string,
  selection: TrackSelectionData,
): Promise<void> {
  const ids = await resolveTrackIds(db, selection.trackSlugs, 'trackSlugs');
  const trackIds = [...ids.values()];
  await db.userTrack.deleteMany({ where: { userId, trackId: { notIn: trackIds } } });
  await db.userTrack.createMany({
    data: trackIds.map((trackId) => ({ userId, trackId })),
    skipDuplicates: true,
  });
  await db.user.update({ where: { id: userId }, data: { activeTrackId: ids.get(selection.activeTrackSlug) ?? null } });
}

export async function completeOnboarding(prisma: PrismaClient, userId: string, input: OnboardingData): Promise<MeDto> {
  await prisma.$transaction(async (tx) => {
    await applyTrackSelection(tx, userId, input);
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { onboardingCompletedAt: true } });
    await tx.user.update({
      where: { id: userId },
      data: {
        teamId: await resolveTeamId(tx, input.teamNumber),
        dailyGoalXp: input.dailyGoalXp,
        onboardingCompletedAt: user.onboardingCompletedAt ?? new Date(),
      },
    });
  });
  return getMe(prisma, userId);
}

export async function updateTracks(prisma: PrismaClient, userId: string, input: TrackSelectionData): Promise<MeDto> {
  await prisma.$transaction((tx) => applyTrackSelection(tx, userId, input));
  return getMe(prisma, userId);
}

export async function updateTeam(prisma: PrismaClient, userId: string, input: TeamData): Promise<MeDto> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { teamId: await resolveTeamId(tx, input.teamNumber) } });
  });
  return getMe(prisma, userId);
}

export async function updateSettings(prisma: PrismaClient, userId: string, input: SettingsData): Promise<MeDto> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.displayName !== undefined && { displayName: input.displayName }),
      ...(input.locale !== undefined && { locale: input.locale }),
      ...(input.timezone !== undefined && { timezone: input.timezone }),
      ...(input.dailyGoalXp !== undefined && { dailyGoalXp: input.dailyGoalXp }),
    },
  });
  return getMe(prisma, userId);
}

/** Switches the active track; it must be one of the user's selected tracks. */
export async function setActiveTrack(prisma: PrismaClient, userId: string, input: ActiveTrackData): Promise<MeDto> {
  const selected = await prisma.userTrack.findFirst({
    where: { userId, track: { slug: input.trackSlug } },
    select: { trackId: true },
  });
  if (!selected) {
    throw new AppError('VALIDATION_FAILED', 'Track is not selected', { trackSlug: 'TRACK_INVALID' });
  }
  await prisma.user.update({ where: { id: userId }, data: { activeTrackId: selected.trackId } });
  return getMe(prisma, userId);
}
