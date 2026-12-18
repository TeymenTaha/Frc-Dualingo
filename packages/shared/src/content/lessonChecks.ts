import { findConceptReferences } from './conceptSchema.ts';
import { lessonFileSchema, type LessonFile } from './lessonSchema.ts';

/** What exists outside the lesson: concept slugs and media file names. */
export interface LessonReferenceContext {
  conceptSlugs: ReadonlySet<string>;
  mediaFiles: ReadonlySet<string>;
}

/**
 * Cross-file checks of one lesson, shared by the content importer and the admin lesson editor:
 * concept references must exist and appear only in text blocks (exercise options are buttons,
 * where a nested concept link would not be usable), and images must exist in media/.
 */
export function lessonReferenceProblems(
  lesson: LessonFile,
  known: LessonReferenceContext,
): { problems: string[]; conceptSlugs: string[] } {
  const problems: string[] = [];
  const textBlocks = lesson.blocks.flatMap((block) => (block.kind === 'text' ? [block.body.en, block.body.tr] : []));
  const conceptSlugs = findConceptReferences(textBlocks.join('\n'));
  for (const slug of conceptSlugs) {
    if (!known.conceptSlugs.has(slug)) problems.push(`Lesson "${lesson.slug}" references unknown concept "${slug}"`);
  }
  const exerciseText = JSON.stringify(lesson.blocks.filter((block) => block.kind === 'exercise'));
  if (findConceptReferences(exerciseText).length > 0) {
    problems.push(`Lesson "${lesson.slug}": concept references are only allowed in text blocks`);
  }
  for (const block of lesson.blocks) {
    if (block.kind === 'text' && block.image && !known.mediaFiles.has(block.image.file)) {
      problems.push(`Lesson "${lesson.slug}" shows image "${block.image.file}" but media/ has no such file`);
    }
  }
  return { problems, conceptSlugs };
}

/** Every problem of a lesson draft: the file schema first, then references. */
export function lessonDraftProblems(draft: unknown, known: LessonReferenceContext): string[] {
  const parsed = lessonFileSchema.safeParse(draft);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) =>
      issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
    );
  }
  return lessonReferenceProblems(parsed.data, known).problems;
}
