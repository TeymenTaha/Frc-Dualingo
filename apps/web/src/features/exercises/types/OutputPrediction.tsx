import type { OutputPredictionAnswer, OutputPredictionView } from '@frc/shared';
import { useId, useState } from 'react';
import { CodeBlock } from '../../../components/content/CodeBlock.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { OptionButton } from '../OptionButton.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';

export function OutputPrediction({
  exercise,
  onAnswerChange,
  checked,
}: ExerciseRendererProps<OutputPredictionView, OutputPredictionAnswer>) {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const inputId = useId();

  function change(next: string) {
    setValue(next);
    onAnswerChange(next.trim() === '' ? null : { value: next });
  }

  return (
    <div className={styles.stack}>
      <CodeBlock code={exercise.code} />
      {exercise.options ? (
        <div className={styles.options}>
          {exercise.options.map((option) => (
            <OptionButton
              key={option.id}
              mono
              selected={value === option.id}
              verdict={verdictOf(checked, option.id, value === option.id)}
              disabled={checked !== null}
              onClick={() => change(option.id)}
            >
              {option.output}
            </OptionButton>
          ))}
        </div>
      ) : (
        <div className={styles.field}>
          <label htmlFor={inputId} className={styles.instruction}>
            {t('exercise.outputLabel')}
          </label>
          <textarea
            id={inputId}
            className={styles.outputInput}
            rows={3}
            value={value}
            readOnly={checked !== null}
            data-verdict={checked ? (checked.correct ? 'correct' : 'wrong') : undefined}
            spellCheck={false}
            autoCapitalize="off"
            aria-describedby={`${inputId}-help`}
            onChange={(event) => change(event.target.value)}
          />
          <p id={`${inputId}-help`} className={styles.help}>
            {t('exercise.outputHelp')}
          </p>
        </div>
      )}
    </div>
  );
}
