import { useState } from 'react';
import { Alert } from '../../../components/ui/Alert.tsx';
import { Button } from '../../../components/ui/Button.tsx';
import { Section } from '../../../components/ui/Section.tsx';
import { useErrorMessage } from '../../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { useExportLesson } from './lessonEditorApi.ts';
import styles from './LessonEditor.module.css';

interface ExportPanelProps {
  track: string;
  file: Record<string, unknown>;
  /** Problems found in the browser; the server checks again before handing out the file. */
  problems: string[];
  isNew: boolean;
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** The lesson's problems and the download of the checked file, with the steps to publish it. */
export function ExportPanel({ track, file, problems, isNew }: ExportPanelProps) {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();
  const exportLesson = useExportLesson();
  const [savedPath, setSavedPath] = useState<string | null>(null);
  const serverProblems = exportLesson.data?.problems ?? [];
  const shown = problems.length > 0 ? problems : serverProblems;
  const slug = String(file['slug'] ?? '');

  function handleExport() {
    setSavedPath(null);
    exportLesson.mutate(
      { track, lesson: file },
      {
        onSuccess: (result) => {
          if (result.text === null || result.path === null) return;
          download(`${slug}.json`, result.text);
          setSavedPath(result.path);
        },
      },
    );
  }

  return (
    <Section title={t('admin.editor.problemsTitle')}>
      {shown.length === 0 ? (
        <Alert tone="success">{t('admin.editor.noProblems')}</Alert>
      ) : (
        <ul className={styles.problems} aria-live="polite">
          {shown.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      {exportLesson.isError && <Alert tone="error">{errorMessage(exportLesson.error)}</Alert>}
      <div className={styles.actions}>
        <Button type="button" onClick={handleExport} disabled={problems.length > 0} loading={exportLesson.isPending}>
          {t('admin.editor.download')}
        </Button>
      </div>
      {savedPath && (
        <div className={styles.fields}>
          <Alert tone="success">{t('admin.editor.downloaded', { path: savedPath })}</Alert>
          {isNew && (
            <>
              <p>{t('admin.editor.newLessonSteps', { track })}</p>
              <pre className={styles.snippet}>
                {JSON.stringify(
                  { slug, title: { tr: 'TODO', en: 'TODO' }, description: { tr: 'TODO', en: 'TODO' } },
                  null,
                  2,
                )}
              </pre>
            </>
          )}
          <p className={styles.muted}>{t('admin.editor.publishSteps')}</p>
        </div>
      )}
    </Section>
  );
}
