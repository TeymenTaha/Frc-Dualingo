import type { SequenceAnswer, SequenceView } from '@frc/shared';
import { Diagram } from '../../../components/content/Diagram.tsx';
import { InlineMarkdown } from '../../../components/content/Markdown.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { SortableList } from '../SortableList.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import { useOrdering } from '../useOrdering.ts';
import styles from './exercise.module.css';

export function Sequence({ exercise, onAnswerChange, checked }: ExerciseRendererProps<SequenceView, SequenceAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const ordering = useOrdering(
    exercise.items.map((item) => item.id),
    (order) => onAnswerChange({ order }),
  );
  const byId = new Map(exercise.items.map((item) => [item.id, localized(item.text)]));

  return (
    <div className={styles.stack}>
      {exercise.diagram && <Diagram diagram={exercise.diagram} />}
      <p className={styles.instruction}>{t('exercise.sequenceHelp')}</p>
      <SortableList
        label={t('exercise.sequenceLabel')}
        disabled={checked !== null}
        onReorder={ordering.reorder}
        items={ordering.order.map((id) => {
          const text = byId.get(id) ?? '';
          return { id, label: text, content: <InlineMarkdown source={text} />, verdict: verdictOf(checked, id, true) };
        })}
      />
    </div>
  );
}
