import type { NumericAnswer, NumericView } from '@frc/shared';
import { useId, useState } from 'react';
import { Diagram } from '../../../components/content/Diagram.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import type { ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';

/** Accepts "3.5", "3,5", "-0.25", "1e3"; returns null for anything else. */
export function parseNumber(raw: string): number | null {
  const text = raw.trim().replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function Numeric({ exercise, onAnswerChange, checked }: ExerciseRendererProps<NumericView, NumericAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const inputId = useId();
  const helpId = useId();
  const [raw, setRaw] = useState('');
  const invalid = raw.trim() !== '' && parseNumber(raw) === null;
  const verdict = checked ? (checked.correct ? 'correct' : 'wrong') : undefined;

  function change(next: string) {
    setRaw(next);
    const value = parseNumber(next);
    onAnswerChange(value === null ? null : { value });
  }

  return (
    <div className={styles.stack}>
      {exercise.diagram && <Diagram diagram={exercise.diagram} />}
      <div className={styles.field}>
        <label htmlFor={inputId} className={styles.instruction}>
          {t('exercise.numberLabel')}
        </label>
        <div className={styles.numberRow}>
          <input
            id={inputId}
            className={styles.numberInput}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={raw}
            disabled={checked !== null}
            aria-invalid={invalid || undefined}
            aria-describedby={helpId}
            data-verdict={verdict}
            onChange={(event) => change(event.target.value)}
          />
          {exercise.unit && <span className={styles.unit}>{localized(exercise.unit)}</span>}
          {verdict && (
            <span className={styles.verdict} aria-hidden="true">
              {verdict === 'correct' ? '✓' : '✗'}
            </span>
          )}
        </div>
        <p id={helpId} className={styles.help} role={invalid ? 'alert' : undefined}>
          {invalid ? t('exercise.numberInvalid') : t('exercise.numberHelp')}
        </p>
      </div>
    </div>
  );
}
