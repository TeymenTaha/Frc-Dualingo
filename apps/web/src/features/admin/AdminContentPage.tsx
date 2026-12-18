import type { AdminContentLessonDto, AdminContentTrackDto } from '@frc/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useAdminContent } from './adminApi.ts';
import styles from './admin.module.css';
import { ContentBadges } from './ContentBadges.tsx';

/** Content tree with lesson statistics: /admin/content (read only; content lives in content/). */
export function AdminContentPage() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const content = useAdminContent();
  const [trackSlug, setTrackSlug] = useState<string | null>(null);

  if (content.isPending) return <Spinner label={t('common.loading')} />;
  if (content.isError) return <LoadError error={content.error} onRetry={() => void content.refetch()} />;
  const { tracks } = content.data;
  const track = tracks.find((entry) => entry.slug === trackSlug) ?? tracks[0];

  return (
    <>
      <div className={styles.actions}>
        <p className={styles.muted}>{t('admin.content.readOnly')}</p>
        <Link to="/admin/content/editor/new">+ {t('admin.editor.newLesson')}</Link>
      </div>
      <SegmentedControl
        label={t('tracks.selectLabel')}
        options={tracks.map((entry) => ({ value: entry.slug, label: localized(entry.name) }))}
        value={track?.slug ?? ''}
        onChange={setTrackSlug}
      />
      {track && <TrackContent track={track} />}
    </>
  );
}

function TrackContent({ track }: { track: AdminContentTrackDto }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  if (track.paths.length === 0) return <p className={styles.muted}>{t('admin.content.noPaths')}</p>;
  return (
    <>
      {track.paths.map((path) => (
        <Section key={path.slug} title={localized(path.title)}>
          {path.archived && <ContentBadges archived />}
          {path.stages.map((stage) => (
            <div key={stage.slug}>
              <h3 className={styles.subheading}>
                {localized(stage.title)} {stage.archived && <ContentBadges archived />}
              </h3>
              <ul className={styles.list}>
                {stage.lessons.map((lesson) => (
                  <LessonRow key={lesson.slug} lesson={lesson} />
                ))}
              </ul>
            </div>
          ))}
        </Section>
      ))}
    </>
  );
}

function LessonRow({ lesson }: { lesson: AdminContentLessonDto }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const rate = lesson.starters > 0 ? Math.round((lesson.completers / lesson.starters) * 100) : null;
  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <span className={styles.rowTitle}>
          {lesson.hasBody ? (
            <Link to={`/admin/content/lessons/${lesson.slug}`}>{localized(lesson.title)}</Link>
          ) : (
            localized(lesson.title)
          )}
          <ContentBadges archived={lesson.archived} noBody={!lesson.hasBody} />
        </span>
        <span className={styles.rowMeta}>{t('admin.content.exercises', { count: lesson.exercises })}</span>
      </div>
      <span className={styles.rowMeta}>
        {t('admin.content.funnel', { starters: lesson.starters, completers: lesson.completers })}
        {rate !== null && ` (${rate}%)`}
        {lesson.averageBestScore !== null &&
          ` · ${t('admin.content.averageScore', { score: lesson.averageBestScore })}`}
      </span>
    </li>
  );
}
