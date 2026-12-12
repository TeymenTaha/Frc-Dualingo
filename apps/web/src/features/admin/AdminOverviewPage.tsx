import { useState } from 'react';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useAdminOverview } from './adminApi.ts';
import styles from './AdminOverviewPage.module.css';
import { DailyChart, type DailyMetric } from './DailyChart.tsx';

const METRICS: readonly DailyMetric[] = ['activeUsers', 'xp', 'signups', 'lessonsCompleted'];

/** Platform overview: /admin */
export function AdminOverviewPage() {
  const { t, locale } = useTranslation();
  const overview = useAdminOverview();
  const [metric, setMetric] = useState<DailyMetric>('activeUsers');

  if (overview.isPending) return <Spinner label={t('common.loading')} />;
  if (overview.isError) return <LoadError error={overview.error} onRetry={() => void overview.refetch()} />;
  const { users, activeUsers, last7Days, daily } = overview.data;
  const number = (value: number) => value.toLocaleString(locale);
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

  const tiles = [
    {
      label: t('admin.overview.totalUsers'),
      value: users.total,
      note: t('admin.overview.newUsers', { count: users.newLast7Days }),
    },
    { label: t('admin.overview.activeToday'), value: activeUsers.today },
    { label: t('admin.overview.active7'), value: activeUsers.last7Days },
    { label: t('admin.overview.active30'), value: activeUsers.last30Days },
    { label: t('admin.overview.xp7'), value: last7Days.xp },
    { label: t('admin.overview.lessons7'), value: last7Days.lessonsCompleted },
  ];

  return (
    <>
      <ul className={styles.tiles}>
        {tiles.map((tile) => (
          <li key={tile.label} className={styles.tile}>
            <span className={styles.tileLabel}>{tile.label}</span>
            <span className={styles.tileValue}>{number(tile.value)}</span>
            {tile.note && <span className={styles.tileNote}>{tile.note}</span>}
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        {t('admin.overview.accounts', {
          onboarded: number(users.onboarded),
          admins: number(users.admins),
          suspended: number(users.suspended),
        })}
      </p>

      <Section title={t('admin.overview.dailyTitle')}>
        <p className={styles.note}>{t('admin.overview.utcNote')}</p>
        <SegmentedControl
          label={t('admin.overview.metricLabel')}
          options={METRICS.map((value) => ({ value, label: t(`admin.overview.metrics.${value}`) }))}
          value={metric}
          onChange={setMetric}
        />
        <DailyChart
          days={daily}
          metric={metric}
          label={t('admin.overview.chartLabel', { metric: t(`admin.overview.metrics.${metric}`) })}
          formatValue={(value) => `${number(value)} ${t(`admin.overview.metrics.${metric}`)}`}
        />
        {/* Scrolls sideways on phones; focusable so keyboard users can scroll it too. */}
        <div className={styles.tableWrap} role="region" aria-label={t('admin.overview.dailyTitle')} tabIndex={0}>
          <table className={styles.table}>
            <caption className="visually-hidden">{t('admin.overview.dailyTitle')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('admin.overview.day')}</th>
                {METRICS.map((value) => (
                  <th key={value} scope="col">
                    {t(`admin.overview.metrics.${value}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...daily].reverse().map((day) => (
                <tr key={day.day}>
                  <th scope="row">{fullDate.format(new Date(`${day.day}T00:00:00Z`))}</th>
                  {METRICS.map((value) => (
                    <td key={value}>{number(day[value])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
