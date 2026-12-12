import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './SortableList.module.css';
import { useDndAccessibility } from './useDndAccessibility.ts';

interface SortableItem {
  id: string;
  /** Plain text used in accessible labels. */
  label: string;
  content: ReactNode;
  verdict?: 'correct' | 'wrong' | undefined;
}

interface SortableListProps {
  label: string;
  items: SortableItem[];
  disabled: boolean;
  mono?: boolean;
  onReorder: (ids: string[]) => void;
}

/**
 * Reorderable list: drag the handle (pointer or keyboard via dnd-kit) or use the up/down
 * buttons, which also serve as the touch- and screen-reader-friendly fallback.
 */
export function SortableList({ label, items, disabled, mono = false, onReorder }: SortableListProps) {
  const accessibility = useDndAccessibility('keyboard');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = items.map((item) => item.id);

  function move(from: number, to: number) {
    if (to < 0 || to >= ids.length) return;
    onReorder(arrayMove(ids, from, to));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  }

  return (
    <DndContext accessibility={accessibility} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy} disabled={disabled}>
        <ol className={styles.list} aria-label={label} translate={mono ? 'no' : undefined}>
          {items.map((item, index) => (
            <SortableRow
              key={item.id}
              item={item}
              index={index}
              count={items.length}
              disabled={disabled}
              mono={mono}
              onMove={(to) => move(index, to)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

interface SortableRowProps {
  item: SortableItem;
  index: number;
  count: number;
  disabled: boolean;
  mono: boolean;
  onMove: (to: number) => void;
}

function SortableRow({ item, index, count, disabled, mono, onMove }: SortableRowProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled,
  });

  return (
    <li
      ref={setNodeRef}
      className={`${styles.row} ${mono ? styles.mono : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-dragging={isDragging || undefined}
      data-verdict={item.verdict}
    >
      {!disabled && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={styles.handle}
          aria-label={t('exercise.dragItem', { item: item.label })}
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⠿</span>
        </button>
      )}
      <span className={styles.position} aria-hidden="true">
        {index + 1}
      </span>
      <span className={styles.content}>{item.content}</span>
      {item.verdict && (
        <span className={styles.verdict} aria-hidden="true">
          {item.verdict === 'correct' ? '✓' : '✗'}
        </span>
      )}
      {!disabled && (
        <span className={styles.moves}>
          <button
            type="button"
            className={styles.move}
            aria-label={t('exercise.moveUp', { item: item.label })}
            disabled={index === 0}
            onClick={() => onMove(index - 1)}
          >
            ↑
          </button>
          <button
            type="button"
            className={styles.move}
            aria-label={t('exercise.moveDown', { item: item.label })}
            disabled={index === count - 1}
            onClick={() => onMove(index + 1)}
          >
            ↓
          </button>
        </span>
      )}
    </li>
  );
}
