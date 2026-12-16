import type { PracticePlayDto, StartPracticeInput } from '@frc/shared';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { InlineMarkdown } from '../../components/content/Markdown.tsx';
import { Alert } from '../../components/ui/Alert.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ApiError } from '../../lib/apiClient.ts';
import { ConceptCardProvider } from '../concepts/ConceptCardProvider.tsx';
import { ExercisePlayer } from '../lesson/ExercisePlayer.tsx';
import pageStyles from '../lesson/LessonPlayerPage.module.css';
import { practiceScopeFromSearch, usePracticeSession, useSubmitPracticeAnswer } from './practiceApi.ts';
import { PracticeResult } from './PracticeResult.tsx';

/** Where leaving a practice session goes back to. */
function exitUrl(scope: StartPracticeInput): string {
  if (scope.scope === 'track') return `/learn/${scope.trackSlug}`;
  if (scope.scope === 'lesson') return '/learn';
  return '/';
}

/** Full-screen practice route: /practice[?track=<slug>|?lesson=<slug>] */
export function PracticePage() {
  const [search] = useSearchParams();
  const scope = practiceScopeFromSearch(search);
  const [run, setRun] = useState(0);
  const session = usePracticeSession(scope, run);
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();

  if (session.isPending) {
    return (
      <main className={pageStyles.center}>
        <Spinner label={t('practice.starting')} />
      </main>
    );
  }

  if (session.isError) {
    const nothingDue = session.error instanceof ApiError && session.error.code === 'NOTHING_TO_PRACTICE';
    const retryable =
      !(session.error instanceof ApiError) || ['NETWORK_ERROR', 'INTERNAL_ERROR'].includes(session.error.code);
    return (
      <main className={pageStyles.center}>
        <div className={pageStyles.errorBox}>
          <Alert tone={nothingDue ? 'info' : 'error'}>{errorMessage(session.error)}</Alert>
          <div className={pageStyles.errorActions}>
            {retryable && (
              <button type="button" className={pageStyles.linkButton} onClick={() => void session.refetch()}>
                {t('common.retry')}
              </button>
            )}
            <Link to={exitUrl(scope)} className={pageStyles.linkButton}>
              {t('practice.back')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Leaving for a lesson from a card would abandon this session, so cards show no lesson links.
  return (
    <ConceptCardProvider lessonLinks={false}>
      <PracticePlayer
        key={session.data.sessionId}
        session={session.data}
        exitUrl={exitUrl(scope)}
        onContinue={() => setRun((value) => value + 1)}
      />
    </ConceptCardProvider>
  );
}

interface PracticePlayerProps {
  session: PracticePlayDto;
  exitUrl: string;
  onContinue: () => void;
}

function PracticePlayer({ session, exitUrl, onContinue }: PracticePlayerProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const navigate = useNavigate();
  const submit = useSubmitPracticeAnswer(session.sessionId);
  const [, setSearch] = useSearchParams();

  return (
    <ExercisePlayer
      blocks={session.blocks}
      submit={submit}
      trackSlugAt={(index) => session.blocks[index]?.lesson.trackSlug ?? null}
      labels={{
        close: t('practice.close'),
        progress: t('practice.progress'),
        badge: t('practice.badge'),
        exitTitle: t('practice.exitTitle'),
        exitBody: t('practice.exitBody'),
      }}
      exitUrl={exitUrl}
      caption={(index) => {
        const lesson = session.blocks[index]?.lesson;
        return (
          lesson && (
            <>
              {t('practice.fromLesson')}: <InlineMarkdown source={localized(lesson.title)} />
            </>
          )
        );
      }}
      renderResult={(result) => (
        <PracticeResult
          result={result}
          onBack={() => navigate(exitUrl)}
          onContinue={() => {
            // More practice covers everything that is due, not only the first scope.
            setSearch({}, { replace: true });
            onContinue();
          }}
        />
      )}
    />
  );
}
