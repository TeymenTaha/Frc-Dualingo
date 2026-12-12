import { createContext, useContext } from 'react';

/**
 * Opens the knowledge card for a concept slug. Provided by the concepts feature; when absent,
 * concept references render as plain highlighted text.
 */
export const ConceptOpenerContext = createContext<((slug: string) => void) | null>(null);

export function useConceptOpener() {
  return useContext(ConceptOpenerContext);
}
