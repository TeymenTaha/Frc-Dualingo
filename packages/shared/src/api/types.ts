import type { Locale, LocalizedText } from '../i18n/locales.ts';
import type { ConceptExample } from '../content/conceptSchema.ts';
import type { Diagram } from '../content/diagramSchema.ts';
import type { ContentSource } from '../content/lessonSchema.ts';
import type { ExerciseType, ExerciseView } from '../exercises/registry.ts';
import type { AchievementCategory } from '../gamification/achievements.ts';
import type { XpReason } from '../gamification/xpRules.ts';
import type { DailyGoalXp, ValidationCode } from '../validation/fields.ts';
import type { AdminActionName, UserRole } from '../validation/admin.ts';
import type { NotificationType } from '../validation/notifications.ts';
import type { LeaderboardScope, LeaderboardWeekName } from '../validation/social.ts';

/** Error codes returned by the API in `ApiErrorBody.error.code`. */
export const API_ERROR_CODES = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'EMAIL_TAKEN',
  'USERNAME_TAKEN',
  'INVALID_CREDENTIALS',
  'TOO_MANY_REQUESTS',
  'LESSON_LOCKED',
  'LESSON_NOT_READY',
  'ATTEMPT_CLOSED',
  'ALREADY_ANSWERED',
  'NOTHING_TO_PRACTICE',
  'INVALID_ANSWER',
  'CANNOT_FRIEND_SELF',
  'ALREADY_FRIENDS',
  'FRIEND_REQUEST_EXISTS',
  'ACCOUNT_SUSPENDED',
  'CANNOT_MODIFY_SELF',
  'CANNOT_SUSPEND_ADMIN',
  'REGION_CODE_TAKEN',
  'REGION_IN_USE',
  'RESET_TOKEN_INVALID',
  'PASSWORD_RESET_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    /** Per-field validation codes, keyed by dot-separated field path. */
    fields?: Record<string, ValidationCode>;
  };
}

export interface TrackDto {
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
}

export interface TeamDto {
  frcNumber: number;
  name: string | null;
}

/** The signed-in user's own account. Contains private fields; never returned for other users. */
export interface MeDto {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  locale: Locale;
  timezone: string;
  dailyGoalXp: DailyGoalXp;
  team: TeamDto | null;
  tracks: TrackDto[];
  activeTrackSlug: string | null;
  onboardingCompleted: boolean;
  /** Visible on team and global leaderboards. */
  showOnLeaderboards: boolean;
  mutedNotifications: NotificationType[];
  role: UserRole;
  createdAt: string;
}

/** What other signed-in users can see. Username only, never real name or email. */
export interface PublicProfileDto {
  username: string;
  avatarUrl: string | null;
  team: TeamDto | null;
  tracks: TrackDto[];
  createdAt: string;
  totalXp: number;
  /** XP in the current leaderboard week. */
  weeklyXp: number;
  streak: { current: number; longest: number };
  /** Unlocked achievements only, most recent first. */
  achievements: AchievementDto[];
  relation: FriendRelation;
}

/** How another user relates to the signed-in user. */
export type FriendRelation = 'self' | 'none' | 'friends' | 'outgoing' | 'incoming';

/** The public minimum shown wherever another user appears in a list. */
export interface UserSummaryDto {
  username: string;
  avatarUrl: string | null;
  teamNumber: number | null;
}

export interface FriendDto extends UserSummaryDto {
  weeklyXp: number;
  streak: number;
  /** When the request was accepted. */
  since: string;
}

export interface FriendRequestDto extends UserSummaryDto {
  createdAt: string;
}

export interface FriendsDto {
  friends: FriendDto[];
  incoming: FriendRequestDto[];
  outgoing: FriendRequestDto[];
}

export interface UserSearchDto {
  users: (UserSummaryDto & { relation: FriendRelation })[];
}

export interface LeaderboardEntryDto extends UserSummaryDto {
  /** Competition ranking: equal XP shares a rank (1, 1, 3). */
  rank: number;
  xp: number;
  isMe: boolean;
}

export interface LeaderboardDto {
  scope: LeaderboardScope;
  week: LeaderboardWeekName;
  startsAt: string;
  endsAt: string;
  /** The top of the board. */
  entries: LeaderboardEntryDto[];
  /** The signed-in user's row when it is not among `entries`; null otherwise. */
  me: LeaderboardEntryDto | null;
  /** Ranked users in total. */
  total: number;
  /** Why the board cannot be shown: team and regional boards need a team, regional boards its region. */
  unavailable: 'no-team' | 'no-region' | null;
  /** The region of a regional board. */
  region: { code: string; name: string } | null;
}

