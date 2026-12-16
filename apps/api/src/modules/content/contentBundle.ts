import type { ConceptFile, LessonFile, PathFile, TrackFile } from '@frc/shared';

/** All content files of one import run, after per-file schema validation. */
export interface ContentBundle {
  /** `lessons`: lesson bodies; lessons without a file are outline-only (not playable yet). */
  tracks: { file: TrackFile; paths: PathFile[]; lessons: LessonFile[] }[];
  concepts: ConceptFile[];
  /** `content/media/` files: name → content hash. */
  media: Map<string, string>;
}

/** A path with its prerequisites resolved to explicit path slugs. */
export interface ResolvedPath extends PathFile {
  trackSlug: string;
  sortOrder: number;
  prerequisiteSlugs: string[];
}

export interface ResolvedContent {
  tracks: TrackFile[];
  paths: ResolvedPath[];
  lessonFiles: LessonFile[];
  concepts: ConceptFile[];
  /** Concept slugs referenced by each lesson's text blocks, in order of first appearance. */
  lessonConcepts: Map<string, string[]>;
  media: Map<string, string>;
}

export class ContentValidationError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(`Content is invalid:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    this.name = 'ContentValidationError';
    this.problems = problems;
  }
}
