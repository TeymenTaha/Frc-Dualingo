/** Minimal Java tokenizer for read-only syntax coloring (not a parser). */

export type TokenKind = 'comment' | 'string' | 'number' | 'keyword' | 'annotation' | 'type' | 'slot' | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set(
  (
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends final ' +
    'finally float for goto if implements import instanceof int interface long native new package private protected ' +
    'public return short static strictfp super switch synchronized this throw throws transient try void volatile while ' +
    'var record yield true false null'
  ).split(' '),
);

const TOKEN =
  /(\{\{[a-z0-9-]+\}\})|(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@[A-Za-z_]\w*)|(\b\d[\d_]*(?:\.\d+)?[dDfFlL]?\b)|([A-Za-z_$][\w$]*)/g;

function classify(match: RegExpMatchArray): TokenKind {
  if (match[1]) return 'slot';
  if (match[2]) return 'comment';
  if (match[3]) return 'string';
  if (match[4]) return 'annotation';
  if (match[5]) return 'number';
  const word = match[6] ?? '';
  if (KEYWORDS.has(word)) return 'keyword';
  return /^[A-Z]/.test(word) ? 'type' : 'plain';
}

/** Tokens per line; `{{id}}` placeholders become `slot` tokens. */
export function highlightJava(code: string): Token[][] {
  const lines: Token[][] = [[]];
  const push = (kind: TokenKind, text: string) => {
    const parts = text.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines[lines.length - 1]?.push({ kind, text: part });
    });
  };
  let last = 0;
  for (const match of code.matchAll(TOKEN)) {
    if (match.index > last) push('plain', code.slice(last, match.index));
    push(classify(match), match[0]);
    last = match.index + match[0].length;
  }
  if (last < code.length) push('plain', code.slice(last));
  return lines;
}
