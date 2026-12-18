import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  lessonDraftProblems,
  type AdminEditorContextDto,
  type AdminLessonExportDto,
  type AdminLessonSourceDto,
  type LessonExportInput,
  type LocalizedText,
} from '@frc/shared';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { loadMedia, mediaUrl } from '../content/media.ts';

/*
 * The lesson editor works on lesson files: it reads them from the content folder, checks drafts with the
 * same rules as the importer and hands back the file text to download. It never writes content itself;
 * files stay the source of truth and go through review and `content:import` like any other change.
 */

/** Concepts come from the database (the last import); media files from the content folder. */
async function referenceContext(db: Db, contentDir: string) {
  const [concepts, media] = await Promise.all([
    db.concept.findMany({ select: { slug: true, title: true }, orderBy: { slug: 'asc' } }),
    loadMedia(contentDir, []),
  ]);
  return { concepts, media };
}

export async function getEditorContext(db: Db, contentDir: string): Promise<AdminEditorContextDto> {
  const [{ concepts, media }, tracks] = await Promise.all([
    referenceContext(db, contentDir),
    db.track.findMany({ select: { slug: true, name: true }, orderBy: { sortOrder: 'asc' } }),
  ]);
  return {
    tracks: tracks.map((track) => ({ slug: track.slug, name: track.name as LocalizedText })),
    concepts: concepts.map((concept) => ({ slug: concept.slug, title: concept.title as LocalizedText })),
    media: [...media].map(([file, version]) => ({ file, url: mediaUrl(file, version) })),
  };
}

/** The lesson file as it is on disk, unparsed: the editor shows its problems instead of failing. */
export async function getLessonSource(db: Db, contentDir: string, slug: string): Promise<AdminLessonSourceDto> {
  const lesson = await db.lesson.findUnique({
    where: { slug },
    select: { stage: { select: { path: { select: { track: { select: { slug: true } } } } } } },
  });
  if (!lesson) throw new AppError('NOT_FOUND', 'Lesson not found');
  const track = lesson.stage.path.track.slug;
  const text = await readFile(join(contentDir, 'tracks', track, 'lessons', `${slug}.json`), 'utf8').catch(() => null);
  if (text === null) throw new AppError('NOT_FOUND', 'Lesson file not found');
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    file = null;
  }
  return { slug, track, file };
}

/** Checks a draft and, when it has no problems, returns the file to save under `content/`. */
export async function exportLesson(
  db: Db,
  contentDir: string,
  input: LessonExportInput,
): Promise<AdminLessonExportDto> {
  const [{ concepts, media }, track] = await Promise.all([
    referenceContext(db, contentDir),
    db.track.findUnique({ where: { slug: input.track }, select: { id: true } }),
  ]);
  if (!track) throw new AppError('NOT_FOUND', 'Track not found');
  const problems = lessonDraftProblems(input.lesson, {
    conceptSlugs: new Set(concepts.map((concept) => concept.slug)),
    mediaFiles: new Set(media.keys()),
  });
  if (problems.length > 0) return { problems, path: null, text: null };
  const slug = (input.lesson as { slug: string }).slug;
  return {
    problems: [],
    path: `content/tracks/${input.track}/lessons/${slug}.json`,
    // The draft as authored (key order kept), formatted like the other content files.
    text: `${JSON.stringify(input.lesson, null, 2)}\n`,
  };
}
