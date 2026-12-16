import type { LessonResultDto } from '@frc/shared';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/Button.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { practiceUrl } from '../practice/practiceApi.ts';
import { gainedXp, ResultSummary } from './ResultSummary.tsx';

interface LessonResultProps {
  result: LessonResultDto;
  review: boolean;
  lessonSlug: string;
  onBack: () => void;
  onPracticeAgain: () => void;
}

export function LessonResult({ result, review, lessonSlug, onBack, onPracticeAgain }: LessonResultProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <ResultSummary
      title={review ? t('lesson.resultReviewTitle') : t('lesson.resultTitle')}
      stats={[
        { label: t('lesson.score'), value: t('lesson.scoreValue', { score: result.score }) },
        { label: t('lesson.xpEarned'), value: `+${gainedXp(result)}` },
      ]}
      note={result.perfect ? t('lesson.perfect') : null}
      rewards={result}
      noXp={t('lesson.noXp')}
      actions={
        <>
          <Button autoFocus onClick={onBack}>
            {t('lesson.backToPath')}
          </Button>
          {/* Exercises missed on the first try are due in practice at once. */}
          {!result.perfect && (
            <Button variant="secondary" onClick={() => navigate(practiceUrl({ scope: 'lesson', lessonSlug }))}>
              {t('practice.reviewMistakes')}
            </Button>
          )}
          <Button variant="secondary" onClick={onPracticeAgain}>
            {t('lesson.retryLesson')}
          </Button>
        </>
      }
    />
  );
}
