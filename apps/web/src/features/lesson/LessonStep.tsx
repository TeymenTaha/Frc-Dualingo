import type { ExerciseAnswer, LessonBlockDto } from '@frc/shared';
import { useState } from 'react';
import { Markdown } from '../../components/content/Markdown.tsx';
import { TextBlockView } from '../../components/content/TextBlockView.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ExerciseRenderer } from '../exercises/ExerciseRenderer.tsx';
import type { CheckedState } from '../exercises/types.ts';
import styles from './LessonStep.module.css';

interface LessonStepProps {
  block: LessonBlockDto;
  checked: CheckedState | null;
  onAnswerChange: (answer: ExerciseAnswer | null) => void;
}

/** One screen of a lesson: a teaching block or an exercise. */
export function LessonStep({ block, checked, onAnswerChange }: LessonStepProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [hintVisible, setHintVisible] = useState(false);

  if (block.kind === 'text') {
    return (
      <article className={styles.step}>
        <TextBlockView block={block} text={localized} />
      </article>
    );
  }

  const { exercise } = block;
  return (
    <section className={styles.step} aria-labelledby={`prompt-${exercise.key}`}>
      <div id={`prompt-${exercise.key}`} className={styles.prompt}>
        <Markdown source={localized(exercise.prompt)} />
      </div>
      <ExerciseRenderer exercise={exercise} onAnswerChange={onAnswerChange} checked={checked} />
      {exercise.hint && !checked && (
        <div className={styles.hint}>
          {hintVisible ? (
            <p>
              <strong>{t('exercise.hint')}: </strong>
              {localized(exercise.hint)}
            </p>
          ) : (
            <button type="button" className={styles.hintButton} onClick={() => setHintVisible(true)}>
              {t('exercise.showHint')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
