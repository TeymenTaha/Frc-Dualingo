import { useEffect, useRef } from 'react';
import { ConceptCard } from './ConceptCard.tsx';
import styles from './ConceptSheet.module.css';

interface ConceptSheetProps {
  stack: string[];
  lessonLinks: boolean;
  onOpenRelated: (slug: string) => void;
  onBack: () => void;
  onClose: () => void;
}

/**
 * Knowledge card container: a side panel on wide screens and a bottom sheet on narrow ones.
 * A native modal dialog, so focus trapping, Escape and focus return come from the browser.
 */
export function ConceptSheet({ stack, lessonLinks, onOpenRelated, onBack, onClose }: ConceptSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const slug = stack.at(-1) ?? null;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (slug !== null && !element.open) element.showModal();
    if (slug === null && element.open) element.close();
  }, [slug]);

  return (
    <dialog
      ref={dialog}
      className={styles.sheet}
      aria-labelledby="concept-title"
      onClose={onClose}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      {slug !== null && (
        <ConceptCard
          key={slug}
          slug={slug}
          lessonLinks={lessonLinks}
          canGoBack={stack.length > 1}
          onBack={onBack}
          onClose={() => dialog.current?.close()}
          onOpenRelated={onOpenRelated}
        />
      )}
    </dialog>
  );
}
