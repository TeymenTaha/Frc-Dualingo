import { Fragment, useMemo, type ReactNode } from 'react';
import { parseInline, parseMarkdown, type Inline } from '../../lib/markdown.ts';
import { CodeBlock } from './CodeBlock.tsx';
import { useConceptOpener } from './conceptLinks.ts';
import styles from './Markdown.module.css';

/** A concept reference: a button that opens its knowledge card when a card opener is provided. */
function ConceptReference({ slug, children }: { slug: string; children: ReactNode }) {
  const open = useConceptOpener();
  if (!open) return <span className={styles.concept}>{children}</span>;
  return (
    <button
      type="button"
      className={`${styles.concept} ${styles.conceptButton}`}
      aria-haspopup="dialog"
      onClick={() => open(slug)}
    >
      {children}
    </button>
  );
}

function renderInline(nodes: Inline[], links: boolean): ReactNode {
  return nodes.map((node, index) => {
    switch (node.type) {
      case 'text':
        return <Fragment key={index}>{node.value}</Fragment>;
      case 'code':
        return (
          <code key={index} className={styles.inlineCode}>
            {node.value}
          </code>
        );
      case 'strong':
        return <strong key={index}>{renderInline(node.children, links)}</strong>;
      case 'concept':
        return links ? (
          <ConceptReference key={index} slug={node.slug}>
            {renderInline(node.children, false)}
          </ConceptReference>
        ) : (
          <span key={index} className={styles.concept}>
            {renderInline(node.children, false)}
          </span>
        );
    }
  });
}

/**
 * Renders a single line of inline markdown (`code`, **strong**, concepts), e.g. in answer options.
 * Concepts are not clickable here: options are buttons themselves.
 */
export function InlineMarkdown({ source }: { source: string }) {
  const nodes = useMemo(() => parseInline(source), [source]);
  return <>{renderInline(nodes, false)}</>;
}

/** Renders lesson markdown (see lib/markdown.ts for the supported subset). */
export function Markdown({ source }: { source: string }) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  return (
    <div className={styles.markdown}>
      {blocks.map((block, index) => {
        if (block.type === 'paragraph') return <p key={index}>{renderInline(block.children, true)}</p>;
        if (block.type === 'code') return <CodeBlock key={index} code={block.value} />;
        const List = block.ordered ? 'ol' : 'ul';
        return (
          <List key={index} start={block.ordered && block.start !== 1 ? block.start : undefined}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{renderInline(item, true)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
