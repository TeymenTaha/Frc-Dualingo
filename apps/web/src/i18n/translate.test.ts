import { describe, expect, it } from 'vitest';
import { en } from './locales/en.ts';
import { tr } from './locales/tr.ts';
import { translate } from './translate.ts';

function collectKeys(node: object, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : collectKeys(value as object, `${prefix}${key}.`),
  );
}

describe('translate', () => {
  it('resolves nested keys', () => {
    expect(translate(en, 'nav.learn')).toBe('Learn');
    expect(translate(tr, 'nav.learn')).toBe('Öğren');
  });

  it('interpolates parameters and leaves unknown placeholders intact', () => {
    expect(translate(en, 'planned.notice', { phase: 3 })).toBe(
      'This page is planned for phase 3 of development.',
    );
    expect(translate(en, 'planned.notice')).toContain('{phase}');
  });
});

describe('dictionaries', () => {
  it('have identical keys in every locale', () => {
    expect(collectKeys(tr).sort()).toEqual(collectKeys(en).sort());
  });

  it('have no empty strings', () => {
    for (const dictionary of [en, tr]) {
      for (const key of collectKeys(dictionary)) {
        expect(translate(dictionary, key as never).trim(), key).not.toBe('');
      }
    }
  });

  it('uses the singular form for a count of one when it exists', () => {
    expect(translate(en, 'gamification.days', { count: 1 })).toBe('1 day');
    expect(translate(en, 'gamification.days', { count: 2 })).toBe('2 days');
    expect(translate(en, 'gamification.streak', { count: 1 })).toBe('Streak');
  });
});
