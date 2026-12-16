import { findConceptReferences, type LessonFile } from '@frc/shared';
import {
  ContentValidationError,
  type ContentBundle,
  type ResolvedContent,
  type ResolvedPath,
} from './contentBundle.ts';

function findDuplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

/** Returns one cycle (as a slug chain) if the prerequisite graph has any. */
function findCycle(paths: readonly ResolvedPath[]): string[] | null {
  const edges = new Map(paths.map((path) => [path.slug, path.prerequisiteSlugs]));
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];

  function visit(slug: string): string[] | null {
    if (state.get(slug) === 'done') return null;
    if (state.get(slug) === 'visiting') return [...stack.slice(stack.indexOf(slug)), slug];
    state.set(slug, 'visiting');
    stack.push(slug);
    for (const next of edges.get(slug) ?? []) {
      const cycle = visit(next);
      if (cycle) return cycle;
    }
    stack.pop();
    state.set(slug, 'done');
    return null;
  }

  for (const path of paths) {
    const cycle = visit(path.slug);
    if (cycle) return cycle;
  }
  return null;
}

/**
 * Checks concept files against tracks and each other, and collects the concepts each lesson
 * references. References are only allowed in text blocks (exercise options are buttons, where a
 * nested concept link would not be usable).
 */
function resolveConcepts(bundle: ContentBundle, lessonFiles: LessonFile[], problems: string[]): Map<string, string[]> {
  const trackSlugs = new Set(bundle.tracks.map((track) => track.file.slug));
  const conceptSlugs = new Set(bundle.concepts.map((concept) => concept.slug));
  for (const slug of findDuplicates(bundle.concepts.map((concept) => concept.slug)))
    problems.push(`Duplicate concept slug "${slug}"`);
  for (const concept of bundle.concepts) {
    if (!trackSlugs.has(concept.track))
      problems.push(`Concept "${concept.slug}" belongs to unknown track "${concept.track}"`);
    for (const related of concept.related) {
      if (!conceptSlugs.has(related))
        problems.push(`Concept "${concept.slug}" is related to unknown concept "${related}"`);
    }
  }

  const lessonConcepts = new Map<string, string[]>();
  for (const lesson of lessonFiles) {
    const textBlocks = lesson.blocks.flatMap((block) => (block.kind === 'text' ? [block.body.en, block.body.tr] : []));
    const references = findConceptReferences(textBlocks.join('\n'));
    for (const slug of references) {
      if (!conceptSlugs.has(slug)) problems.push(`Lesson "${lesson.slug}" references unknown concept "${slug}"`);
    }
    const exerciseText = JSON.stringify(lesson.blocks.filter((block) => block.kind === 'exercise'));
    if (findConceptReferences(exerciseText).length > 0) {
      problems.push(`Lesson "${lesson.slug}": concept references are only allowed in text blocks`);
    }
    lessonConcepts.set(lesson.slug, references);
  }
  return lessonConcepts;
}

/**
 * Cross-file validation and prerequisite resolution. Collects every problem
 * instead of stopping at the first, so authors can fix them in one pass.
 */
export function resolveContent(bundle: ContentBundle): ResolvedContent {
  const problems: string[] = [];
  const tracks = bundle.tracks.map((track) => track.file);

  for (const slug of findDuplicates(tracks.map((track) => track.slug))) problems.push(`Duplicate track slug "${slug}"`);
  for (const order of findDuplicates(tracks.map((track) => String(track.sortOrder)))) {
    problems.push(`Duplicate track sortOrder ${order}`);
  }

  const paths: ResolvedPath[] = [];
  for (const { file: track, paths: pathFiles, lessons: lessonFiles } of bundle.tracks) {
    const outlined = new Set(
      pathFiles.flatMap((path) => path.stages.flatMap((stage) => stage.lessons.map((lesson) => lesson.slug))),
    );
    for (const lesson of lessonFiles) {
      if (!outlined.has(lesson.slug)) {
        problems.push(`Lesson file "${lesson.slug}" is not outlined in any path of track "${track.slug}"`);
      }
    }

    const fileSlugs = new Set(pathFiles.map((path) => path.slug));
    for (const slug of track.paths) {
      if (!fileSlugs.has(slug)) problems.push(`Track "${track.slug}" lists path "${slug}" but it has no path file`);
    }
    for (const slug of fileSlugs) {
      if (!track.paths.includes(slug)) problems.push(`Path file "${slug}" is not listed in track "${track.slug}"`);
    }

    track.paths.forEach((slug, index) => {
      const file = pathFiles.find((path) => path.slug === slug);
      if (!file) return;
      const previous = index > 0 ? track.paths[index - 1] : undefined;
      paths.push({
        ...file,
        trackSlug: track.slug,
        sortOrder: index + 1,
        prerequisiteSlugs: file.requires ?? (previous ? [previous] : []),
      });
    });
  }

  const stages = paths.flatMap((path) => path.stages);
  const lessons = stages.flatMap((stage) => stage.lessons);
  for (const slug of findDuplicates(paths.map((path) => path.slug))) problems.push(`Duplicate path slug "${slug}"`);
  for (const slug of findDuplicates(stages.map((stage) => stage.slug))) problems.push(`Duplicate stage slug "${slug}"`);
  for (const slug of findDuplicates(lessons.map((lesson) => lesson.slug)))
    problems.push(`Duplicate lesson slug "${slug}"`);

  const pathSlugs = new Set(paths.map((path) => path.slug));
  for (const path of paths) {
    for (const required of path.prerequisiteSlugs) {
      if (required === path.slug) problems.push(`Path "${path.slug}" requires itself`);
      else if (!pathSlugs.has(required)) problems.push(`Path "${path.slug}" requires unknown path "${required}"`);
    }
  }

  if (problems.length === 0) {
    const cycle = findCycle(paths);
    if (cycle) problems.push(`Prerequisite cycle: ${cycle.join(' -> ')}`);
  }

  const lessonFiles = bundle.tracks.flatMap((track) => track.lessons);
  const lessonConcepts = resolveConcepts(bundle, lessonFiles, problems);
  for (const lesson of lessonFiles) {
    for (const block of lesson.blocks) {
      if (block.kind === 'text' && block.image && !bundle.media.has(block.image.file)) {
        problems.push(`Lesson "${lesson.slug}" shows image "${block.image.file}" but media/ has no such file`);
      }
    }
  }

  if (problems.length > 0) throw new ContentValidationError(problems);
  return { tracks, paths, lessonFiles, concepts: bundle.concepts, lessonConcepts, media: bundle.media };
}
