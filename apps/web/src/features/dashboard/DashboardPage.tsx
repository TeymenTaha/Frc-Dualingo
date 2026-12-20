import type { DashboardDto } from '@frc/shared';
import { Link } from 'react-router';
import { InlineMarkdown } from '../../components/content/Markdown.tsx';
import { BoltIcon, FlameIcon, TargetIcon } from '../../components/icons/GamificationIcons.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { PageHeader } from '../../components/ui/PageHeader.tsx';
import { ProgressBar } from '../../components/ui/ProgressBar.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { AchievementBadge } from '../gamification/AchievementBadge.tsx';
import { useDashboard } from '../gamification/gamificationApi.ts';
import { PracticeCard } from '../practice/PracticeCard.tsx';
import { trackAccent } from '../tracks/trackAccent.ts';
import styles from './DashboardPage.module.css';
import { WeekChart } from './WeekChart.tsx';

/** Dashboard: / */
export function DashboardPage() {
  const { t } = useTranslation();
  const dashboard = useDashboard();
  return (
    <>
      <PageHeader title={t('nav.dashboard')} description={t('pages.dashboard.description')} />
      {dashboard.isPending && <Spinner label={t('common.loading')} />}
      {dashboard.isError && <LoadError error={dashboard.error} onRetry={() => void dashboard.refetch()} />}
      {dashboard.data && <DashboardContent data={dashboard.data} />}
    </>
  );
}

function DashboardContent({ data }: { data: DashboardDto }) {
  const { t } = useTranslation();
  return (
    <div className={styles.grid}>
      <div className={styles.full}>
        <ContinueCard next={data.next} />
      </div>
      <div className={styles.full}>
        <PracticeCard />
      </div>
      <dl className={`${styles.stats} ${styles.full}`}>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>
            <FlameIcon width={18} height={18} /> {t('gamification.streak')}
          </dt>
          <dd className={styles.statValue}>{t('gamification.days', { count: data.streak.current })}</dd>
          <dd className={styles.statNote}>
            {data.streak.activeToday
              ? t('gamification.streakSafe')
              : data.streak.current > 0
                ? t('gamification.streakAtRisk')
                : t('gamification.streakStart')}
          </dd>
        </div>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>
            <TargetIcon width={18} height={18} /> {t('gamification.dailyGoal')}
          </dt>
          <dd className={styles.statValue}>
            {data.today.xp} / {data.today.goal} XP
          </dd>
          <dd className={styles.goalBar}>
            <ProgressBar
              value={Math.min(data.today.xp, data.today.goal)}
              max={data.today.goal}
              label={t('gamification.goalProgress', {
                xp: data.today.xp,
                goal: data.today.goal,
              })}
              color={data.today.reached ? 'var(--color-success)' : undefined}
            />
          </dd>
          <dd className={styles.statNote}>
            {data.today.reached
              ? t('gamification.goalReached')
              : t('gamification.goalLeft', {
                  xp: data.today.goal - data.today.xp,
                })}
          </dd>
        </div>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>
            <BoltIcon width={18} height={18} /> {t('gamification.totalXp')}
          </dt>
          <dd className={styles.statValue}>{data.totalXp} XP</dd>
          <dd className={styles.statNote}>{t('gamification.longestStreak', { count: data.streak.longest })}</dd>
        </div>
      </dl>
      <Section title={t('gamification.weekTitle')}>
        <WeekChart week={data.week} goal={data.today.goal} />
      </Section>
      <Section title={t('gamification.achievements')}>
        <p className={styles.muted}>
          {t('gamification.unlockedCount', {
            unlocked: data.achievements.unlocked,
            total: data.achievements.total,
          })}
        </p>
        {data.achievements.next && (
          <div className={styles.block}>
            <h3 className={styles.subheading}>{t('gamification.nextAchievement')}</h3>
            <AchievementBadge achievement={data.achievements.next} />
          </div>
        )}
        {data.achievements.recent.length > 0 && (
          <div className={styles.block}>
            <h3 className={styles.subheading}>{t('gamification.recentAchievements')}</h3>
            <ul className={styles.badges}>
              {data.achievements.recent.map((achievement) => (
                <li key={achievement.key}>
                  <AchievementBadge achievement={achievement} compact />
                </li>
              ))}
            </ul>
          </div>
        )}
        <Link to="/profile#achievements" className={styles.link}>
          {t('gamification.allAchievements')}
        </Link>
      </Section>
    </div>
  );
}

function ContinueCard({ next }: { next: DashboardDto['next'] }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  if (!next) {
    return (
      <section className={styles.continue}>
        <div>
          <h2 className={styles.continueTitle}>{t('gamification.noNextTitle')}</h2>
          <p className={styles.muted}>{t('gamification.noNextBody')}</p>
        </div>
        <Link to="/learn" className={styles.cta}>
          {t('gamification.openLearn')}
        </Link>
      </section>
    );
  }
  return (
    <section
      className={styles.continue}
      aria-labelledby="continue-title"
    >
      <div>
        <p className={styles.kicker}>
          <span className={styles.trackSwatch} style={{ background: trackAccent(next.trackSlug) }} aria-hidden="true" />
          {t('gamification.continueKicker')} · {localized(next.pathTitle)}
        </p>
        <h2 id="continue-title" className={styles.continueTitle}>
          <InlineMarkdown source={localized(next.title)} />
        </h2>
      </div>
      <Link to={`/lesson/${next.slug}`} className={styles.cta}>
        {t('gamification.continue')}
      </Link>
    </section>
  );
}
