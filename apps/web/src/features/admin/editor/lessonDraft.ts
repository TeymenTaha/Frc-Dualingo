import { exerciseSchema, type ExerciseType, type LocalizedText } from '@frc/shared';
import { exerciseTemplate } from './exerciseTemplates.ts';

/*
 * Editable form of a lesson file. Text blocks are edited field by field; exercises as JSON text, so
 * every exercise type (diagrams, wiring boards, scenarios) can be edited without a form of its own.
 * A draft turns back into the file object with `draftToFile`; checking that object is the shared
 * `lessonDraftProblems`, the same rules `content:check` applies.
 */

/** Key order of the object a draft part was read from, so an unchanged lesson exports unchanged. */
type KeyOrder = readonly string[];

export interface SourceDraft {
  keys?: KeyOrder;
  url: string;
  title: string;
  version: string;
  accessed: string;
}

export interface ImageDraft {
  keys?: KeyOrder;
  file: string;
  alt: LocalizedText;
  caption: LocalizedText;
  credit: string;
}

export interface TextBlockDraft {
  /** Stable id for React keys and selection; not part of the file. */
  id: string;
  kind: 'text';
  keys?: KeyOrder;
  body: LocalizedText;
  code: string;
  image: ImageDraft | null;
}

export interface ExerciseBlockDraft {
  id: string;
  kind: 'exercise';
  json: string;
}

export type BlockDraft = TextBlockDraft | ExerciseBlockDraft;

export interface LessonDraft {
  keys?: KeyOrder;
  slug: string;
  sources: SourceDraft[];
  blocks: BlockDraft[];
}

let nextId = 0;
const newId = () => `block-${(nextId += 1)}`;

const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
const string = (value: unknown): string => (typeof value === 'string' ? value : '');
function localized(value: unknown): LocalizedText {
  const text = record(value);
  return inOrder(Object.keys(text), { en: string(text['en']), tr: string(text['tr']) }) as unknown as LocalizedText;
}
const today = () => new Date().toISOString().slice(0, 10);

export const emptySource = (): SourceDraft => ({ url: '', title: '', version: '', accessed: today() });

export const emptyTextBlock = (): TextBlockDraft => ({
  id: newId(),
  kind: 'text',
  body: { en: '', tr: '' },
  code: '',
  image: null,
});

export const emptyImage = (file: string): ImageDraft => ({
  file,
  alt: { en: '', tr: '' },
  caption: { en: '', tr: '' },
  credit: '',
});

export function newExerciseBlock(type: ExerciseType, key: string): ExerciseBlockDraft {
  return { id: newId(), kind: 'exercise', json: JSON.stringify(exerciseTemplate(type, key), null, 2) };
}

/** A blank lesson: one teaching block and one multiple-choice exercise. */
export function newLessonDraft(slug: string): LessonDraft {
  return {
    slug,
    sources: [emptySource()],
    blocks: [emptyTextBlock(), newExerciseBlock('multiple-choice', 'question-1')],
  };
}

/** Reads a lesson file leniently: whatever is malformed shows up as a problem after `draftToFile`. */
export function draftFromFile(file: unknown): LessonDraft {
  const lesson = record(file);
  const sources = Array.isArray(lesson['sources']) ? lesson['sources'] : [];
  const blocks = Array.isArray(lesson['blocks']) ? lesson['blocks'] : [];
  return {
    keys: Object.keys(lesson),
    slug: string(lesson['slug']),
    sources: sources.map((value) => {
      const source = record(value);
      return {
        keys: Object.keys(source),
        url: string(source['url']),
        title: string(source['title']),
        version: string(source['version']),
        accessed: string(source['accessed']),
      };
    }),
    blocks: blocks.map((value): BlockDraft => {
      const block = record(value);
      if (block['kind'] !== 'text')
        return { id: newId(), kind: 'exercise', json: JSON.stringify(block['exercise'] ?? {}, null, 2) };
      const image = block['image'] === undefined ? null : record(block['image']);
      return {
        id: newId(),
        kind: 'text',
        keys: Object.keys(block),
        body: localized(block['body']),
        code: string(block['code']),
        image: image && {
          keys: Object.keys(image),
          file: string(image['file']),
          alt: localized(image['alt']),
          caption: localized(image['caption']),
          credit: string(image['credit']),
        },
      };
    }),
  };
}

const optionalText = (value: LocalizedText) => (value.en || value.tr ? { caption: value } : {});

/** `value` with its keys in `keys` order first (as read from the file), new keys after. */
function inOrder(keys: KeyOrder | undefined, value: Record<string, unknown>): Record<string, unknown> {
  if (!keys) return value;
  const ordered: Record<string, unknown> = {};
  for (const key of keys) if (key in value) ordered[key] = value[key];
  return { ...ordered, ...value };
}

/** The draft as a lesson file object; optional fields left empty are omitted. */
export function draftToFile(draft: LessonDraft): Record<string, unknown> {
  return inOrder(draft.keys, {
    slug: draft.slug,
    sources: draft.sources.map((source) =>
      inOrder(source.keys, {
        url: source.url,
        title: source.title,
        ...(source.version ? { version: source.version } : {}),
        accessed: source.accessed,
      }),
    ),
    blocks: draft.blocks.map((block) => {
      if (block.kind === 'exercise') return { kind: 'exercise', exercise: parseJson(block.json).value ?? null };
      const { image } = block;
      return inOrder(block.keys, {
        kind: 'text',
        body: block.body,
        ...(block.code ? { code: block.code } : {}),
        ...(image
          ? {
              image: inOrder(image.keys, {
                file: image.file,
                alt: image.alt,
                ...optionalText(image.caption),
                credit: image.credit,
              }),
            }
          : {}),
      });
    }),
  });
}

export function parseJson(text: string): { value: unknown; error: string | null } {
  try {
    return { value: JSON.parse(text) as unknown, error: null };
  } catch (error) {
    return { value: undefined, error: error instanceof Error ? error.message : String(error) };
  }
}

/** Problems of one exercise block on its own (JSON syntax, then the exercise schema). */
export function exerciseBlockProblems(block: ExerciseBlockDraft): string[] {
  const parsed = parseJson(block.json);
  if (parsed.error) return [`JSON: ${parsed.error}`];
  const result = exerciseSchema.safeParse(parsed.value);
  return result.success
    ? []
    : result.error.issues.map((issue) =>
        issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
      );
}

/** A key not used by any exercise in the draft, e.g. "question-3". */
export function freeExerciseKey(draft: LessonDraft): string {
  const used = new Set(
    draft.blocks.map((block) => (block.kind === 'exercise' ? string(record(parseJson(block.json).value)['key']) : '')),
  );
  let index = 1;
  while (used.has(`question-${index}`)) index += 1;
  return `question-${index}`;
}

export function moveBlock(blocks: BlockDraft[], index: number, offset: -1 | 1): BlockDraft[] {
  const target = index + offset;
  if (target < 0 || target >= blocks.length) return blocks;
  const next = [...blocks];
  [next[index], next[target]] = [next[target] as BlockDraft, next[index] as BlockDraft];
  return next;
}
