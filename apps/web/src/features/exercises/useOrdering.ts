import { useState } from 'react';

/**
 * Draft for ordering exercises: starts in the server's shuffled order and reports an answer only
 * after the learner has moved something, so an untouched list is never submitted by accident.
 */
export function useOrdering(initial: readonly string[], onChange: (order: string[]) => void) {
  const [order, setOrder] = useState<string[]>([...initial]);
  return {
    order,
    reorder(next: string[]) {
      setOrder(next);
      onChange(next);
    },
  };
}
