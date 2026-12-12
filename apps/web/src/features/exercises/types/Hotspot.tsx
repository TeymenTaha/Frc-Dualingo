import type { HotspotAnswer, HotspotView } from '@frc/shared';
import { useState } from 'react';
import { Diagram, overlayBox } from '../../../components/content/Diagram.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';
import visual from './visual.module.css';

export function Hotspot({ exercise, onAnswerChange, checked }: ExerciseRendererProps<HotspotView, HotspotAnswer>) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    const next = exercise.multiple
      ? selected.includes(id)
        ? selected.filter((value) => value !== id)
        : [...selected, id]
      : selected.includes(id)
        ? []
        : [id];
    setSelected(next);
    onAnswerChange(next.length > 0 ? { selected: next } : null);
  }

  return (
    <div className={styles.stack}>
      <p className={styles.instruction}>{exercise.multiple ? t('exercise.hotspotMany') : t('exercise.hotspotOne')}</p>
      <Diagram
        diagram={exercise.diagram}
        overlay={exercise.regions.map((region, index) => {
          const { area } = region;
          const box =
            area.kind === 'rect'
              ? overlayBox(exercise.diagram, area.x, area.y, area.width, area.height)
              : overlayBox(exercise.diagram, area.cx - area.r, area.cy - area.r, area.r * 2, area.r * 2);
          const isSelected = selected.includes(region.id);
          const verdict = verdictOf(checked, region.id, isSelected);
          return (
            <button
              key={region.id}
              type="button"
              className={visual.region}
              style={box}
              data-shape={area.kind}
              data-verdict={verdict}
              aria-pressed={isSelected}
              aria-label={t('exercise.region', { number: index + 1 })}
              disabled={checked !== null}
              onClick={() => toggle(region.id)}
            >
              <span className={visual.regionBadge} aria-hidden="true">
                {verdict === 'wrong' ? '✗' : verdict === 'correct' ? '✓' : index + 1}
              </span>
            </button>
          );
        })}
      />
    </div>
  );
}
