import { Button } from '../../../components/ui/Button.tsx';
import { TextField } from '../../../components/ui/TextField.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { emptySource, type SourceDraft } from './lessonDraft.ts';
import styles from './LessonEditor.module.css';

/** The lesson's sources: where each fact comes from, with the version it depends on. */
export function SourcesEditor({
  sources,
  onChange,
}: {
  sources: SourceDraft[];
  onChange: (sources: SourceDraft[]) => void;
}) {
  const { t } = useTranslation();
  const update = (index: number, patch: Partial<SourceDraft>) =>
    onChange(sources.map((source, at) => (at === index ? { ...source, ...patch } : source)));
  return (
    <div className={styles.fields}>
      {sources.map((source, index) => (
        <fieldset key={index} className={styles.source}>
          <legend className={styles.muted}>{t('admin.editor.sourceN', { n: index + 1 })}</legend>
          <TextField
            label="URL"
            type="url"
            value={source.url}
            onChange={(event) => update(index, { url: event.target.value })}
          />
          <TextField
            label={t('admin.editor.sourceTitle')}
            value={source.title}
            onChange={(event) => update(index, { title: event.target.value })}
          />
          <div className={styles.pair}>
            <TextField
              label={t('admin.editor.sourceVersion')}
              hint={t('admin.editor.sourceVersionHint')}
              value={source.version}
              onChange={(event) => update(index, { version: event.target.value })}
            />
            <TextField
              label={t('admin.editor.sourceAccessed')}
              type="date"
              value={source.accessed}
              onChange={(event) => update(index, { accessed: event.target.value })}
            />
          </div>
          <Button type="button" variant="ghost" onClick={() => onChange(sources.filter((_, at) => at !== index))}>
            {t('admin.editor.removeSource')}
          </Button>
        </fieldset>
      ))}
      <Button type="button" variant="secondary" onClick={() => onChange([...sources, emptySource()])}>
        {t('admin.editor.addSource')}
      </Button>
    </div>
  );
}
