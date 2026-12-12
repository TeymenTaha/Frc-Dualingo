import type { CodeOrderingAnswer, CodeOrderingView } from '@frc/shared';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { SortableList } from '../SortableList.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import { useOrdering } from '../useOrdering.ts';
import styles from './exercise.module.css';

export function CodeOrdering({ exercise, onAnswerChange, checked }: ExerciseRendererProps<CodeOrderingView, CodeOrderingAnswer>) {
  const { t } = useTranslation();
  const ordering = useOrdering(
    exercise.lines.map((line) => line.id),
    (order) => onAnswerChange({ order }),
  );
  const byId = new Map(exercise.lines.map((line) => [line.id, line.code]));

  return (
    <div className={styles.stack}>
      <p className={styles.instruction}>{t('exercise.orderingHelp')}</p>
      <SortableList
        mono
        label={t('exercise.orderingPlaced')}
        disabled={checked !== null}
        onReorder={ordering.reorder}
        items={ordering.order.map((id) => {
          const code = byId.get(id) ?? '';
          return { id, label: code.trim(), content: <code>{code}</code>, verdict: verdictOf(checked, id, true) };
        })}
      />
    </div>
  );
}
