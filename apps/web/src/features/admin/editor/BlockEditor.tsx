import { SelectField } from '../../../components/ui/SelectField.tsx';
import { TextAreaField } from '../../../components/ui/TextAreaField.tsx';
import { TextField } from '../../../components/ui/TextField.tsx';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import {
  emptyImage,
  exerciseBlockProblems,
  type BlockDraft,
  type ExerciseBlockDraft,
  type TextBlockDraft,
} from './lessonDraft.ts';
import { LocalizedFields } from './LocalizedFields.tsx';
import styles from './LessonEditor.module.css';

interface BlockEditorProps {
  block: BlockDraft;
  mediaFiles: string[];
  onChange: (block: BlockDraft) => void;
}

/** Fields of the selected block. */
export function BlockEditor({ block, mediaFiles, onChange }: BlockEditorProps) {
  return block.kind === 'text' ? (
    <TextBlockFields block={block} mediaFiles={mediaFiles} onChange={onChange} />
  ) : (
    <ExerciseFields block={block} onChange={onChange} />
  );
}

function TextBlockFields({
  block,
  mediaFiles,
  onChange,
}: {
  block: TextBlockDraft;
  mediaFiles: string[];
  onChange: (block: TextBlockDraft) => void;
}) {
  const { t } = useTranslation();
  const { image } = block;
  return (
    <div className={styles.fields}>
      <LocalizedFields
        label={t('admin.editor.body')}
        value={block.body}
        multiline
        hint={t('admin.editor.bodyHint')}
        onChange={(body) => onChange({ ...block, body })}
      />
      <TextAreaField
        label={t('admin.editor.code')}
        mono
        rows={4}
        value={block.code}
        onChange={(event) => onChange({ ...block, code: event.target.value })}
      />
      <SelectField
        label={t('admin.editor.image')}
        value={image?.file ?? ''}
        onChange={(event) => {
          const file = event.target.value;
          onChange({ ...block, image: file ? { ...(image ?? emptyImage(file)), file } : null });
        }}
      >
        <option value="">{t('admin.editor.noImage')}</option>
        {image && !mediaFiles.includes(image.file) && <option value={image.file}>{image.file}</option>}
        {mediaFiles.map((file) => (
          <option key={file} value={file}>
            {file}
          </option>
        ))}
      </SelectField>
      {image && (
        <>
          <LocalizedFields
            label={t('admin.editor.alt')}
            value={image.alt}
            onChange={(alt) => onChange({ ...block, image: { ...image, alt } })}
          />
          <LocalizedFields
            label={t('admin.editor.caption')}
            value={image.caption}
            onChange={(caption) => onChange({ ...block, image: { ...image, caption } })}
          />
          <TextField
            label={t('admin.editor.credit')}
            value={image.credit}
            onChange={(event) => onChange({ ...block, image: { ...image, credit: event.target.value } })}
          />
        </>
      )}
    </div>
  );
}

function ExerciseFields({
  block,
  onChange,
}: {
  block: ExerciseBlockDraft;
  onChange: (block: ExerciseBlockDraft) => void;
}) {
  const { t } = useTranslation();
  const problems = exerciseBlockProblems(block);
  return (
    <div className={styles.fields}>
      <TextAreaField
        label={t('admin.editor.exerciseJson')}
        hint={t('admin.editor.exerciseJsonHint')}
        mono
        rows={18}
        spellCheck={false}
        value={block.json}
        error={problems.length > 0 ? t('admin.editor.blockProblems', { count: problems.length }) : undefined}
        onChange={(event) => onChange({ ...block, json: event.target.value })}
      />
      {problems.length > 0 && (
        <ul className={styles.problems}>
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