/** Unlock state computed by the server from the user's completions. */
export type ProgressStatus = 'locked' | 'available' | 'completed';

export interface PathPrerequisiteDto {
  slug: string;
  trackSlug: string;
  title: LocalizedText;
  completed: boolean;
}

export interface PathSummaryDto {
  slug: string;
  trackSlug: string;
  title: LocalizedText;
  description: LocalizedText;
  status: ProgressStatus;
  completedLessons: number;
  totalLessons: number;
  prerequisites: PathPrerequisiteDto[];
}

/** Learn page data for one of the user's tracks. */
export interface LearnTrackDto {
  track: TrackDto;
  paths: PathSummaryDto[];
  /** Path the Learn page opens by default: the first unfinished available path. */
  currentPathSlug: string | null;
}

export interface LessonNodeDto {
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  status: ProgressStatus;
  /** False while the lesson has only an outline; it cannot be started yet. */
  ready: boolean;
}

export interface StageDto {
  slug: string;
  title: LocalizedText;
  description: LocalizedText | null;
  status: ProgressStatus;
  lessons: LessonNodeDto[];
}

export interface PathDetailDto extends PathSummaryDto {
  stages: StageDto[];
}

/** A content image; `src` is versioned by the file's hash, so it can be cached for good. */
export interface ContentImageDto {
  src: string;
  alt: LocalizedText;
  caption: LocalizedText | null;
}

/** A teaching block, as played and as reviewed in the admin area. */
export interface TextBlockDto {
  kind: 'text';
  body: LocalizedText;
  code: string | null;
  image: ContentImageDto | null;
}

export type LessonBlockDto = TextBlockDto | { kind: 'exercise'; exercise: ExerciseView };

/** A started lesson run: teaching blocks and exercise views (no solutions). */
export interface LessonPlayDto {
  attemptId: string;
  lesson: {
    slug: string;
    title: LocalizedText;
    trackSlug: string;
    pathSlug: string;
    /** The user already completed it: this run is a review. */
    completed: boolean;
  };
  blocks: LessonBlockDto[];
}

export interface XpAwardDto {
  reason: XpReason;
  amount: number;
}

export interface StreakDto {
  /** Consecutive days with a completed lesson, ending today or yesterday. */
  current: number;
  longest: number;
  /** A lesson was completed today, so the streak is safe for today. */
  activeToday: boolean;
}

export interface DailyGoalDto {
  /** XP earned today (user's local day). */
  xp: number;
  goal: DailyGoalXp;
  reached: boolean;
}

export interface AchievementDto {
  key: string;
  category: AchievementCategory;
  title: LocalizedText;
  description: LocalizedText;
  target: number;
  /** Current progress, capped at the target. */
  progress: number;
  unlockedAt: string | null;
}

export interface LessonResultDto {
  /** Percent of exercises answered correctly on the first try. */
  score: number;
  perfect: boolean;
  firstCompletion: boolean;
  xpAwarded: XpAwardDto[];
  totalXp: number;
  streak: StreakDto;
  /** `reachedNow`: this completion is the one that reached today's goal. */
  dailyGoal: DailyGoalDto & { reachedNow: boolean };
  /** Achievements unlocked by this completion. */
  newAchievements: AchievementDto[];
}

/** A graded answer; `Result` is the lesson or practice result the final answer produces. */
export interface AnswerResultDto<Result = LessonResultDto> {
  correct: boolean;
  /** Ids of wrong parts of the answer (type-specific), for highlighting. */
  mistakes: string[];
  feedback: LocalizedText[];
  explanation: LocalizedText;
  /** Set when this answer completed the lesson or practice session. */
  result: Result | null;
}

/** Due practice for the dashboard and the Learn page. */
export interface PracticeSummaryDto {
  /** Exercises due now (mistakes included). */
  due: number;
  /** Of those, exercises answered wrongly last time. */
  mistakes: number;
  /** When the next exercise becomes due, if none is due now. */
  nextDueAt: string | null;
}

export interface PracticeBlockDto {
  kind: 'exercise';
  /** `exercise.key` is the exercise id here (practice mixes lessons, where keys repeat). */
  exercise: ExerciseView;
  lesson: { slug: string; title: LocalizedText; trackSlug: string };
}

