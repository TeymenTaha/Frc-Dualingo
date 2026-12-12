import type { ScenarioAnswer, ScenarioNodeView, ScenarioView } from '@frc/shared';
import { useState } from 'react';
import { Diagram } from '../../../components/content/Diagram.tsx';
import { InlineMarkdown } from '../../../components/content/Markdown.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { OptionButton } from '../OptionButton.tsx';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';
import visual from './visual.module.css';

/**
 * Walks the scenario graph on the client. Choices are final (no going back), and the ending's
 * text is only revealed by the server's graded result, shown in the feedback panel.
 */
export function Scenario({ exercise, onAnswerChange, checked }: ExerciseRendererProps<ScenarioView, ScenarioAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [path, setPath] = useState<string[]>([]);
  const nodes = new Map(exercise.nodes.map((node) => [node.id, node]));

  // Rebuild the visited steps from the chosen path.
  const steps: { nodeId: string; choiceId: string | null }[] = [];
  let currentId: string | undefined = exercise.start;
  for (const choiceId of path) {
    const node: ScenarioNodeView | undefined = currentId ? nodes.get(currentId) : undefined;
    const choice: { id: string; next: string } | undefined = node?.choices?.find((candidate) => candidate.id === choiceId);
    if (!node || !choice) break;
    steps.push({ nodeId: node.id, choiceId });
    currentId = choice.next;
  }
  const current = currentId ? nodes.get(currentId) : undefined;
  const finished = !current?.choices;

  function choose(choiceId: string, next: string) {
    const nextPath = [...path, choiceId];
    setPath(nextPath);
    onAnswerChange(nodes.get(next)?.choices ? null : { path: nextPath });
  }

  return (
    <div className={styles.stack}>
      {exercise.diagram && <Diagram diagram={exercise.diagram} />}
      <ol className={visual.story}>
        {steps.map(({ nodeId, choiceId }) => {
          const node = nodes.get(nodeId);
          const choice = node?.choices?.find((candidate) => candidate.id === choiceId);
          if (!node?.text || !choice) return null;
          const verdict = verdictOf(checked, choice.id, true);
          return (
            <li key={nodeId} className={visual.storyStep}>
              <InlineMarkdown source={localized(node.text)} />
              <p className={visual.storyChoice} data-verdict={verdict}>
                <span className={visual.storyChoiceLabel}>{t('exercise.scenarioChoice')}</span>{' '}
                <InlineMarkdown source={localized(choice.text)} />
                {verdict && <span aria-hidden="true">{verdict === 'wrong' ? ' ✗' : ' ✓'}</span>}
              </p>
            </li>
          );
        })}
      </ol>
      {!finished && current?.text && current.choices && (
        <div className={styles.stack} aria-live="polite">
          <div className={visual.storyCurrent}>
            <InlineMarkdown source={localized(current.text)} />
          </div>
          <p className={styles.instruction}>{t('exercise.scenarioHelp')}</p>
          <div className={styles.options}>
            {current.choices.map((choice) => (
              <OptionButton
                key={choice.id}
                selected={false}
                disabled={checked !== null}
                onClick={() => choose(choice.id, choice.next)}
              >
                <InlineMarkdown source={localized(choice.text)} />
              </OptionButton>
            ))}
          </div>
        </div>
      )}
      {finished && checked === null && <p className={styles.instruction}>{t('exercise.scenarioDone')}</p>}
    </div>
  );
}
