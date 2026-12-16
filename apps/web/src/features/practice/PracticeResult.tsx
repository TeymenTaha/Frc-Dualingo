import type { PracticeResultDto } from '@frc/shared';
import { Button } from '../../components/ui/Button.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { gainedXp, ResultSummary } from '../lesson/ResultSummary.tsx';

interface PracticeResultProps {
  result: PracticeResultDto;
  onBack: () => void;
  onContinue: () => void;
}

export function PracticeResult({ result, onBack, onContinue }: PracticeResultProps) {
  const { t } = useTranslation();
  return (
    <ResultSummary
      title={t('practice.resultTitle')}
      stats={[
        {
          label: t('lesson.score'),
          value: t('practice.firstTryValue', { correct: result.firstTryCorrect, total: result.exercises }),
        },
        { label: t('lesson.xpEarned'), value: `+${gainedXp(result)}` },
      ]}
      note={result.remaining > 0 ? t('practice.remaining', { count: result.remaining }) : t('practice.allDone')}
      rewards={result}
      noXp={t('practice.noXp')}
      actions={
        <>
          <Button autoFocus onClick={onBack}>
            {t('practice.back')}
          </Button>
          {result.remaining > 0 && (
            <Button variant="secondary" onClick={onContinue}>
              {t('practice.continue')}
            </Button>
          )}
        </>
      }
    />
  );
}
