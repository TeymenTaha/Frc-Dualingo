import styles from './ProgressBar.module.css';

interface ProgressBarProps {
  value: number;
  max: number;
  /** Accessible name, e.g. "3/8 lessons". */
  label: string;
  color?: string | undefined;
}

export function ProgressBar({ value, max, label, color }: ProgressBarProps) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div
      className={styles.track}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div className={styles.fill} style={{ width: `${percent}%`, ...(color ? { background: color } : {}) }} />
    </div>
  );
}
