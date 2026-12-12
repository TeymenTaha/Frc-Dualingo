import type { CodeOrderingAnswer, CodeOrderingView } from '@frc/shared';
import { useState } from 'react';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';

export function CodeOrdering({ exercise, onAnswerChange, checked }: ExerciseRendererProps<CodeOrderingView, CodeOrderingAnswer>) {
  const { t } = useTranslation();
  const [order, setOrder] = useState<string[]>([]);
  const byId = new Map(exercise.lines.map((line) => [line.id, line.code]));

  function commit(next: string[]) {
    setOrder(next);
    onAnswerChange(next.length === exercise.lines.length ? { order: next } : null);
  }

  return (
    <div className={styles.stack}>
      <p className={styles.instruction}>{t('exercise.orderingHelp')}</p>
      <ol className={styles.placedLines} aria-label={t('exercise.orderingPlaced')} translate="no">
        {order.length === 0 && <li className={styles.placeholder}>{t('exercise.orderingEmpty')}</li>}
        {order.map((id, index) => {
          const verdict = verdictOf(checked, id, true);
          return (
            <li key={id}>
              <button
                type="button"
                className={styles.codeLine}
                data-verdict={verdict}
                disabled={checked !== null}
                onClick={() => commit(order.filter((value) => value !== id))}
              >
                <span className={styles.lineIndex} aria-hidden="true">
                  {index + 1}
                </span>
                <code>{byId.get(id)}</code>
                {verdict && (
                  <span className={styles.verdict} aria-hidden="true">
                    {verdict === 'correct' ? '✓' : '✗'}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {checked === null && (
        <div className={styles.availableLines} role="group" aria-label={t('exercise.orderingAvailable')} translate="no">
          {exercise.lines
            .filter((line) => !order.includes(line.id))
            .map((line) => (
              <button key={line.id} type="button" className={styles.codeLine} onClick={() => commit([...order, line.id])}>
                <code>{line.code}</code>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
