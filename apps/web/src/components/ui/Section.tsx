import type { ReactNode } from 'react';
import styles from './Section.module.css';

/** Bordered content panel with an optional heading. */
export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      {title && <h2 className={styles.title}>{title}</h2>}
      {children}
    </section>
  );
}
