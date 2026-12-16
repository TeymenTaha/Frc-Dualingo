import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ApiError } from '../../lib/apiClient.ts';
import { ConceptCardProvider } from '../concepts/ConceptCardProvider.tsx';
import { LessonPlayer } from './LessonPlayer.tsx';
import { useLessonAttempt } from './lessonApi.ts';
import styles from './LessonPlayerPage.module.css';

/** Full-screen lesson route: /lesson/:lessonSlug */
export function LessonPlayerPage() {
  const { lessonSlug = '' } = useParams();
  const [run, setRun] = useState(0);
  const attempt = useLessonAttempt(lessonSlug, run);
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();

  if (attempt.isPending) {
    return (
      <main className={styles.center}>
        <Spinner label={t('lesson.starting')} />
      </main>
    );
  }

  if (attempt.isError) {
    const retryable =
      !(attempt.error instanceof ApiError) || ['NETWORK_ERROR', 'INTERNAL_ERROR'].includes(attempt.error.code);
    return (
      <main className={styles.center}>
        <div className={styles.errorBox}>
          <Alert tone="error">{errorMessage(attempt.error)}</Alert>
          <div className={styles.errorActions}>
            {retryable && (
              <button type="button" className={styles.linkButton} onClick={() => void attempt.refetch()}>
                {t('common.retry')}
              </button>
            )}
            <Link to="/learn" className={styles.linkButton}>
              {t('lesson.backToPath')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Leaving for another lesson from a card would abandon this attempt, so cards show no lesson links.
  return (
    <ConceptCardProvider lessonLinks={false}>
      <LessonPlayer
        key={attempt.data.attemptId}
        lesson={attempt.data}
        onPracticeAgain={() => setRun((value) => value + 1)}
      />
    </ConceptCardProvider>
  );
}
