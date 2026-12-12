import type { ReactNode } from 'react';
import styles from './ChoiceGroup.module.css';

interface ChoiceGroupProps {
  legend: string;
  /** Visually hide the legend when a page heading already names the group. */
  hideLegend?: boolean;
  error?: string | undefined;
  children: ReactNode;
}

export function ChoiceGroup({ legend, hideLegend = false, error, children }: ChoiceGroupProps) {
  return (
    <fieldset className={styles.group} aria-invalid={error ? true : undefined}>
      <legend className={hideLegend ? 'visually-hidden' : styles.legend}>{legend}</legend>
      <div className={styles.options}>{children}</div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
