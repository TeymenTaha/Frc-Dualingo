import type { FillBlanksAnswer, FillBlanksView } from '@frc/shared';
import { useState, type ReactNode } from 'react';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { Slot, TokenBank, TokenDragArea } from '../TokenBank.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import { useSlotFilling } from '../useSlotFilling.ts';
import styles from './exercise.module.css';

/** Splits text on `{{id}}` and renders each blank with `renderBlank`. */
function withBlanks(text: string, renderBlank: (id: string, index: number) => ReactNode): ReactNode[] {
  const parts = text.split(/\{\{([a-z0-9-]+)\}\}/);
  return parts.map((part, index) => (index % 2 === 1 ? renderBlank(part, (index - 1) / 2) : part));
}

export function FillBlanks(props: ExerciseRendererProps<FillBlanksView, FillBlanksAnswer>) {
  return props.exercise.bank ? <BankBlanks {...props} /> : <TypedBlanks {...props} />;
}

function BankBlanks({ exercise, onAnswerChange, checked }: ExerciseRendererProps<FillBlanksView, FillBlanksAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const bank = exercise.bank ?? [];
  const slots = useSlotFilling(exercise.blankIds, (filled) =>
    onAnswerChange(
      filled && { blanks: Object.fromEntries(Object.entries(filled).map(([id, index]) => [id, bank[index]?.id ?? ''])) },
    ),
  );
  const tokenText = (index: number | undefined) => (index === undefined ? null : localized(bank[index]?.text ?? { en: '', tr: '' }));

  return (
    <TokenDragArea onDrop={slots.place}>
      <div className={styles.stack}>
        <p className={styles.blankText}>
          {withBlanks(localized(exercise.text), (id, index) => (
            <Slot
              key={id}
              id={id}
              label={t('exercise.blank', { number: index + 1 })}
              emptyLabel={t('exercise.emptyBlank')}
              value={tokenText(slots.filled[id])}
              active={checked === null && slots.active === id}
              verdict={verdictOf(checked, id, true)}
              disabled={checked !== null}
              onClick={() => slots.tapSlot(id)}
            />
          ))}
        </p>
        <TokenBank
          label={t('exercise.bank')}
          tokens={bank.map((option) => localized(option.text))}
          used={slots.used}
          disabled={checked !== null}
          onPick={slots.pick}
        />
      </div>
    </TokenDragArea>
  );
}

function TypedBlanks({ exercise, onAnswerChange, checked }: ExerciseRendererProps<FillBlanksView, FillBlanksAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [values, setValues] = useState<Record<string, string>>({});

  function change(id: string, value: string) {
    const next = { ...values, [id]: value };
    setValues(next);
    onAnswerChange(exercise.blankIds.every((blank) => (next[blank] ?? '').trim() !== '') ? { blanks: next } : null);
  }

  return (
    <p className={styles.blankText}>
      {withBlanks(localized(exercise.text), (id, index) => (
        <input
          key={id}
          className={styles.blankInput}
          aria-label={t('exercise.blank', { number: index + 1 })}
          value={values[id] ?? ''}
          data-verdict={verdictOf(checked, id, true)}
          readOnly={checked !== null}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          size={Math.max(6, (values[id] ?? '').length + 1)}
          onChange={(event) => change(id, event.target.value)}
        />
      ))}
    </p>
  );
}
