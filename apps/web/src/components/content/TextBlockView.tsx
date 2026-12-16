import type { LocalizedText, TextBlockDto } from '@frc/shared';
import { CodeBlock } from './CodeBlock.tsx';
import { Markdown } from './Markdown.tsx';
import styles from './TextBlockView.module.css';

interface TextBlockViewProps {
  block: TextBlockDto;
  /** Picks the locale to show: the UI language when playing, the chosen one in the admin review. */
  text: (value: LocalizedText) => string;
}

/** A teaching block: text, then its image (with caption) and code. */
export function TextBlockView({ block, text }: TextBlockViewProps) {
  return (
    <>
      <Markdown source={text(block.body)} />
      {block.image && (
        <figure className={styles.figure}>
          <img className={styles.image} src={block.image.src} alt={text(block.image.alt)} loading="lazy" />
          {block.image.caption && <figcaption className={styles.caption}>{text(block.image.caption)}</figcaption>}
        </figure>
      )}
      {block.code && <CodeBlock code={block.code} />}
    </>
  );
}
