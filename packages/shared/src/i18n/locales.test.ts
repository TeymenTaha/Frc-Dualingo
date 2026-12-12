import { describe, expect, it } from 'vitest';
import { resolveLocale } from './locales.ts';

describe('resolveLocale', () => {
  it('matches the base language of a regional tag', () => {
    expect(resolveLocale(['tr-TR', 'en-US'])).toBe('tr');
  });

  it('skips unsupported languages', () => {
    expect(resolveLocale(['de-DE', 'en-GB'])).toBe('en');
  });

  it('falls back to the default locale', () => {
    expect(resolveLocale(['fr'])).toBe('en');
    expect(resolveLocale([])).toBe('en');
  });
});
