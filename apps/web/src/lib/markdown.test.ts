import { describe, expect, it } from 'vitest';
import { inlineText, parseInline, parseMarkdown } from './markdown.ts';

describe('parseInline', () => {
  it('extracts plain text from inline markdown', () => {
    expect(inlineText('Sabit (`final`) and **bold [[concept:x|`int`]]**')).toBe('Sabit (final) and bold int');
  });

  it('allows inline code inside concept references', () => {
    expect(parseInline('A [[concept:int-type|`int`]] value')).toEqual([
      { type: 'text', value: 'A ' },
      { type: 'concept', slug: 'int-type', children: [{ type: 'code', value: 'int' }] },
      { type: 'text', value: ' value' },
    ]);
  });

  it('parses code, strong and concept references', () => {
    expect(parseInline('Use `int` for **whole [[concept:integer|numbers]]**.')).toEqual([
      { type: 'text', value: 'Use ' },
      { type: 'code', value: 'int' },
      { type: 'text', value: ' for ' },
      {
        type: 'strong',
        children: [
          { type: 'text', value: 'whole ' },
          { type: 'concept', slug: 'integer', children: [{ type: 'text', value: 'numbers' }] },
        ],
      },
      { type: 'text', value: '.' },
    ]);
  });

  it('keeps markup-looking text as text', () => {
    expect(parseInline('<b>hi</b>')).toEqual([{ type: 'text', value: '<b>hi</b>' }]);
  });
});

describe('parseMarkdown', () => {
  it('splits paragraphs, lists and fenced code', () => {
    const blocks = parseMarkdown('First line\nsame paragraph.\n\n- one\n- two\n\n```java\nint x = 1;\n```\n1. a\n2. b');
    expect(blocks).toEqual([
      { type: 'paragraph', children: [{ type: 'text', value: 'First line same paragraph.' }] },
      {
        type: 'list',
        ordered: false,
        start: 1,
        items: [[{ type: 'text', value: 'one' }], [{ type: 'text', value: 'two' }]],
      },
      { type: 'code', language: 'java', value: 'int x = 1;' },
      {
        type: 'list',
        ordered: true,
        start: 1,
        items: [[{ type: 'text', value: 'a' }], [{ type: 'text', value: 'b' }]],
      },
    ]);
  });

  it('keeps the first number of an ordered list', () => {
    expect(parseMarkdown('3. satır belirsiz.')).toEqual([
      { type: 'list', ordered: true, start: 3, items: [[{ type: 'text', value: 'satır belirsiz.' }]] },
    ]);
  });
});
