import type { TrueFalseAnswer, TrueFalseView } from '@frc/shared';
import { useState } from 'react';
import { CodeBlock } from '../../../components/content/CodeBlock.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { OptionButton } from '../OptionButton.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';

export function TrueFalse({ exercise, onAnswerChange, checked }: ExerciseRendererProps<TrueFalseView, TrueFalseAnswer>) {
  const { t } = useTranslation();
  const [value, setValue] = useState<boolean | null>(null);

  function choose(next: boolean) {
    setValue(next);
    onAnswerChange({ value: next });
  }

  return (
    <div className={styles.stack}>
      {exercise.code && <CodeBlock code={exercise.code} />}
      <div className={styles.twoColumns}>
        {[true, false].map((option) => (
          <OptionButton
            key={String(option)}
            selected={value === option}
            verdict={verdictOf(checked, String(option), value === option)}
            disabled={checked !== null}
            onClick={() => choose(option)}
          >
            {option ? t('exercise.trueLabel') : t('exercise.falseLabel')}
          </OptionButton>
        ))}
      </div>
    </div>
  );
}
