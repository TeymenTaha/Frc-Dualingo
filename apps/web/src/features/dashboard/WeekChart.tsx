import type { DayActivityDto } from '@frc/shared';
import { useState } from 'react';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './WeekChart.module.css';

const WIDTH = 320;
const HEIGHT = 150;
const PLOT_TOP = 18;
const PLOT_BOTTOM = 120;
const BAR_WIDTH = 22;
/** Right gutter reserved for the goal label so it never overlaps a bar. */
const PLOT_RIGHT = WIDTH - 48;

/** Rounded top, square base: the data end is rounded, the baseline end is anchored. */
function barPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(4, height, width / 2);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
}

/** XP per day for the last 7 days, with the daily goal as a dashed reference line. */
export function WeekChart({ week, goal }: { week: DayActivityDto[]; goal: number }) {
  const { t, locale } = useTranslation();
  const [hovered, setHovered] = useState<number | null>(null);
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    timeZone: 'UTC',
  });
  const fullDate = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const max = Math.max(goal, ...week.map((day) => day.xp)) * 1.1;
  const y = (xp: number) => PLOT_BOTTOM - (xp / max) * (PLOT_BOTTOM - PLOT_TOP);
  const slot = PLOT_RIGHT / week.length;
  const describe = (day: DayActivityDto) =>
    `${fullDate.format(new Date(`${day.dayKey}T00:00:00Z`))}: ${t('gamification.xpValue', { xp: day.xp })}${day.goalReached ? ` · ${t('gamification.goalReachedShort')}` : ''}`;
  const active = hovered === null ? null : week[hovered];

  return (
    <figure className={styles.figure}>
      <div className={styles.chart}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={styles.svg}
          role="img"
          aria-label={t('gamification.weekChartLabel', { goal })}
        >
          <line x1={0} x2={PLOT_RIGHT} y1={PLOT_BOTTOM} y2={PLOT_BOTTOM} className={styles.baseline} />
          <line x1={0} x2={PLOT_RIGHT} y1={y(goal)} y2={y(goal)} className={styles.goalLine} />
          <text x={WIDTH} y={y(goal) + 4} textAnchor="end" className={styles.goalLabel}>
            {t('gamification.goalLine', { goal })}
          </text>
          {week.map((day, index) => {
            const cx = slot * index + slot / 2;
            const top = y(day.xp);
            return (
              <g key={day.dayKey}>
                {day.xp > 0 && (
                  <path
                    d={barPath(cx - BAR_WIDTH / 2, top, BAR_WIDTH, PLOT_BOTTOM - top)}
                    className={[styles.bar, index === week.length - 1 && styles.today, hovered === index && styles.barActive]
                      .filter(Boolean)
                      .join(' ')}
                  />
                )}
                {day.goalReached && (
                  <text x={cx} y={top - 4} textAnchor="middle" className={styles.check}>
                    ✓
                  </text>
                )}
                <text x={cx} y={HEIGHT - 12} textAnchor="middle" className={styles.dayLabel}>
                  {weekday.format(new Date(`${day.dayKey}T00:00:00Z`))}
                </text>
                {/* Hit target: the whole column, larger than the bar. */}
                <rect
                  x={slot * index}
                  y={0}
                  width={slot}
                  height={HEIGHT}
                  className={styles.hit}
                  onPointerEnter={() => setHovered(index)}
                  onPointerLeave={() => setHovered(null)}
                />
              </g>
            );
          })}
        </svg>
        {active && hovered !== null && (
          <div
            className={styles.tooltip}
            style={{
              left: `${(((hovered + 0.5) * slot) / WIDTH) * 100}%`,
              // Keep the edge tooltips inside the card.
              transform: `translate(${hovered === 0 ? '-20%' : hovered === week.length - 1 ? '-80%' : '-50%'}, -100%)`,
            }}
            aria-hidden="true"
          >
            {describe(active)}
          </div>
        )}
      </div>
      <table className="visually-hidden">
        <caption>{t('gamification.weekTitle')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('gamification.day')}</th>
            <th scope="col">XP</th>
            <th scope="col">{t('gamification.goalColumn')}</th>
          </tr>
        </thead>
        <tbody>
          {week.map((day) => (
            <tr key={day.dayKey}>
              <th scope="row">{fullDate.format(new Date(`${day.dayKey}T00:00:00Z`))}</th>
              <td>{day.xp}</td>
              <td>{day.goalReached ? t('common.yes') : t('common.no')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
