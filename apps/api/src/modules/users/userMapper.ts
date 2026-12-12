import {
  DAILY_GOAL_OPTIONS,
  DEFAULT_LOCALE,
  isLocale,
  type DailyGoalXp,
  type MeDto,
  type PublicProfileDto,
  type TeamDto,
} from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';
import { fromDbNotificationTypes } from '../notifications/notificationService.ts';
import { toTrackDto } from '../tracks/trackService.ts';

/** Relations needed to build user DTOs; use with `include`. */
export const userDtoInclude = {
  team: true,
  activeTrack: { select: { slug: true } },
  tracks: { include: { track: true }, orderBy: { track: { sortOrder: 'asc' } } },
} satisfies Prisma.UserInclude;

type UserWithRelations = Prisma.UserGetPayload<{ include: typeof userDtoInclude }>;

function toTeamDto(team: UserWithRelations['team']): TeamDto | null {
  return team ? { frcNumber: team.frcNumber, name: team.name } : null;
}

function toDailyGoal(value: number): DailyGoalXp {
  return (DAILY_GOAL_OPTIONS as readonly number[]).includes(value) ? (value as DailyGoalXp) : DAILY_GOAL_OPTIONS[1];
}

export function toMeDto(user: UserWithRelations): MeDto {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    locale: isLocale(user.locale) ? user.locale : DEFAULT_LOCALE,
    timezone: user.timezone,
    dailyGoalXp: toDailyGoal(user.dailyGoalXp),
    team: toTeamDto(user.team),
    tracks: user.tracks.map((userTrack) => toTrackDto(userTrack.track)),
    activeTrackSlug: user.activeTrack?.slug ?? null,
    onboardingCompleted: user.onboardingCompletedAt !== null,
    showOnLeaderboards: user.showOnLeaderboards,
    mutedNotifications: fromDbNotificationTypes(user.mutedNotifications),
    role: user.role === 'ADMIN' ? 'admin' : 'user',
    createdAt: user.createdAt.toISOString(),
  };
}

/** The account part of a public profile; progress fields are added by the user service. */
export function toPublicAccount(
  user: UserWithRelations,
): Pick<PublicProfileDto, 'username' | 'avatarUrl' | 'team' | 'tracks' | 'createdAt'> {
  return {
    username: user.username,
    avatarUrl: user.avatarUrl,
    team: toTeamDto(user.team),
    tracks: user.tracks.map((userTrack) => toTrackDto(userTrack.track)),
    createdAt: user.createdAt.toISOString(),
  };
}
