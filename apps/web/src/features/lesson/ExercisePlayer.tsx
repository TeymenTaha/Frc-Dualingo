import type { AnswerResultDto, ExerciseAnswer, LessonBlockDto } from '@frc/shared';
import type { UseMutationResult } from '@tanstack/react-query';
import { useReducer, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ProgressBar } from '../../components/ui/ProgressBar.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import { ExitDialog, type ExitDialogHandle } from './ExitDialog.tsx';
import { FeedbackPanel } from './FeedbackPanel.tsx';
import { LessonStep } from './LessonStep.tsx';
import { initialSession, isFinished, lessonSessionReducer } from './lessonSession.ts';
import styles from './ExercisePlayer.module.css';

/** An answer to the exercise on screen; `key` is the exercise key the run's API expects. */
export interface ExerciseSubmission {
  key: string;
  answer: Record<string, unknown>;
}

export interface ExercisePlayerLabels {
  close: string;
  progress: string;
  /** Shown next to the progress bar, e.g. "Review"; null for none. */
  badge: string | null;
  exitTitle: string;
  exitBody: string;
}

interface ExercisePlayerProps<Result> {
  blocks: readonly LessonBlockDto[];
  submit: UseMutationResult<AnswerResultDto<Result>, Error, ExerciseSubmission>;
  /** Track whose color the block at this index uses; null for the default accent. */
  trackSlugAt: (index: number) => string | null;
  labels: ExercisePlayerLabels;
  exitUrl: string;
  /** Optional line above a block, e.g. the lesson a practice exercise comes from. */
  caption?: (index: number) => ReactNode;
  renderResult: (result: Result) => ReactNode;
}

/** Full-screen run through teaching blocks and exercises: shared by lessons and practice. */
export function ExercisePlayer<Result>({
  blocks,
  submit,
  trackSlugAt,
  labels,
  exitUrl,
  caption,
  renderResult,
}: ExercisePlayerProps<Result>) {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();
  const navigate = useNavigate();
  const [session, dispatch] = useReducer(lessonSessionReducer<Result>, blocks, initialSession<Result>);
  const [draft, setDraft] = useState<ExerciseAnswer | null>(null);
  const exitDialog = useRef<ExitDialogHandle>(null);

  const index = session.queue[0] ?? 0;
  const trackSlug = trackSlugAt(index);
  const accent = { '--track-color': trackSlug ? trackAccent(trackSlug) : 'var(--color-primary)' } as CSSProperties;

  if (isFinished(session) && session.result) {
    return (
      <div className={styles.page} style={accent}>
        {renderResult(session.result)}
      </div>
    );
  }

  const block = blocks[index];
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
      { key: block.exercise.key, answer: draft as unknown as Record<string, unknown> },
      { onSuccess: (answer) => dispatch({ type: 'checked', answer }) },
    );
  }

  return (
    <div className={styles.page} style={accent}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.close}
          aria-label={labels.close}
          onClick={() => exitDialog.current?.open()}
        >
          <span aria-hidden="true">✕</span>
        </button>
        <div className={styles.progress}>
          <ProgressBar
            value={session.completedSteps}
            max={session.totalSteps}
            label={labels.progress}
            color="var(--track-color)"
          />
        </div>
        {labels.badge && <span className={styles.reviewBadge}>{labels.badge}</span>}
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        <main className={styles.main}>
          {block && caption && <p className={styles.caption}>{caption(index)}</p>}
          {block && (
            <LessonStep
              key={`${index}:${session.rounds[index] ?? 0}`}
              block={block}
              checked={session.checked && { correct: session.checked.correct, mistakes: session.checked.mistakes }}
              onAnswerChange={setDraft}
            />
          )}
        </main>

        <footer
          className={styles.footer}
          data-state={session.checked ? (session.checked.correct ? 'correct' : 'wrong') : undefined}
        >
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

      <ExitDialog
        ref={exitDialog}
        title={labels.exitTitle}
        body={labels.exitBody}
        onConfirm={() => navigate(exitUrl)}
      />
    </div>
  );
}
