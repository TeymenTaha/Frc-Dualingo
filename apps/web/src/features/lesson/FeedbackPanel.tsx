import type { AnswerResultDto } from '@frc/shared';
import { InlineMarkdown, Markdown } from '../../components/content/Markdown.tsx';
import { CheckIcon } from '../../components/icons/StatusIcons.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './FeedbackPanel.module.css';

/** Result of a check: verdict (icon + words), targeted feedback and the explanation. */
export function FeedbackPanel({ answer }: { answer: AnswerResultDto<unknown> }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  return (
    <div className={styles.panel} data-correct={answer.correct} role="status" aria-live="polite">
      <p className={styles.verdict}>
        <span className={styles.icon} aria-hidden="true">
          {answer.correct ? <CheckIcon width={18} height={18} /> : '✗'}
        </span>
        {answer.correct ? t('exercise.correct') : t('exercise.incorrect')}
      </p>
      {answer.feedback.map((feedback, index) => (
        <p key={index} className={styles.feedback}>
          <InlineMarkdown source={localized(feedback)} />
        </p>
      ))}
      <div className={styles.explanation}>
        <Markdown source={localized(answer.explanation)} />
      </div>
      {!answer.correct && <p className={styles.retry}>{t('exercise.retryLater')}</p>}
    </div>
  );
}
