import { describe, expect, it } from 'vitest';
import { textBlockSchema } from './lessonSchema.ts';

describe('localized text', () => {
  it('rejects fields put inside it by mistake', () => {
    const image = { file: 'a.svg', alt: { en: 'A', tr: 'A' }, credit: 'me' };
    const misplaced = { kind: 'text', body: { en: 'Hi', tr: 'Selam', image } };
    expect(textBlockSchema.safeParse(misplaced).success).toBe(false);
    expect(textBlockSchema.safeParse({ kind: 'text', body: { en: 'Hi', tr: 'Selam' }, image }).success).toBe(true);
  });
});
