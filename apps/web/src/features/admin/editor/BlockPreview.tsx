import {
  evaluateExercise,
  exerciseSchema,
  toExerciseView,
  type AnswerResultDto,
  type Exercise,
  type ExerciseAnswer,
  type LessonBlockDto,
} from '@frc/shared';
import { useMemo, useState } from 'react';
import { Button } from '../../../components/ui/Button.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { FeedbackPanel } from '../../lesson/FeedbackPanel.tsx';
import { LessonStep } from '../../lesson/LessonStep.tsx';
import { parseJson, type BlockDraft } from './lessonDraft.ts';
import styles from './LessonEditor.module.css';

/** Seed for the preview's shuffles; fixed so the order stays put while editing. */
const PREVIEW = { seed: 'editor-preview' };

/**
 * The selected block as learners see it. Exercises are graded here in the browser with the shared
 * evaluator (the author already knows the answers); nothing is recorded.
 */
export function BlockPreview({ block, mediaUrl }: { block: BlockDraft; mediaUrl: (file: string) => string }) {
  const { t } = useTranslation();
  if (block.kind === 'text') {
    const dto: LessonBlockDto = {
      kind: 'text',
      body: block.body,
      code: block.code || null,
      image: block.image && {
        src: mediaUrl(block.image.file),
        alt: block.image.alt,
        caption: block.image.caption.en || block.image.caption.tr ? block.image.caption : null,
      },
    };
    return <LessonStep block={dto} checked={null} onAnswerChange={() => undefined} />;
  }
  const exercise = exerciseSchema.safeParse(parseJson(block.json).value);
  if (!exercise.success) return <p className={styles.muted}>{t('admin.editor.previewUnavailable')}</p>;
  return <ExercisePreview key={block.json} exercise={exercise.data} />;
}

function ExercisePreview({ exercise }: { exercise: Exercise }) {
  const { t } = useTranslation();
  const view = useMemo(() => toExerciseView(exercise, PREVIEW), [exercise]);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState<ExerciseAnswer | null>(null);
  const [result, setResult] = useState<AnswerResultDto<null> | null>(null);

  function check() {
    const evaluation = answer && evaluateExercise(exercise, answer, PREVIEW);
    if (!evaluation) return;
    setResult({ ...evaluation, explanation: exercise.explanation, result: null });
  }

  function retry() {
    setResult(null);
    setAnswer(null);
    setRound((value) => value + 1);
  }

  return (
    <div className={styles.previewExercise}>
      <LessonStep
        key={round}
        block={{ kind: 'exercise', exercise: view }}
        checked={result && { correct: result.correct, mistakes: result.mistakes }}
        onAnswerChange={setAnswer}
      />
      {result && <FeedbackPanel answer={result} />}
      <div className={styles.actions}>
        {result ? (
          <Button type="button" variant="secondary" onClick={retry}>
            {t('admin.editor.tryAgain')}
          </Button>
        ) : (
          <Button type="button" onClick={check} disabled={answer === null}>
            {t('exercise.check')}
          </Button>
        )}
      </div>
    </div>
  );
}
