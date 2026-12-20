import type { DashboardDto, TrackProgressDto } from '@frc/shared';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { InlineMarkdown } from '../../components/content/Markdown.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { AchievementBadge } from '../gamification/AchievementBadge.tsx';
import { useDashboard } from '../gamification/gamificationApi.ts';
import { PracticeCard } from '../practice/PracticeCard.tsx';
import { trackAccent } from '../tracks/trackAccent.ts';
import styles from './DashboardPage.module.css';
import { StageRoute } from './StageRoute.tsx';
import { WeekChart } from './WeekChart.tsx';

/** Dashboard: / */
export function DashboardPage() {
  const { t } = useTranslation();
  const dashboard = useDashboard();
  if (dashboard.isPending) return <Spinner label={t('common.loading')} />;
  if (dashboard.isError) return <LoadError error={dashboard.error} onRetry={() => void dashboard.refetch()} />;
  const data = dashboard.data;
  return (
    <div className={styles.page}>
      <DashboardHeader data={data} />
      <ContinueCard next={data.next} tracks={data.tracks} />
      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="week-title">
          <div className={styles.cardHeader}>
            <h2 id="week-title" className={styles.cardTitle}>
              {t('gamification.weekTitle')}
            </h2>
            <span className={styles.meta}>{t('gamification.weekMeta', { goal: data.today.goal })}</span>
          </div>
          <WeekChart week={data.week} goal={data.today.goal} />
        </section>
        <TracksCard tracks={data.tracks} />
      </div>
      <AchievementsSection achievements={data.achievements} />
    </div>
  );
}

