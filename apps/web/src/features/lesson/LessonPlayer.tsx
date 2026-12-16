import type { LessonPlayDto } from '@frc/shared';
import { useNavigate } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ExercisePlayer } from './ExercisePlayer.tsx';
import { LessonResult } from './LessonResult.tsx';
import { useSubmitAnswer } from './lessonApi.ts';

interface LessonPlayerProps {
  lesson: LessonPlayDto;
  onPracticeAgain: () => void;
}

export function LessonPlayer({ lesson, onPracticeAgain }: LessonPlayerProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const submit = useSubmitAnswer(lesson.attemptId);
  const pathUrl = `/learn/${lesson.lesson.trackSlug}/${lesson.lesson.pathSlug}`;

  return (
    <ExercisePlayer
      blocks={lesson.blocks}
      submit={submit}
      trackSlugAt={() => lesson.lesson.trackSlug}
      labels={{
        close: t('lesson.close'),
        progress: t('lesson.progress'),
        badge: lesson.lesson.completed ? t('lesson.review') : null,
        exitTitle: t('lesson.exitTitle'),
        exitBody: t('lesson.exitBody'),
      }}
      exitUrl={pathUrl}
      renderResult={(result) => (
        <LessonResult
          result={result}
          review={lesson.lesson.completed}
          lessonSlug={lesson.lesson.slug}
          onBack={() => navigate(pathUrl)}
          onPracticeAgain={onPracticeAgain}
        />
      )}
    />
  );
}
