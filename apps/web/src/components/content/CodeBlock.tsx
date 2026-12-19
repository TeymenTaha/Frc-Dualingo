import { useMemo, type ReactNode } from 'react';
import { highlightJava, type Token } from '../../lib/highlightJava.ts';
import styles from './CodeBlock.module.css';

export interface CodeLineState {
  selected: boolean;
  /** Result after checking: marks the line right or wrong (with a symbol, not color alone). */
  verdict?: 'correct' | 'wrong' | undefined;
}

interface CodeBlockProps {
  code: string;
  /** Prose (an email, a post) instead of Java: no syntax colors, normal font, wrapped lines. */
  prose?: boolean | undefined;
  /** Renders `{{id}}` placeholders (e.g. answer slots). Without it they are shown as text. */
  renderSlot?: ((id: string) => ReactNode) | undefined;
  /** Makes lines toggle buttons (error detection). */
  selectableLines?:
    | {
        state: (lineNumber: number) => CodeLineState;
        onToggle: (lineNumber: number) => void;
        disabled: boolean;
        label: (lineNumber: number) => string;
      }
    | undefined;
}

function renderTokens(tokens: Token[], renderSlot: CodeBlockProps['renderSlot']): ReactNode {
  return tokens.map((token, index) => {
    if (token.kind === 'slot' && renderSlot) return <span key={index}>{renderSlot(token.text.slice(2, -2))}</span>;
    return (
      <span key={index} className={styles[token.kind]}>
        {token.text}
      </span>
    );
  });
}

/** Read-only Java code (or numbered prose lines) with line numbers and syntax colors. */
export function CodeBlock({ code, prose = false, renderSlot, selectableLines }: CodeBlockProps) {
  const lines = useMemo(
    (): Token[][] =>
      prose ? code.split('\n').map((text) => (text ? [{ kind: 'plain', text }] : [])) : highlightJava(code),
    [code, prose],
  );
  return (
    <div className={prose ? `${styles.code} ${styles.prose}` : styles.code} translate={prose ? undefined : 'no'}>
      {lines.map((tokens, index) => {
        const lineNumber = index + 1;
        const content = (
          <>
            <span className={styles.lineNumber} aria-hidden="true">
              {lineNumber}
            </span>
            <span className={styles.lineText}>{tokens.length > 0 ? renderTokens(tokens, renderSlot) : ' '}</span>
          </>
        );
        if (!selectableLines) {
          return (
            <div key={index} className={styles.line}>
              {content}
            </div>
          );
        }
        const state = selectableLines.state(lineNumber);
        return (
          <button
            key={index}
            type="button"
            className={`${styles.line} ${styles.selectable}`}
            aria-pressed={state.selected}
            aria-label={selectableLines.label(lineNumber)}
            data-verdict={state.verdict}
            disabled={selectableLines.disabled}
            onClick={() => selectableLines.onToggle(lineNumber)}
          >
            {content}
            {state.verdict && (
              <span className={styles.verdict} aria-hidden="true">
                {state.verdict === 'correct' ? '✓' : '✗'}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
