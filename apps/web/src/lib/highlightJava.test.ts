import { describe, expect, it } from 'vitest';
import { highlightJava } from './highlightJava.ts';

describe('highlightJava', () => {
  it('classifies tokens per line', () => {
    const lines = highlightJava('int x = 5; // five\nString s = "a";');
    expect(lines).toHaveLength(2);
    expect(lines[0]?.filter((token) => token.kind !== 'plain')).toEqual([
      { kind: 'keyword', text: 'int' },
      { kind: 'number', text: '5' },
      { kind: 'comment', text: '// five' },
    ]);
    expect(lines[1]?.map((token) => token.kind)).toContain('type');
    expect(lines[1]?.find((token) => token.kind === 'string')?.text).toBe('"a"');
  });

  it('splits multi-line comments and keeps slots', () => {
    const lines = highlightJava('/* a\nb */ {{x}} y');
    expect(lines[0]).toEqual([{ kind: 'comment', text: '/* a' }]);
    expect(lines[1]?.map((token) => token.kind)).toEqual(['comment', 'plain', 'slot', 'plain', 'plain']);
  });
});
