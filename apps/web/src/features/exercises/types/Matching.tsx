import type { MatchingAnswer, MatchingView } from '@frc/shared';
import { useState } from 'react';
import { InlineMarkdown } from '../../../components/content/Markdown.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import type { ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';

export function Matching({ exercise, onAnswerChange, checked }: ExerciseRendererProps<MatchingView, MatchingAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [activeLeft, setActiveLeft] = useState<string | null>(null);

  // Pairs are numbered in left-column order so a match is shown by number, not by color alone.
  const pairNumber = (leftId: string) => exercise.left.findIndex((item) => item.id === leftId) + 1;
  const leftOfRight = (rightId: string) => Object.entries(pairs).find(([, right]) => right === rightId)?.[0];

  function commit(next: Record<string, string>) {
    setPairs(next);
    onAnswerChange(Object.keys(next).length === exercise.left.length ? { pairs: next } : null);
  }

  function tapLeft(id: string) {
    if (pairs[id]) {
      commit(Object.fromEntries(Object.entries(pairs).filter(([left]) => left !== id)));
      setActiveLeft(id);
      return;
    }
    setActiveLeft(activeLeft === id ? null : id);
  }

  function tapRight(id: string) {
    const owner = leftOfRight(id);
    if (owner) {
      commit(Object.fromEntries(Object.entries(pairs).filter(([left]) => left !== owner)));
      return;
    }
    if (!activeLeft) return;
    commit({ ...pairs, [activeLeft]: id });
    setActiveLeft(null);
  }

  const leftVerdict = (id: string) => (checked ? (checked.mistakes.includes(id) ? 'wrong' : 'correct') : undefined);

  return (
    <div className={styles.stack}>
      <p className={styles.instruction}>{t('exercise.matchingHelp')}</p>
      <div className={styles.twoColumns}>
        <div className={styles.column} role="group" aria-label={t('exercise.matchingLeft')}>
          {exercise.left.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.matchItem}
              aria-pressed={activeLeft === item.id}
              data-paired={pairs[item.id] ? true : undefined}
              data-verdict={leftVerdict(item.id)}
              disabled={checked !== null}
              onClick={() => tapLeft(item.id)}
            >
              {pairs[item.id] && <span className={styles.pairBadge}>{pairNumber(item.id)}</span>}
              <span>
                  <InlineMarkdown source={localized(item.text)} />
                </span>
              {pairs[item.id] && <span className="visually-hidden">{t('exercise.pairNumber', { number: pairNumber(item.id) })}</span>}
            </button>
          ))}
        </div>
        <div className={styles.column} role="group" aria-label={t('exercise.matchingRight')}>
          {exercise.right.map((item) => {
            const owner = leftOfRight(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={styles.matchItem}
                data-paired={owner ? true : undefined}
                data-verdict={owner ? leftVerdict(owner) : undefined}
                disabled={checked !== null || (!owner && activeLeft === null)}
                onClick={() => tapRight(item.id)}
              >
                {owner && <span className={styles.pairBadge}>{pairNumber(owner)}</span>}
                <span>
                  <InlineMarkdown source={localized(item.text)} />
                </span>
                {owner && <span className="visually-hidden">{t('exercise.pairNumber', { number: pairNumber(owner) })}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
