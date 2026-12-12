import type { AdminDayStatDto } from '@frc/shared';
import { useState } from 'react';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useElementWidth } from '../../lib/useElementWidth.ts';
import styles from './DailyChart.module.css';

export type DailyMetric = 'activeUsers' | 'xp' | 'signups' | 'lessonsCompleted';

const HEIGHT = 190;
const PLOT_LEFT = 36;
const PLOT_TOP = 12;
const PLOT_BOTTOM = 160;
/** A 2px surface gap between bars. */
const GAP = 2;

/** Rounded data end, square baseline end. */
function barPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(4, height, width / 2);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
}

/**
 * A "nice" axis maximum (1, 2 or 5 times a power of ten) at or above the largest value. Every metric
 * is a count, so the maximum is at least 2 and the middle tick stays a whole number.
 */
function niceMax(value: number): number {
  if (value <= 2) return 2;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((step) => step * power).find((candidate) => candidate >= value) ?? value;
}

interface DailyChartProps {
  days: AdminDayStatDto[];
  metric: DailyMetric;
  /** Accessible description of the chart (the visible table carries the numbers). */
  label: string;
  /** Formats one value for the tooltip, e.g. "12 active users". */
  formatValue: (value: number) => string;
}

/** One metric per UTC day as bars, with a hover tooltip and a single y axis. */
export function DailyChart({ days, metric, label, formatValue }: DailyChartProps) {
  const { locale } = useTranslation();
  const [hovered, setHovered] = useState<number | null>(null);
  // Drawn at the container's real width, so text stays 11px on phones and wide screens alike.
  const { ref, width: WIDTH } = useElementWidth<HTMLDivElement>(560);
  // Date labels need about 44px each; skip labels so they never collide.
  const labelStep = Math.max(1, Math.ceil(44 / ((WIDTH - PLOT_LEFT) / days.length)));
  const shortDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const max = niceMax(Math.max(...days.map((day) => day[metric])));
  const y = (value: number) => PLOT_BOTTOM - (value / max) * (PLOT_BOTTOM - PLOT_TOP);
  const slot = (WIDTH - PLOT_LEFT) / days.length;
  const barWidth = Math.min(28, slot - GAP);
  const active = hovered === null ? null : days[hovered];
  const dateOf = (day: AdminDayStatDto) => shortDate.format(new Date(`${day.day}T00:00:00Z`));

  return (
    <div className={styles.chart} ref={ref}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width={WIDTH}
        height={HEIGHT}
        className={styles.svg}
        role="img"
        aria-label={label}
      >
        {[0, max / 2, max].map((tick) => (
          <g key={tick}>
            <line
              x1={PLOT_LEFT}
              x2={WIDTH}
              y1={y(tick)}
              y2={y(tick)}
              className={tick === 0 ? styles.baseline : styles.grid}
            />
            <text x={PLOT_LEFT - 6} y={y(tick) + 4} textAnchor="end" className={styles.axisLabel}>
              {tick.toLocaleString(locale)}
            </text>
          </g>
        ))}
        {days.map((day, index) => {
          const value = day[metric];
          const cx = PLOT_LEFT + slot * index + slot / 2;
          const top = y(value);
          return (
            <g key={day.day}>
              {value > 0 && (
                <path
                  d={barPath(cx - barWidth / 2, top, barWidth, PLOT_BOTTOM - top)}
                  className={hovered === index ? `${styles.bar} ${styles.barActive}` : styles.bar}
                />
              )}
              {(days.length - 1 - index) % labelStep === 0 && (
                <text
                  // The last label ends at the bar edge so it never runs past the card.
                  x={index === days.length - 1 ? cx + barWidth / 2 : cx}
                  y={HEIGHT - 8}
                  textAnchor={index === days.length - 1 ? 'end' : 'middle'}
                  className={styles.axisLabel}
                >
                  {dateOf(day)}
                </text>
              )}
              <rect
                x={PLOT_LEFT + slot * index}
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
            left: `${((PLOT_LEFT + (hovered + 0.5) * slot) / WIDTH) * 100}%`,
            transform: `translate(${hovered < 2 ? '-20%' : hovered > days.length - 3 ? '-80%' : '-50%'}, -100%)`,
          }}
          aria-hidden="true"
        >
          {dateOf(active)}: {formatValue(active[metric])}
        </div>
      )}
    </div>
  );
}
