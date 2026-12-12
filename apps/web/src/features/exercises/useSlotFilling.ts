import { useState } from 'react';

/**
 * Tap-to-place state for filling blanks from a bank: tapping a bank item fills the active
 * (or first empty) blank; tapping a filled blank empties it and makes it active.
 */
export function useSlotFilling(blankIds: readonly string[], onChange: (filled: Record<string, number> | null) => void) {
  const [filled, setFilled] = useState<Record<string, number>>({});
  const [active, setActive] = useState<string | null>(blankIds[0] ?? null);

  function commit(next: Record<string, number>, nextActive: string | null) {
    setFilled(next);
    setActive(nextActive);
    onChange(blankIds.every((id) => next[id] !== undefined) ? next : null);
  }

  const firstEmpty = (state: Record<string, number>) => blankIds.find((id) => state[id] === undefined) ?? null;

  return {
    filled,
    active,
    used: new Set(Object.values(filled)),
    pick(index: number) {
      const target = active !== null && filled[active] === undefined ? active : firstEmpty(filled);
      if (target === null) return;
      const next = { ...filled, [target]: index };
      commit(next, firstEmpty(next));
    },
    /** Drag and drop: puts a bank item into a specific blank, replacing its content. */
    place(id: string, index: number) {
      const cleared = Object.fromEntries(Object.entries(filled).filter(([, value]) => value !== index));
      const next = { ...cleared, [id]: index };
      commit(next, firstEmpty(next));
    },
    tapSlot(id: string) {
      if (filled[id] === undefined) {
        setActive(id);
        return;
      }
      const next = Object.fromEntries(Object.entries(filled).filter(([key]) => key !== id));
      commit(next, id);
    },
  };
}
