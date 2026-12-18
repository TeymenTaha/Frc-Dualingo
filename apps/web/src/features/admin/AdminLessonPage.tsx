import type { AdminExerciseStatsDto, AdminLessonDto, Locale } from '@frc/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { TextBlockView } from '../../components/content/TextBlockView.tsx';
import { InlineMarkdown, Markdown } from '../../components/content/Markdown.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useAdminLesson } from './adminApi.ts';
import styles from './admin.module.css';
import lessonStyles from './AdminLessonPage.module.css';
import { ContentBadges } from './ContentBadges.tsx';

/** Below this first-try accuracy (with enough attempts) an exercise is flagged for review. */
const HARD_RATE = 0.5;
const MIN_ATTEMPTS_FOR_FLAG = 5;

/**
 * Lesson review: /admin/content/lessons/:slug. Shows the authored text in either language with
 * per-exercise accuracy. Concept references render as plain text, so reviewing records nothing.
 */
export function AdminLessonPage() {
  const { t } = useTranslation();
  const { slug = '' } = useParams();
  const lesson = useAdminLesson(slug);
  return (
    <>
      <Link to="/admin/content" className={styles.back}>
        ← {t('admin.content.back')}
      </Link>
      {lesson.isPending && <Spinner label={t('common.loading')} />}
      {lesson.isError && <LoadError error={lesson.error} onRetry={() => void lesson.refetch()} />}
      {lesson.data && <LessonReview lesson={lesson.data} />}
    </>
  );
}

function LessonReview({ lesson }: { lesson: AdminLessonDto }) {
  const { t, locale } = useTranslation();
  const [contentLocale, setContentLocale] = useState<Locale>(locale);
  const text = (value: Record<Locale, string>) => value[contentLocale];
  const rate = lesson.stats.starters > 0 ? Math.round((lesson.stats.completers / lesson.stats.starters) * 100) : null;

  return (
    <>
      <Section>
        <p className={styles.muted}>{[lesson.trackName, lesson.pathTitle, lesson.stageTitle].map(text).join(' › ')}</p>
        <h2 className={styles.rowTitle}>
          {text(lesson.title)} <ContentBadges archived={lesson.archived} />
        </h2>
        <Link to={`/admin/content/editor/${lesson.slug}`}>{t('admin.editor.edit')}</Link>
        <p>{text(lesson.description)}</p>
        <dl className={styles.facts}>
          <div>
            <dt>{t('admin.content.startersLabel')}</dt>
            <dd>{lesson.stats.starters}</dd>
          </div>
          <div>
            <dt>{t('admin.content.completersLabel')}</dt>
            <dd>
              {lesson.stats.completers}
              {rate !== null && ` (${rate}%)`}
            </dd>
          </div>
          <div>
            <dt>{t('admin.content.averageScoreLabel')}</dt>
            <dd>{lesson.stats.averageBestScore ?? '–'}</dd>
          </div>
        </dl>
        <SegmentedControl
          label={t('admin.content.languageLabel')}
          options={[
            { value: 'tr', label: t('locales.tr') },
            { value: 'en', label: t('locales.en') },
          ]}
          value={contentLocale}
          onChange={setContentLocale}
        />
      </Section>

      <ol className={lessonStyles.blocks} lang={contentLocale}>
        {lesson.blocks.map((block, index) => (
          <li key={index} className={lessonStyles.block}>
            {block.kind === 'text' ? (
              <TextBlockView block={block} text={text} />
            ) : (
              <ExerciseReview exercise={block.exercise} text={text} />
            )}
          </li>
        ))}
      </ol>

      {lesson.concepts.length > 0 && (
        <Section title={t('admin.content.concepts')}>
          <ul className={lessonStyles.inline}>
            {lesson.concepts.map((concept) => (
              <li key={concept.slug}>{text(concept.title)}</li>
            ))}
          </ul>
        </Section>
      )}
      {lesson.sources.length > 0 && (
        <Section title={t('admin.content.sources')}>
          <ul className={lessonStyles.sources}>
            {lesson.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer noopener">
                  {source.title}
                </a>
                {source.version && ` · ${source.version}`}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function ExerciseReview({
  exercise,
  text,
}: {
  exercise: AdminExerciseStatsDto;
  text: (value: Record<Locale, string>) => string;
}) {
  const { t } = useTranslation();
  const rate = exercise.firstTryCorrectRate;
  const hard = rate !== null && rate < HARD_RATE && exercise.attempts >= MIN_ATTEMPTS_FOR_FLAG;
  return (
    <div className={lessonStyles.exercise}>
      <p className={styles.rowTitle}>
        <span className={lessonStyles.type}>{t(`admin.exerciseTypes.${exercise.type}`)}</span>
        {hard && <span className={lessonStyles.hard}>{t('admin.content.hard')}</span>}
      </p>
      <Markdown source={text(exercise.prompt)} />
      <p className={styles.muted}>
        <strong>{t('admin.content.explanation')}:</strong> <InlineMarkdown source={text(exercise.explanation)} />
      </p>
      <p className={styles.rowMeta}>
        {rate === null
          ? t('admin.content.noAnswers')
          : t('admin.content.exerciseStats', {
              rate: Math.round(rate * 100),
              attempts: exercise.attempts,
              answers: exercise.answers,
            })}
      </p>
    </div>
  );
}
