import type { CodeCompletionAnswer, CodeCompletionView } from '@frc/shared';
import { CodeBlock } from '../../../components/content/CodeBlock.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { Slot, TokenBank, TokenDragArea } from '../TokenBank.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import { useSlotFilling } from '../useSlotFilling.ts';
import styles from './exercise.module.css';

export function CodeCompletion({
  exercise,
  onAnswerChange,
  checked,
}: ExerciseRendererProps<CodeCompletionView, CodeCompletionAnswer>) {
  const { t } = useTranslation();
  const slots = useSlotFilling(exercise.blankIds, (filled) =>
    onAnswerChange(
      filled && {
        blanks: Object.fromEntries(Object.entries(filled).map(([id, index]) => [id, exercise.bank[index] ?? ''])),
      },
    ),
  );

  return (
    <TokenDragArea onDrop={slots.place}>
      <div className={styles.stack}>
        <CodeBlock
          code={exercise.code}
          renderSlot={(id) => {
            const index = slots.filled[id];
            return (
              <Slot
                id={id}
                mono
                label={t('exercise.blank', { number: exercise.blankIds.indexOf(id) + 1 })}
                emptyLabel={t('exercise.emptyBlank')}
                value={index === undefined ? null : (exercise.bank[index] ?? null)}
                active={checked === null && slots.active === id}
                verdict={verdictOf(checked, id, true)}
                disabled={checked !== null}
                onClick={() => slots.tapSlot(id)}
              />
            );
          }}
        />
        <TokenBank
          mono
          label={t('exercise.bank')}
          tokens={exercise.bank}
          used={slots.used}
          disabled={checked !== null}
          onPick={slots.pick}
        />
      </div>
    </TokenDragArea>
  );
}
