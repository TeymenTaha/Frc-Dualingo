import type { AdminEditorContextDto } from '@frc/shared';
import { Link, useParams } from 'react-router';
import { Alert } from '../../../components/ui/Alert.tsx';
import { LoadError } from '../../../components/ui/LoadError.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import styles from '../admin.module.css';
import { draftFromFile, newLessonDraft } from './lessonDraft.ts';
import { LessonEditor } from './LessonEditor.tsx';
import { useEditorContext, useLessonSource } from './lessonEditorApi.ts';

/** /admin/content/editor/new and /admin/content/editor/:slug */
export function LessonEditorPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const context = useEditorContext();
  const source = useLessonSource(slug ?? null);
  const back = slug ? `/admin/content/lessons/${slug}` : '/admin/content';
  const failed = context.error ?? source.error;

  return (
    <>
      <Link to={back} className={styles.back}>
        ← {t('admin.content.back')}
      </Link>
      <Alert tone="info">{t('admin.editor.intro')}</Alert>
      {failed && (
        <LoadError error={failed} onRetry={() => void (context.isError ? context.refetch() : source.refetch())} />
      )}
      {!failed && (context.isPending || (slug && source.isPending)) && <Spinner label={t('common.loading')} />}
      {context.data &&
        (slug ? (
          source.data && <Editor context={context.data} slug={slug} file={source.data.file} track={source.data.track} />
        ) : (
          <Editor context={context.data} />
        ))}
    </>
  );
}

function Editor({
  context,
  slug,
  file,
  track,
}: {
  context: AdminEditorContextDto;
  slug?: string;
  file?: unknown;
  track?: string;
}) {
  return (
    <LessonEditor
      key={slug ?? 'new'}
      context={context}
      initialDraft={slug ? draftFromFile(file) : newLessonDraft('new-lesson')}
      initialTrack={track ?? context.tracks[0]?.slug ?? 'software'}
      isNew={!slug}
    />
  );
}
