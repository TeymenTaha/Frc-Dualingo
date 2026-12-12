import type { LessonFile, PathFile, TrackFile } from '@frc/shared';

/** All content files of one import run, after per-file schema validation. */
export interface ContentBundle {
  /** `lessons`: lesson bodies; lessons without a file are outline-only (not playable yet). */
  tracks: { file: TrackFile; paths: PathFile[]; lessons: LessonFile[] }[];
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
}

export class ContentValidationError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(`Content is invalid:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    this.name = 'ContentValidationError';
    this.problems = problems;
  }
}
