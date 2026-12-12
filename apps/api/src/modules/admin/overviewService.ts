import type { AdminDayStatDto, AdminOverviewDto } from '@frc/shared';
import { Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const SERIES_DAYS = 14;

/** Start of the UTC day `daysAgo` days before `now`. */
function utcDayStart(now: Date, daysAgo: number): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - daysAgo * DAY_MS);
}

const dayKey = (date: Date) => date.toISOString().slice(0, 10);

async function distinctXpUsers(db: Db, since: Date): Promise<number> {
  const [row] = await db.$queryRaw<{ count: number }[]>(
    Prisma.sql`SELECT count(DISTINCT "userId")::int AS count FROM xp_transactions WHERE "createdAt" >= ${since}`,
  );
  return row?.count ?? 0;
}

interface DayRow {
  day: string;
  value: number;
  users?: number;
}

/**
 * Platform totals and a 14-day series. All windows are UTC days: users live in different time
 * zones, so one shared calendar keeps the numbers comparable.
 */
export async function getOverview(db: Db, now = new Date()): Promise<AdminOverviewDto> {
  const today = utcDayStart(now, 0);
  const seriesStart = utcDayStart(now, SERIES_DAYS - 1);
  const weekStart = utcDayStart(now, 6);

  const [
    total,
    onboarded,
    admins,
    suspended,
    newLast7Days,
    activeToday,
    active7,
    active30,
    xpDays,
    signupDays,
    lessonDays,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { onboardingCompletedAt: { not: null } } }),
    db.user.count({ where: { role: 'ADMIN' } }),
    db.user.count({ where: { suspendedAt: { not: null } } }),
    db.user.count({ where: { createdAt: { gte: weekStart } } }),
    distinctXpUsers(db, today),
    distinctXpUsers(db, weekStart),
    distinctXpUsers(db, utcDayStart(now, 29)),
    db.$queryRaw<DayRow[]>(Prisma.sql`
        SELECT to_char("createdAt", 'YYYY-MM-DD') AS day, sum(amount)::int AS value, count(DISTINCT "userId")::int AS users
        FROM xp_transactions WHERE "createdAt" >= ${seriesStart} GROUP BY 1`),
    db.$queryRaw<DayRow[]>(Prisma.sql`
        SELECT to_char("createdAt", 'YYYY-MM-DD') AS day, count(*)::int AS value
        FROM users WHERE "createdAt" >= ${seriesStart} GROUP BY 1`),
    db.$queryRaw<DayRow[]>(Prisma.sql`
        SELECT to_char("completedAt", 'YYYY-MM-DD') AS day, count(*)::int AS value
        FROM lesson_attempts WHERE "completedAt" >= ${seriesStart} GROUP BY 1`),
  ]);

  const byDay = (rows: DayRow[]) => new Map(rows.map((row) => [row.day, row]));
  const xp = byDay(xpDays);
  const signups = byDay(signupDays);
  const lessons = byDay(lessonDays);
  const daily: AdminDayStatDto[] = Array.from({ length: SERIES_DAYS }, (_, index) => {
    const day = dayKey(utcDayStart(now, SERIES_DAYS - 1 - index));
    return {
      day,
      activeUsers: xp.get(day)?.users ?? 0,
      xp: xp.get(day)?.value ?? 0,
      signups: signups.get(day)?.value ?? 0,
      lessonsCompleted: lessons.get(day)?.value ?? 0,
    };
  });
  const lastWeek = daily.slice(-7);

  return {
    users: { total, onboarded, admins, suspended, newLast7Days },
    activeUsers: { today: activeToday, last7Days: active7, last30Days: active30 },
    last7Days: {
      xp: lastWeek.reduce((sum, day) => sum + day.xp, 0),
      lessonsCompleted: lastWeek.reduce((sum, day) => sum + day.lessonsCompleted, 0),
    },
    daily,
  };
}
