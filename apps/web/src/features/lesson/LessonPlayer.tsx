import type { ExerciseAnswer, LessonPlayDto } from '@frc/shared';
import { useReducer, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ProgressBar } from '../../components/ui/ProgressBar.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import { ExitDialog, type ExitDialogHandle } from './ExitDialog.tsx';
import { FeedbackPanel } from './FeedbackPanel.tsx';
import { LessonResult } from './LessonResult.tsx';
import { LessonStep } from './LessonStep.tsx';
import { useSubmitAnswer } from './lessonApi.ts';
import { initialSession, isFinished, lessonSessionReducer } from './lessonSession.ts';
import styles from './LessonPlayer.module.css';

interface LessonPlayerProps {
  lesson: LessonPlayDto;
  onPracticeAgain: () => void;
}

export function LessonPlayer({ lesson, onPracticeAgain }: LessonPlayerProps) {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();
  const navigate = useNavigate();
  const [session, dispatch] = useReducer(lessonSessionReducer, lesson.blocks, initialSession);
  const [draft, setDraft] = useState<ExerciseAnswer | null>(null);
  const submit = useSubmitAnswer(lesson.attemptId);
  const exitDialog = useRef<ExitDialogHandle>(null);

  const pathUrl = `/learn/${lesson.lesson.trackSlug}/${lesson.lesson.pathSlug}`;
  const accent = { '--track-color': trackAccent(lesson.lesson.trackSlug) } as CSSProperties;

  if (isFinished(session) && session.result) {
    return (
      <div className={styles.page} style={accent}>
        <LessonResult
          result={session.result}
          review={lesson.lesson.completed}
          onBack={() => navigate(pathUrl)}
          onPracticeAgain={onPracticeAgain}
        />
      </div>
    );
  }

  const index = session.queue[0] ?? 0;
  const block = lesson.blocks[index];
  const isExercise = block?.kind === 'exercise';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!block) return;
    if (!isExercise || session.checked) {
      setDraft(null);
      submit.reset();
      dispatch({ type: 'continue' });
      return;
    }
    if (!draft || submit.isPending) return;
    submit.mutate(
      { exerciseKey: block.exercise.key, answer: draft as unknown as Record<string, unknown> },
      { onSuccess: (answer) => dispatch({ type: 'checked', answer }) },
    );
  }

  return (
    <div className={styles.page} style={accent}>
      <header className={styles.header}>
        <button type="button" className={styles.close} aria-label={t('lesson.close')} onClick={() => exitDialog.current?.open()}>
          <span aria-hidden="true">✕</span>
        </button>
        <div className={styles.progress}>
          <ProgressBar
            value={session.completedSteps}
            max={session.totalSteps}
            label={t('lesson.progress')}
            color="var(--track-color)"
          />
        </div>
        {lesson.lesson.completed && <span className={styles.reviewBadge}>{t('lesson.review')}</span>}
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        <main className={styles.main}>
          {block && (
            <LessonStep
              key={`${index}:${session.rounds[index] ?? 0}`}
              block={block}
              checked={session.checked && { correct: session.checked.correct, mistakes: session.checked.mistakes }}
              onAnswerChange={setDraft}
            />
          )}
        </main>

        <footer className={styles.footer} data-state={session.checked ? (session.checked.correct ? 'correct' : 'wrong') : undefined}>
          <div className={styles.footerInner}>
            {session.checked && <FeedbackPanel answer={session.checked} />}
            {submit.isError && <Alert tone="error">{errorMessage(submit.error)}</Alert>}
            <Button
              type="submit"
              className={styles.action}
              disabled={isExercise && !session.checked && draft === null}
              loading={submit.isPending}
            >
              {submit.isPending
                ? t('exercise.checking')
                : !isExercise
                  ? t('lesson.next')
                  : session.checked
                    ? t('exercise.continue')
                    : t('exercise.check')}
            </Button>
          </div>
        </footer>
      </form>

      <ExitDialog ref={exitDialog} onConfirm={() => navigate(pathUrl)} />
    </div>
  );
}
