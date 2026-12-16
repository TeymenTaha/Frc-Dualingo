import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import {
  conceptFileSchema,
  lessonFileSchema,
  pathFileSchema,
  trackFileSchema,
  type ConceptFile,
  type LessonFile,
} from '@frc/shared';
import type { z } from 'zod';
import { ContentValidationError, type ContentBundle } from './contentBundle.ts';
import { loadMedia } from './media.ts';

async function readJson<Schema extends z.ZodType>(
  file: string,
  schema: Schema,
  root: string,
  problems: string[],
): Promise<z.output<Schema> | null> {
  const name = relative(root, file);
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    problems.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    for (const issue of result.error.issues) {
      problems.push(`${name}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    }
    return null;
  }
  return result.data;
}

/**
 * Reads `<root>/tracks/<track>/track.json`, `<root>/tracks/<track>/paths/*.json`
 * `<root>/tracks/<track>/lessons/*.json`, `<root>/concepts/*.json` and `<root>/media/*`.
 * Per-file schema errors are collected and thrown together.
 */
export async function loadContent(root: string): Promise<ContentBundle> {
  const problems: string[] = [];
  const tracksDir = join(root, 'tracks');
  const trackDirs = (await readdir(tracksDir, { withFileTypes: true })).filter((entry) => entry.isDirectory());

  const tracks: ContentBundle['tracks'] = [];
  for (const dir of trackDirs.sort((a, b) => a.name.localeCompare(b.name))) {
    const trackDir = join(tracksDir, dir.name);
    const file = await readJson(join(trackDir, 'track.json'), trackFileSchema, root, problems);
    if (file && file.slug !== dir.name) {
      problems.push(`tracks/${dir.name}/track.json: slug "${file.slug}" must match its folder name`);
    }

    const pathsDir = join(trackDir, 'paths');
    const pathEntries = await readdir(pathsDir).catch(() => [] as string[]);
    const paths = [];
    for (const name of pathEntries.filter((entry) => entry.endsWith('.json')).sort()) {
      const path = await readJson(join(pathsDir, name), pathFileSchema, root, problems);
      if (path && `${path.slug}.json` !== name) {
        problems.push(`tracks/${dir.name}/paths/${name}: slug "${path.slug}" must match its file name`);
      }
      if (path) paths.push(path);
    }
    const lessonsDir = join(trackDir, 'lessons');
    const lessonEntries = await readdir(lessonsDir).catch(() => [] as string[]);
    const lessons: LessonFile[] = [];
    for (const name of lessonEntries.filter((entry) => entry.endsWith('.json')).sort()) {
      const lesson = await readJson(join(lessonsDir, name), lessonFileSchema, root, problems);
      if (lesson && `${lesson.slug}.json` !== name) {
        problems.push(`tracks/${dir.name}/lessons/${name}: slug "${lesson.slug}" must match its file name`);
      }
      if (lesson) lessons.push(lesson);
    }
    if (file) tracks.push({ file, paths, lessons });
  }

  const conceptsDir = join(root, 'concepts');
  const conceptEntries = await readdir(conceptsDir).catch(() => [] as string[]);
  const concepts: ConceptFile[] = [];
  for (const name of conceptEntries.filter((entry) => entry.endsWith('.json')).sort()) {
    const concept = await readJson(join(conceptsDir, name), conceptFileSchema, root, problems);
    if (concept && `${concept.slug}.json` !== name) {
      problems.push(`concepts/${name}: slug "${concept.slug}" must match its file name`);
    }
    if (concept) concepts.push(concept);
  }

  const media = await loadMedia(root, problems);

  if (problems.length > 0) throw new ContentValidationError(problems);
  return { tracks, concepts, media };
}
