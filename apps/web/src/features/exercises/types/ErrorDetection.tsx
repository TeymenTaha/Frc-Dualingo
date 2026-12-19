import type { ErrorDetectionAnswer, ErrorDetectionView } from '@frc/shared';
import { useState } from 'react';
import { CodeBlock } from '../../../components/content/CodeBlock.tsx';
import { InlineMarkdown } from '../../../components/content/Markdown.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { OptionButton } from '../OptionButton.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';

export function ErrorDetection({
  exercise,
  onAnswerChange,
  checked,
}: ExerciseRendererProps<ErrorDetectionView, ErrorDetectionAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [lines, setLines] = useState<number[]>([]);
  const [reason, setReason] = useState<string | null>(null);
  const source = exercise.code ?? localized(exercise.text ?? { en: '', tr: '' });
  const sourceLines = source.split('\n');

  function commit(nextLines: number[], nextReason: string | null) {
    setLines(nextLines);
    setReason(nextReason);
    const complete = nextLines.length === exercise.errorLineCount && (exercise.reasons === null || nextReason !== null);
    onAnswerChange(complete ? { lines: nextLines, ...(nextReason ? { reason: nextReason } : {}) } : null);
  }

  function toggleLine(line: number) {
    if (lines.includes(line))
      return commit(
        lines.filter((value) => value !== line),
        reason,
      );
    // Single-line exercises swap the selection; multi-line ones fill up to the expected count.
    const next = exercise.errorLineCount === 1 ? [line] : [...lines, line].slice(-exercise.errorLineCount);
    commit(next, reason);
  }

  return (
    <div className={styles.stack}>
      <p className={styles.instruction}>
        {exercise.errorLineCount === 1
          ? t('exercise.errorLinesOne')
          : t('exercise.errorLinesMany', { count: exercise.errorLineCount })}
      </p>
      <CodeBlock
        code={source}
        prose={exercise.code === null}
        selectableLines={{
          state: (line) => ({
            selected: lines.includes(line),
            verdict: verdictOf(checked, `line-${line}`, lines.includes(line)),
          }),
          onToggle: toggleLine,
          disabled: checked !== null,
          // The label replaces the button's content for screen readers, so it carries the line's text too.
          label: (line) => `${t('exercise.lineLabel', { number: line })}: ${sourceLines[line - 1] ?? ''}`,
        }}
      />
      {exercise.reasons && (
        <fieldset className={styles.fieldset}>
          <legend className={styles.instruction}>{t('exercise.errorReason')}</legend>
          <div className={styles.options}>
            {exercise.reasons.map((option) => (
              <OptionButton
                key={option.id}
                selected={reason === option.id}
                verdict={
                  reason === option.id && checked
                    ? checked.mistakes.includes('reason')
                      ? 'wrong'
                      : checked.correct
                        ? 'correct'
                        : undefined
                    : undefined
                }
                disabled={checked !== null}
                onClick={() => commit(lines, option.id)}
              >
                <InlineMarkdown source={localized(option.text)} />
              </OptionButton>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
