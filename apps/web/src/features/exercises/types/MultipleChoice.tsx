import type { MultipleChoiceAnswer, MultipleChoiceView } from '@frc/shared';
import { useState } from 'react';
import { CodeBlock } from '../../../components/content/CodeBlock.tsx';
import { InlineMarkdown } from '../../../components/content/Markdown.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { OptionButton } from '../OptionButton.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';

export function MultipleChoice({
  exercise,
  onAnswerChange,
  checked,
}: ExerciseRendererProps<MultipleChoiceView, MultipleChoiceAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    const next = exercise.multiple
      ? selected.includes(id)
        ? selected.filter((value) => value !== id)
        : [...selected, id]
      : [id];
    setSelected(next);
    onAnswerChange(next.length > 0 ? { selected: next } : null);
  }

  return (
    <div className={styles.stack}>
      {exercise.code && <CodeBlock code={exercise.code} />}
      <p className={styles.instruction}>{exercise.multiple ? t('exercise.selectAll') : t('exercise.selectOne')}</p>
      <div className={styles.options}>
        {exercise.options.map((option) => (
          <OptionButton
            key={option.id}
            multiple={exercise.multiple}
            selected={selected.includes(option.id)}
            verdict={verdictOf(checked, option.id, selected.includes(option.id))}
            disabled={checked !== null}
            onClick={() => toggle(option.id)}
          >
            <InlineMarkdown source={localized(option.text)} />
          </OptionButton>
        ))}
      </div>
    </div>
  );
}
