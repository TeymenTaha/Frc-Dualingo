import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';
import styles from './TokenBank.module.css';
import { useDndAccessibility } from './useDndAccessibility.ts';

const TOKEN = 'token:';
const SLOT = 'slot:';

/** Lets bank items be dragged onto blanks; tapping keeps working as the accessible fallback. */
export function TokenDragArea({ onDrop, children }: { onDrop: (slotId: string, index: number) => void; children: ReactNode }) {
  const accessibility = useDndAccessibility('tap');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  function handleDragEnd({ active, over }: DragEndEvent) {
    const token = String(active.id);
    const slot = over ? String(over.id) : '';
    if (token.startsWith(TOKEN) && slot.startsWith(SLOT)) onDrop(slot.slice(SLOT.length), Number(token.slice(TOKEN.length)));
  }
  return (
    <DndContext accessibility={accessibility} sensors={sensors} onDragEnd={handleDragEnd}>
      {children}
    </DndContext>
  );
}

interface TokenBankProps {
  label: string;
  tokens: readonly string[];
  /** Indexes already placed in a slot (shown as used). */
  used: ReadonlySet<number>;
  disabled: boolean;
  mono?: boolean;
  onPick: (index: number) => void;
}

/** Word/token bank: tap to fill the active blank, or drag onto any blank. */
export function TokenBank({ label, tokens, used, disabled, mono = false, onPick }: TokenBankProps) {
  return (
    <div className={styles.bank} role="group" aria-label={label}>
      {tokens.map((token, index) => (
        <Token
          key={index}
          index={index}
          text={token}
          used={used.has(index)}
          disabled={disabled}
          mono={mono}
          onPick={() => onPick(index)}
        />
      ))}
    </div>
  );
}

interface TokenProps {
  index: number;
  text: string;
  used: boolean;
  disabled: boolean;
  mono: boolean;
  onPick: () => void;
}

function Token({ index, text, used, disabled, mono, onPick }: TokenProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `${TOKEN}${index}`,
    disabled: disabled || used,
  });
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      type="button"
      className={`${styles.token} ${mono ? styles.mono : ''}`}
      style={{ transform: CSS.Translate.toString(transform) }}
      disabled={disabled || used}
      aria-hidden={used || undefined}
      data-used={used || undefined}
      data-dragging={isDragging || undefined}
      onClick={onPick}
    >
      {text}
    </button>
  );
}

interface SlotProps {
  id: string;
  label: string;
  value: string | null;
  active: boolean;
  verdict?: 'correct' | 'wrong' | undefined;
  disabled: boolean;
  mono?: boolean;
  emptyLabel: string;
  onClick: () => void;
}

/** A blank: tap to select it (empty) or to return its token to the bank (filled); also a drop target. */
export function Slot({ id, label, value, active, verdict, disabled, mono = false, emptyLabel, onClick }: SlotProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `${SLOT}${id}`, disabled });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`${styles.slot} ${mono ? styles.mono : ''}`}
      aria-label={`${label}: ${value ?? emptyLabel}`}
      data-active={active || isOver || undefined}
      data-filled={value !== null || undefined}
      data-verdict={verdict}
      disabled={disabled}
      onClick={onClick}
    >
      {value ?? ' '}
      {verdict === 'wrong' && <span aria-hidden="true"> ✗</span>}
    </button>
  );
}