/** "Good morning" etc. by the hour in the user's own time zone. */
function greetingKey(timeZone: string) {
  const hour = Number(new Intl.DateTimeFormat('en', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(new Date()));
  if (hour >= 5 && hour < 12) return 'gamification.greetingMorning';
  if (hour >= 12 && hour < 18) return 'gamification.greetingAfternoon';
  return 'gamification.greetingEvening';
}

function DashboardHeader({ data }: { data: DashboardDto }) {
  const { t, locale } = useTranslation();
  const me = useCurrentUser();
  const streakNote = data.streak.activeToday
    ? t('gamification.streakSafe')
    : data.streak.current > 0
      ? t('gamification.streakAtRisk')
      : t('gamification.streakStart');
  return (
    <header className={styles.header}>
      <div className={styles.intro}>
        <p className={styles.eyebrow}>
          {me.team ? t('gamification.frcTeamContext', { number: me.team.frcNumber }) : t('gamification.frcContext')}
        </p>
        <h1 className={styles.greeting}>{t(greetingKey(me.timezone), { name: me.displayName ?? me.username })}</h1>
        <p className={styles.note}>{streakNote}</p>
      </div>
      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>{t('gamification.streak')}</dt>
          <dd className={styles.statValue}>{t('gamification.days', { count: data.streak.current })}</dd>
        </div>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>{t('gamification.dailyGoal')}</dt>
          <dd className={styles.statValue}>
            {data.today.xp}
            <span className={styles.statMuted}>/{data.today.goal} XP</span>
          </dd>
          <dd className={styles.goalBar}>
            <span
              className={styles.goalFill}
              data-reached={data.today.reached || undefined}
              style={{ width: `${Math.min(100, (data.today.xp / data.today.goal) * 100)}%` }}
            />
            <span className="visually-hidden">
              {data.today.reached
                ? t('gamification.goalReached')
                : t('gamification.goalLeft', { xp: data.today.goal - data.today.xp })}
            </span>
          </dd>
        </div>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>{t('gamification.totalXp')}</dt>
          <dd className={styles.statValue}>{data.totalXp.toLocaleString(locale)}</dd>
        </div>
      </dl>
    </header>
  );
}

function ContinueCard({ next, tracks }: { next: DashboardDto['next']; tracks: TrackProgressDto[] }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  if (!next) {
    return (
      <section className={`${styles.card} ${styles.continue}`} aria-labelledby="continue-title">
        <div className={styles.continueBody}>
          <h2 id="continue-title" className={styles.continueTitle}>
            {t('gamification.noNextTitle')}
          </h2>
          <p className={styles.description}>{t('gamification.noNextBody')}</p>
          <div className={styles.actions}>
            <Link to="/learn" className={styles.cta}>
              {t('gamification.openLearn')}
            </Link>
          </div>
        </div>
      </section>
    );
  }
  const track = tracks.find((entry) => entry.slug === next.trackSlug);
  return (
    <section
      className={`${styles.card} ${styles.continue}`}
      style={{ '--track-color': trackAccent(next.trackSlug) } as CSSProperties}
      aria-labelledby="continue-title"
    >
      <div className={styles.continueBody}>
        <p className={styles.context}>
          {track && (
            <span className={styles.trackChip}>
              <span className={styles.trackSwatch} aria-hidden="true" />
              {localized(track.name)}
            </span>
          )}
          <span>
            {t('gamification.continueKicker')} · {localized(next.pathTitle)}
          </span>
        </p>
        <h2 id="continue-title" className={styles.continueTitle}>
          <InlineMarkdown source={localized(next.title)} />
        </h2>
        <p className={styles.description}>
          <InlineMarkdown source={localized(next.description)} />
        </p>
        <div className={styles.actions}>
          <Link to={`/lesson/${next.slug}`} className={styles.cta}>
            {t('gamification.continue')}
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </Link>
          <span className={styles.meta}>
            {t('gamification.pathLessonCount', { completed: next.pathCompletedLessons, total: next.pathTotalLessons })}
          </span>
        </div>
      </div>
      <div className={styles.continueMap}>
        <StageRoute
          lessons={next.stageLessons}
          current={next.lessonIndex}
          label={t('gamification.stageLessonMap', {
            stage: next.stageNumber,
            done: next.stageLessons.filter((status) => status === 'completed').length,
            total: next.stageLessons.length,
          })}
        />
        <span className={styles.meta}>
          {t('gamification.stageLessonPosition', {
            stage: next.stageNumber,
            lesson: next.lessonIndex + 1,
            total: next.stageLessons.length,
          })}
        </span>
      </div>
    </section>
  );
}

function TracksCard({ tracks }: { tracks: TrackProgressDto[] }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  return (
    <section className={styles.card} aria-labelledby="tracks-title">
      <div className={styles.cardHeader}>
        <h2 id="tracks-title" className={styles.cardTitle}>
          {t('gamification.tracksTitle')}
        </h2>
        <span className={styles.meta}>{t('gamification.tracksCount', { count: tracks.length })}</span>
      </div>
      <ul className={styles.tracks}>
        {tracks.map((track) => {
          const name = localized(track.name);
          const percent = track.totalLessons > 0 ? Math.round((track.completedLessons / track.totalLessons) * 100) : 0;
          return (
            <li key={track.slug} className={styles.trackRow}>
              <Link to={`/learn/${track.slug}`} className={styles.trackName}>
                {name}
              </Link>
              <span
                className={styles.trackBar}
                role="img"
                aria-label={t('gamification.trackProgress', {
                  track: name,
                  completed: track.completedLessons,
                  total: track.totalLessons,
                })}
              >
                <span className={styles.trackFill} style={{ width: `${percent}%`, background: trackAccent(track.slug) }} />
              </span>
              <span className={styles.trackPercent} aria-hidden="true">
                %{percent}
              </span>
            </li>
          );
        })}
      </ul>
      <PracticeCard className={styles.practice} />
    </section>
  );
}

function AchievementsSection({ achievements }: { achievements: DashboardDto['achievements'] }) {
  const { t } = useTranslation();
  return (
    <Section title={t('gamification.achievements')}>
      <p className={styles.muted}>
        {t('gamification.unlockedCount', { unlocked: achievements.unlocked, total: achievements.total })}
      </p>
      <div className={styles.achievements}>
        {achievements.next && (
          <div className={styles.block}>
            <h3 className={styles.subheading}>{t('gamification.nextAchievement')}</h3>
            <AchievementBadge achievement={achievements.next} />
          </div>
        )}
        {achievements.recent.length > 0 && (
          <div className={styles.block}>
            <h3 className={styles.subheading}>{t('gamification.recentAchievements')}</h3>
            <ul className={styles.badges}>
              {achievements.recent.map((achievement) => (
                <li key={achievement.key}>
                  <AchievementBadge achievement={achievement} compact />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <Link to="/profile#achievements" className={styles.link}>
        {t('gamification.allAchievements')}
      </Link>
    </Section>
  );
}
