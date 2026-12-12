import { Fragment, useMemo, type ReactNode } from 'react';
import { parseInline, parseMarkdown, type Inline } from '../../lib/markdown.ts';
import { CodeBlock } from './CodeBlock.tsx';
import styles from './Markdown.module.css';

function renderInline(nodes: Inline[]): ReactNode {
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
        return <strong key={index}>{renderInline(node.children)}</strong>;
      case 'concept':
        // Knowledge cards open from here in Phase 5.
        return (
          <span key={index} className={styles.concept} data-concept={node.slug}>
            {node.text}
          </span>
        );
    }
  });
}

/** Renders a single line of inline markdown (`code`, **strong**, concepts), e.g. in answer options. */
export function InlineMarkdown({ source }: { source: string }) {
  const nodes = useMemo(() => parseInline(source), [source]);
  return <>{renderInline(nodes)}</>;
}

/** Renders lesson markdown (see lib/markdown.ts for the supported subset). */
export function Markdown({ source }: { source: string }) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  return (
    <div className={styles.markdown}>
      {blocks.map((block, index) => {
        if (block.type === 'paragraph') return <p key={index}>{renderInline(block.children)}</p>;
        if (block.type === 'code') return <CodeBlock key={index} code={block.value} />;
        const List = block.ordered ? 'ol' : 'ul';
        return (
          <List key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{renderInline(item)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
