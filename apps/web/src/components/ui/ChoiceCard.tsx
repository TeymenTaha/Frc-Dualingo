import type { CSSProperties, ReactNode } from 'react';
import styles from './ChoiceCard.module.css';

interface ChoiceCardProps {
  type: 'checkbox' | 'radio';
  name: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description?: string | undefined;
  /** Optional accent (CSS color value) shown as a left bar, e.g. the track color. */
  accent?: string | undefined;
  children?: ReactNode;
}

/** Large selectable card backed by a native checkbox/radio, so it is keyboard and screen-reader friendly. */
export function ChoiceCard({ type, name, value, checked, onChange, title, description, accent, children }: ChoiceCardProps) {
  const style = accent ? ({ '--choice-accent': accent } as CSSProperties) : undefined;
  return (
    <label className={styles.card} style={style}>
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className={styles.input}
      />
      <span className={styles.mark} aria-hidden="true" data-type={type} />
      <span className={styles.body}>
        <span className={styles.title}>{title}</span>
        {description && <span className={styles.description}>{description}</span>}
        {children}
      </span>
    </label>
  );
}
