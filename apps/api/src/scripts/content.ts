/**
 * Content CLI.
 *   node src/scripts/content.ts check    validate content/ without touching the database
 *   node src/scripts/content.ts import   validate and synchronize content/ into DATABASE_URL
 * CONTENT_DIR overrides the content root (default: <repo>/content).
 */
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../config/env.ts';
import { createPrismaClient } from '../lib/db.ts';
import { ContentValidationError } from '../modules/content/contentBundle.ts';
import { importContent } from '../modules/content/importContent.ts';
import { loadContent } from '../modules/content/loadContent.ts';
import { resolveContent } from '../modules/content/resolveContent.ts';

const DEFAULT_CONTENT_DIR = fileURLToPath(new URL('../../../../content/', import.meta.url));

async function main(command: string | undefined): Promise<void> {
  if (command !== 'check' && command !== 'import') {
    throw new Error('Usage: content.ts <check|import>');
  }
  const root = process.env['CONTENT_DIR'] ?? DEFAULT_CONTENT_DIR;
  const content = resolveContent(await loadContent(root));
  const lessons = content.paths.flatMap((path) => path.stages).flatMap((stage) => stage.lessons).length;
  const exercises = content.lessonFiles.flatMap((file) => file.blocks.filter((block) => block.kind === 'exercise')).length;
  console.log(
    `Content OK: ${content.tracks.length} tracks, ${content.paths.length} paths, ${lessons} lessons ` +
      `(${content.lessonFiles.length} with content, ${exercises} exercises), ${content.concepts.length} concepts.`,
  );
  if (command === 'check') return;

  const prisma = createPrismaClient(loadEnv().DATABASE_URL);
  try {
    const summary = await importContent(prisma, content);
    console.log(
      `Imported. Archived: ${summary.archived.paths} paths, ${summary.archived.stages} stages, ${summary.archived.lessons} lessons, ${summary.archived.exercises} exercises, ${summary.archived.concepts} concepts.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

try {
  await main(process.argv[2]);
} catch (error) {
  console.error(error instanceof ContentValidationError || error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
