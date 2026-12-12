import type { ReactNode } from 'react';
import styles from './OptionButton.module.css';

interface OptionButtonProps {
  selected: boolean;
  /** Checkbox (multi-select) or radio look. */
  multiple?: boolean;
  verdict?: 'correct' | 'wrong' | undefined;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
  mono?: boolean;
}

/** Selectable answer option. Selection and verdicts use a symbol and border, not color alone. */
export function OptionButton({ selected, multiple = false, verdict, disabled, onClick, children, mono = false }: OptionButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.option} ${mono ? styles.mono : ''}`}
      aria-pressed={selected}
      data-verdict={verdict}
      disabled={disabled}
      onClick={onClick}
    >
      <span className={multiple ? styles.box : styles.radio} aria-hidden="true">
        {selected && (multiple ? '✓' : '')}
      </span>
      <span className={styles.label}>{children}</span>
      {verdict && (
        <span className={styles.verdict} aria-hidden="true">
          {verdict === 'correct' ? '✓' : '✗'}
        </span>
      )}
    </button>
  );
}
