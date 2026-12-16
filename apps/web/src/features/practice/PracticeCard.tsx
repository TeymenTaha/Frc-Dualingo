import { Link } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { practiceUrl, usePracticeSummary } from './practiceApi.ts';
import styles from './PracticeCard.module.css';

interface PracticeCardProps {
  /** Limit to one track (Learn page); all selected tracks otherwise (dashboard). */
  trackSlug?: string;
  /** Render nothing while no exercise is due (keeps the Learn page uncluttered). */
  hideWhenEmpty?: boolean;
  className?: string | undefined;
}

/** Due practice with a button to start it. */
export function PracticeCard({ trackSlug, hideWhenEmpty = false, className }: PracticeCardProps) {
  const { t, locale } = useTranslation();
  const summary = usePracticeSummary(trackSlug);
  // Practice is optional: a failed load hides the card instead of showing an error.
  if (!summary.data) return null;
  const { due, mistakes, nextDueAt } = summary.data;
  if (due === 0 && hideWhenEmpty) return null;

  const body =
    due > 0
      ? mistakes > 0
        ? t('practice.dueWithMistakes', { count: due, mistakes })
        : t('practice.due', { count: due })
      : nextDueAt
        ? t('practice.nextDue', {
            date: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(
              new Date(nextDueAt),
            ),
          })
        : t('practice.empty');

  return (
    <section
      className={className ? `${styles.card} ${className}` : styles.card}
      data-due={due > 0 || undefined}
      aria-labelledby="practice-title"
    >
      <div>
        <h2 id="practice-title" className={styles.title}>
          {t('practice.title')}
        </h2>
        <p className={styles.body}>{body}</p>
      </div>
      {due > 0 && (
        <Link to={practiceUrl(trackSlug ? { scope: 'track', trackSlug } : { scope: 'all' })} className={styles.cta}>
          {t('practice.start')}
        </Link>
      )}
    </section>
  );
}