export interface PracticePlayDto {
  sessionId: string;
  blocks: PracticeBlockDto[];
}

export interface PracticeResultDto {
  exercises: number;
  firstTryCorrect: number;
  xpAwarded: XpAwardDto[];
  totalXp: number;
  streak: StreakDto;
  dailyGoal: DailyGoalDto & { reachedNow: boolean };
  newAchievements: AchievementDto[];
  /** Exercises still due after this session. */
  remaining: number;
}

export type PracticeAnswerResultDto = AnswerResultDto<PracticeResultDto>;

/** The user's relation to a concept: marked as learned, met in a completed lesson, or neither. */
export type ConceptStatus = 'learned' | 'seen' | 'new';

export interface ConceptLessonDto {
  slug: string;
  title: LocalizedText;
  trackSlug: string;
  pathSlug: string;
  /** Whether the user can open the lesson now (track selected and lesson not locked). */
  status: ProgressStatus | 'unavailable';
}

/** List entry for the Learned Concepts page. */
export interface ConceptSummaryDto {
  slug: string;
  trackSlug: string;
  title: LocalizedText;
  summary: LocalizedText;
  status: ConceptStatus;
  /** When the user marked it as learned. */
  learnedAt: string | null;
  /** The first lesson (in curriculum order) that introduces the concept. */
  introducedIn: Omit<ConceptLessonDto, 'status'> | null;
}

/** A knowledge card. */
export interface ConceptDto extends Omit<ConceptSummaryDto, 'introducedIn'> {
  track: TrackDto;
  detail: LocalizedText;
  usage: LocalizedText;
  examples: ConceptExample[];
  diagram: Diagram | null;
  related: { slug: string; title: LocalizedText }[];
  introducedIn: ConceptLessonDto | null;
}

export interface ConceptListDto {
  concepts: ConceptSummaryDto[];
}

export interface NextLessonDto {
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  trackSlug: string;
  pathSlug: string;
  pathTitle: LocalizedText;
  /** 1-based position of the lesson's stage in the path. */
  stageNumber: number;
  /** Status of every lesson in that stage, in order; the next lesson is at `lessonIndex`. */
  stageLessons: ProgressStatus[];
  lessonIndex: number;
  pathCompletedLessons: number;
  pathTotalLessons: number;
}

/** Lesson progress across one selected track. */
export interface TrackProgressDto {
  slug: string;
  name: LocalizedText;
  completedLessons: number;
  totalLessons: number;
}

export interface DayActivityDto {
  dayKey: string;
  xp: number;
  goalReached: boolean;
}

export interface DashboardDto {
  today: DailyGoalDto;
  streak: StreakDto;
  totalXp: number;
  /** The last 7 local days, oldest first, ending today. */
  week: DayActivityDto[];
  /** Next playable lesson in the active track; null when there is none (or no active track). */
  next: NextLessonDto | null;
  /** The user's selected tracks in curriculum order. */
  tracks: TrackProgressDto[];
  achievements: {
    /** Most recently unlocked first. */
    recent: AchievementDto[];
    /** The locked achievement closest to completion. */
    next: AchievementDto | null;
    unlocked: number;
    total: number;
  };
}

export interface AchievementListDto {
  achievements: AchievementDto[];
}

/** A rank on one weekly board; null when the user was not on that board. */
export interface WeeklyRankDto {
  rank: number;
  total: number;
}

interface NotificationBase {
  id: string;
  createdAt: string;
  read: boolean;
}

export type NotificationDto = NotificationBase &
  (
    | { type: 'friend_request'; actor: UserSummaryDto }
    | { type: 'friend_accepted'; actor: UserSummaryDto }
    | { type: 'achievement'; achievement: Pick<AchievementDto, 'key' | 'category' | 'title' | 'description'> }
    | { type: 'streak_at_risk'; streak: number }
    | {
        type: 'weekly_result';
        weekStart: string;
        xp: number;
        friends: WeeklyRankDto | null;
        team: WeeklyRankDto | null;
      }
  );

export interface NotificationListDto {
  notifications: NotificationDto[];
  unread: number;
}

// ---------------------------------------------------------------------------
// Admin (role `admin` only)
// ---------------------------------------------------------------------------

export interface AdminUserSummaryDto {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  role: UserRole;
  suspendedAt: string | null;
  createdAt: string;
  team: TeamDto | null;
  totalXp: number;
  /** Last day (user's local `YYYY-MM-DD`) with XP, or null. */
  lastActiveDay: string | null;
}

