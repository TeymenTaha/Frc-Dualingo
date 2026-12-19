/**
 * Tiny markdown subset for lesson text, parsed into a tree that React renders as elements
 * (never as HTML, so content cannot inject markup).
 * Blocks: paragraphs, "- " / "1. " lists, ``` fenced code. Inline: `code`, **strong**,
 * [[concept:slug|text]] concept references (the text may contain `code`).
 */

export type Inline =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'concept'; slug: string; children: Inline[] };

export type Block =
  | { type: 'paragraph'; children: Inline[] }
  /** `start` is the first item's number (ordered lists only; "3. satır…" must not render as 1). */
  | { type: 'list'; ordered: boolean; start: number; items: Inline[][] }
  | { type: 'code'; language: string | null; value: string };

const INLINE = /`([^`]+)`|\*\*(.+?)\*\*|\[\[concept:([a-z0-9-]+)\|([^\]]+)\]\]/g;

export function parseInline(text: string): Inline[] {
  const result: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index;
    if (index > last) result.push({ type: 'text', value: text.slice(last, index) });
    if (match[1] !== undefined) result.push({ type: 'code', value: match[1] });
    else if (match[2] !== undefined) result.push({ type: 'strong', children: parseInline(match[2]) });
    else result.push({ type: 'concept', slug: match[3] ?? '', children: parseInline(match[4] ?? '') });
    last = index + match[0].length;
  }
  if (last < text.length) result.push({ type: 'text', value: text.slice(last) });
  return result;
}

/** Plain text of inline markdown (markers removed), e.g. for accessible labels. */
export function inlineText(source: string): string {
  const flatten = (nodes: Inline[]): string =>
    nodes.map((node) => (node.type === 'text' || node.type === 'code' ? node.value : flatten(node.children))).join('');
  return flatten(parseInline(source));
}

const UNORDERED = /^\s*[-*]\s+(.*)$/;
const ORDERED = /^\s*\d+[.)]\s+(.*)$/;
const ORDERED_START = /^\s*(\d+)[.)]/;

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) blocks.push({ type: 'paragraph', children: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? '';
    const fence = /^```\s*([\w-]*)\s*$/.exec(line);
    if (fence) {
      flush();
      const code: string[] = [];
      index++;
      while (index < lines.length && !/^```\s*$/.test(lines[index] ?? '')) code.push(lines[index++] ?? '');
      blocks.push({ type: 'code', language: fence[1] || null, value: code.join('\n') });
      continue;
    }
    const listMatch = UNORDERED.exec(line) ?? ORDERED.exec(line);
    if (listMatch) {
      flush();
      const ordered = !UNORDERED.test(line);
      const start = ordered ? Number(ORDERED_START.exec(line)?.[1] ?? 1) : 1;
      const items: Inline[][] = [];
      while (index < lines.length) {
        const item = (ordered ? ORDERED : UNORDERED).exec(lines[index] ?? '');
        if (!item) break;
        items.push(parseInline(item[1] ?? ''));
        index++;
      }
      index--;
      blocks.push({ type: 'list', ordered, start, items });
      continue;
    }
    if (line.trim() === '') flush();
    else paragraph.push(line.trim());
  }
  flush();
  return blocks;
}
