import { lessonDraftProblems, type AdminEditorContextDto, type ExerciseType } from '@frc/shared';
import { useMemo, useState, type CSSProperties } from 'react';
import { Button } from '../../../components/ui/Button.tsx';
import { Section } from '../../../components/ui/Section.tsx';
import { SelectField } from '../../../components/ui/SelectField.tsx';
import { TextField } from '../../../components/ui/TextField.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { trackAccent } from '../../tracks/trackAccent.ts';
import { BlockEditor } from './BlockEditor.tsx';
import { BlockPreview } from './BlockPreview.tsx';
import { EXERCISE_TYPES } from './exerciseTemplates.ts';
import { ExportPanel } from './ExportPanel.tsx';
import {
  draftToFile,
  emptyTextBlock,
  freeExerciseKey,
  moveBlock,
  newExerciseBlock,
  parseJson,
  type BlockDraft,
  type LessonDraft,
} from './lessonDraft.ts';
import styles from './LessonEditor.module.css';
import { SourcesEditor } from './SourcesEditor.tsx';

interface LessonEditorProps {
  context: AdminEditorContextDto;
  initialDraft: LessonDraft;
  initialTrack: string;
  isNew: boolean;
}

/** Block editor: block list, fields of the selected block, its live preview and the lesson's problems. */
export function LessonEditor({ context, initialDraft, initialTrack, isNew }: LessonEditorProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [draft, setDraft] = useState(initialDraft);
  const [track, setTrack] = useState(initialTrack);
  const [selectedId, setSelectedId] = useState(initialDraft.blocks[0]?.id ?? null);
  const [newType, setNewType] = useState<ExerciseType>('multiple-choice');

  const known = useMemo(
    () => ({
      conceptSlugs: new Set(context.concepts.map((concept) => concept.slug)),
      mediaFiles: new Set(context.media.map((media) => media.file)),
    }),
    [context],
  );
  const file = useMemo(() => draftToFile(draft), [draft]);
  const problems = useMemo(() => lessonDraftProblems(file, known), [file, known]);
  const mediaUrls = useMemo(() => new Map(context.media.map((media) => [media.file, media.url])), [context]);

  const selectedIndex = draft.blocks.findIndex((block) => block.id === selectedId);
  const selected = draft.blocks[selectedIndex];
  const setBlocks = (blocks: BlockDraft[]) => setDraft({ ...draft, blocks });

  function addBlock(block: BlockDraft) {
    const at = selectedIndex === -1 ? draft.blocks.length : selectedIndex + 1;
    setBlocks([...draft.blocks.slice(0, at), block, ...draft.blocks.slice(at)]);
    setSelectedId(block.id);
  }

  function removeSelected() {
    if (!selected) return;
    const rest = draft.blocks.filter((block) => block.id !== selected.id);
    setBlocks(rest);
    setSelectedId(rest[Math.min(selectedIndex, rest.length - 1)]?.id ?? null);
  }

  return (
    <div className={styles.editor} style={{ '--track-color': trackAccent(track) } as CSSProperties}>
      <Section title={t('admin.editor.lesson')}>
        <div className={styles.pair}>
          <TextField
            label={t('admin.editor.slug')}
            hint={isNew ? t('admin.editor.slugHint') : undefined}
            value={draft.slug}
            readOnly={!isNew}
            onChange={(event) => setDraft({ ...draft, slug: event.target.value })}
          />
          <SelectField
            label={t('admin.editor.track')}
            value={track}
            disabled={!isNew}
            onChange={(event) => setTrack(event.target.value)}
          >
            {context.tracks.map((option) => (
              <option key={option.slug} value={option.slug}>
                {localized(option.name)}
              </option>
            ))}
          </SelectField>
        </div>
      </Section>

      <Section title={t('admin.editor.sources')}>
        <SourcesEditor sources={draft.sources} onChange={(sources) => setDraft({ ...draft, sources })} />
      </Section>

      <Section title={t('admin.editor.blocks')}>
        <div className={styles.workspace}>
          <div className={styles.blockList}>
            <ol className={styles.blocks}>
              {draft.blocks.map((block, index) => (
                <li key={block.id}>
                  <button
                    type="button"
                    className={styles.blockButton}
                    aria-current={block.id === selectedId ? 'true' : undefined}
                    onClick={() => setSelectedId(block.id)}
                  >
                    <span className={styles.blockIndex}>{index + 1}</span>
                    <span className={styles.blockLabel}>{blockLabel(block, t('admin.editor.textBlock'))}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className={styles.actions}>
              <Button
                type="button"
                variant="ghost"
                disabled={selectedIndex <= 0}
                onClick={() => setBlocks(moveBlock(draft.blocks, selectedIndex, -1))}
              >
                ↑ {t('admin.editor.moveUp')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={selectedIndex === -1 || selectedIndex === draft.blocks.length - 1}
                onClick={() => setBlocks(moveBlock(draft.blocks, selectedIndex, 1))}
              >
                ↓ {t('admin.editor.moveDown')}
              </Button>
              <Button type="button" variant="danger" disabled={!selected} onClick={removeSelected}>
                {t('admin.editor.removeBlock')}
              </Button>
            </div>
            <div className={styles.addRow}>
              <Button type="button" variant="secondary" onClick={() => addBlock(emptyTextBlock())}>
                + {t('admin.editor.addText')}
              </Button>
              <SelectField
                label={t('admin.editor.exerciseType')}
                value={newType}
                onChange={(event) => setNewType(event.target.value as ExerciseType)}
              >
                {EXERCISE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </SelectField>
              <Button
                type="button"
                variant="secondary"
                onClick={() => addBlock(newExerciseBlock(newType, freeExerciseKey(draft)))}
              >
                + {t('admin.editor.addExercise')}
              </Button>
            </div>
          </div>

          {selected ? (
            <>
              <div className={styles.blockFields}>
                <h3 className={styles.panelTitle}>{t('admin.editor.blockN', { n: selectedIndex + 1 })}</h3>
                <BlockEditor
                  key={selected.id}
                  block={selected}
                  mediaFiles={context.media.map((media) => media.file)}
                  onChange={(block) =>
                    setBlocks(draft.blocks.map((current) => (current.id === block.id ? block : current)))
                  }
                />
              </div>
              <div className={styles.preview} aria-label={t('admin.editor.preview')} role="region">
                <h3 className={styles.panelTitle}>{t('admin.editor.preview')}</h3>
                <BlockPreview block={selected} mediaUrl={(name) => mediaUrls.get(name) ?? ''} />
              </div>
            </>
          ) : (
            <p className={styles.muted}>{t('admin.editor.noBlocks')}</p>
          )}
        </div>
      </Section>

      <ExportPanel track={track} file={file} problems={problems} isNew={isNew} />
    </div>
  );
}

function blockLabel(block: BlockDraft, textLabel: string): string {
  if (block.kind === 'text') return `${textLabel}: ${block.body.tr.slice(0, 40) || '…'}`;
  const exercise = parseJson(block.json).value as { key?: unknown; type?: unknown } | undefined;
  return `${String(exercise?.type ?? '?')} · ${String(exercise?.key ?? '?')}`;
}
