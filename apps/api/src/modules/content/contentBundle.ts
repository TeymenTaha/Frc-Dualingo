import type { PathFile, TrackFile } from '@frc/shared';

/** All content files of one import run, after per-file schema validation. */
export interface ContentBundle {
  tracks: { file: TrackFile; paths: PathFile[] }[];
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
}

export class ContentValidationError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(`Content is invalid:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    this.name = 'ContentValidationError';
    this.problems = problems;
  }
}
