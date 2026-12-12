import { useCallback, useState, type ReactNode } from 'react';
import { ConceptOpenerContext } from '../../components/content/conceptLinks.ts';
import { ConceptSheet } from './ConceptSheet.tsx';

/**
 * Makes concept references in lesson text open a knowledge card sheet.
 * `lessonLinks`: show a link to the introducing lesson (off inside the lesson player, where
 * leaving would abandon the attempt).
 */
export function ConceptCardProvider({ children, lessonLinks }: { children: ReactNode; lessonLinks: boolean }) {
  // Opened cards, the last one is shown; related concepts push, "back" pops.
  const [stack, setStack] = useState<string[]>([]);
  const open = useCallback((slug: string) => setStack([slug]), []);

  return (
    <ConceptOpenerContext value={open}>
      {children}
      <ConceptSheet
        stack={stack}
        lessonLinks={lessonLinks}
        onOpenRelated={(slug) => setStack((current) => [...current, slug])}
        onBack={() => setStack((current) => current.slice(0, -1))}
        onClose={() => setStack([])}
      />
    </ConceptOpenerContext>
  );
}
