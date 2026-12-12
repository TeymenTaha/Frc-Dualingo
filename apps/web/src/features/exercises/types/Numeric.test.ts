import { describe, expect, it } from 'vitest';
import { parseNumber } from './Numeric.tsx';

describe('parseNumber', () => {
  it('accepts point and comma decimals', () => {
    expect(parseNumber('172.8')).toBe(172.8);
    expect(parseNumber(' 172,8 ')).toBe(172.8);
    expect(parseNumber('-0.25')).toBe(-0.25);
    expect(parseNumber('.5')).toBe(0.5);
    expect(parseNumber('1e3')).toBe(1000);
  });

  it('rejects anything that is not a plain number', () => {
    for (const raw of ['', 'abc', '1.2.3', '12 g', '1,000.5', 'Infinity', '--1']) expect(parseNumber(raw)).toBeNull();
  });
});