export interface AdminUserListDto {
  users: AdminUserSummaryDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminAuditEntryDto {
  id: string;
  action: AdminActionName;
  /** Null for command-line changes or when the admin account was deleted. */
  actorUsername: string | null;
  targetId: string;
  targetLabel: string;
  data: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface AdminUserDetailDto extends AdminUserSummaryDto {
  tracks: TrackDto[];
  completedLessons: number;
  learnedConcepts: number;
  activeSessions: number;
  /** Latest admin changes to this user, newest first. */
  audit: AdminAuditEntryDto[];
}

export interface AdminAuditListDto {
  entries: AdminAuditEntryDto[];
}

/** One UTC day in the admin overview series. */
export interface AdminDayStatDto {
  /** `YYYY-MM-DD` (UTC). */
  day: string;
  /** Distinct users who earned XP. */
  activeUsers: number;
  xp: number;
  signups: number;
  lessonsCompleted: number;
}

export interface AdminOverviewDto {
  users: { total: number; onboarded: number; admins: number; suspended: number; newLast7Days: number };
  /** Distinct users with XP since the start of the UTC day, and in the last 7 and 30 UTC days. */
  activeUsers: { today: number; last7Days: number; last30Days: number };
  last7Days: { xp: number; lessonsCompleted: number };
  /** The last 14 UTC days, oldest first. */
  daily: AdminDayStatDto[];
}

export interface AdminLessonStatsDto {
  /** Users who started the lesson at least once. */
  starters: number;
  /** Users who completed it at least once. */
  completers: number;
  /** Average of each completer's best score (0-100), or null without completions. */
  averageBestScore: number | null;
}

export interface AdminContentLessonDto extends AdminLessonStatsDto {
  slug: string;
  title: LocalizedText;
  archived: boolean;
  hasBody: boolean;
  exercises: number;
}

export interface AdminContentStageDto {
  slug: string;
  title: LocalizedText;
  archived: boolean;
  lessons: AdminContentLessonDto[];
}

export interface AdminContentPathDto {
  slug: string;
  title: LocalizedText;
  archived: boolean;
  stages: AdminContentStageDto[];
}

export interface AdminContentTrackDto {
  slug: string;
  name: LocalizedText;
  paths: AdminContentPathDto[];
}

export interface AdminContentDto {
  tracks: AdminContentTrackDto[];
}

export interface AdminExerciseStatsDto {
  key: string;
  type: ExerciseType;
  prompt: LocalizedText;
  explanation: LocalizedText;
  /** Lesson attempts that answered this exercise. */
  attempts: number;
  /** All submitted answers, retries included. */
  answers: number;
  /** Share (0-1) of attempts whose first answer was correct, or null without attempts. */
  firstTryCorrectRate: number | null;
}

export type AdminLessonBlockDto = TextBlockDto | { kind: 'exercise'; exercise: AdminExerciseStatsDto };

export interface AdminLessonDto {
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  trackName: LocalizedText;
  pathTitle: LocalizedText;
  stageTitle: LocalizedText;
  archived: boolean;
  stats: AdminLessonStatsDto;
  blocks: AdminLessonBlockDto[];
  concepts: { slug: string; title: LocalizedText }[];
  sources: ContentSource[];
}

/** What the lesson editor can reference: tracks, concepts (from the last import) and media files. */
export interface AdminEditorContextDto {
  tracks: { slug: string; name: LocalizedText }[];
  concepts: { slug: string; title: LocalizedText }[];
  media: { file: string; url: string }[];
}

/** A lesson file as stored under content/, unparsed (null when it is not valid JSON). */
export interface AdminLessonSourceDto {
  slug: string;
  track: string;
  file: unknown;
}

/** Result of checking a lesson draft; `path` and `text` are set only when there are no problems. */
export interface AdminLessonExportDto {
  problems: string[];
  path: string | null;
  text: string | null;
}

export interface AdminRegionRefDto {
  id: string;
  code: string;
  name: string;
}

export interface AdminRegionDto extends AdminRegionRefDto {
  parent: AdminRegionRefDto | null;
  teams: number;
  children: number;
}

export interface AdminRegionListDto {
  regions: AdminRegionDto[];
}

export interface AdminTeamDto {
  id: string;
  frcNumber: number;
  name: string | null;
  region: AdminRegionRefDto | null;
  members: number;
}

export interface AdminTeamListDto {
  teams: AdminTeamDto[];
  total: number;
  page: number;
  pageSize: number;
}
