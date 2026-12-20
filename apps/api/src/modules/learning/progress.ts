import type { ProgressStatus } from '@frc/shared';

/** Minimal structure of a path needed to compute unlock state. */
export interface PathStructure {
  id: string;
  prerequisitePathIds: readonly string[];
  stages: readonly { lessonIds: readonly string[] }[];
}

export interface PathProgress {
  status: ProgressStatus;
  completedLessons: number;
  totalLessons: number;
  stageStatuses: ProgressStatus[];
  lessonStatuses: Map<string, ProgressStatus>;
}

function lessonIdsOf(path: PathStructure): string[] {
  return path.stages.flatMap((stage) => stage.lessonIds);
}

export function isPathComplete(path: PathStructure, completedLessonIds: ReadonlySet<string>): boolean {
  const lessonIds = lessonIdsOf(path);
  return lessonIds.length > 0 && lessonIds.every((id) => completedLessonIds.has(id));
}

/**
 * Unlock rules (the server is the only place these are applied):
 * - A path is open when all prerequisite paths are complete, or when the user has already
 *   completed a lesson in it (content changes never re-lock started work).
 * - Inside an open path, a lesson is open when every lesson before it (across stages) is complete.
 * - Completed lessons always stay open for review.
 * - With `unlockAll` (admins reviewing content) every path and lesson is open; completions still count.
 */
export function computePathProgress(
  path: PathStructure,
  completedLessonIds: ReadonlySet<string>,
  completedPathIds: ReadonlySet<string>,
  unlockAll = false,
): PathProgress {
  const lessonIds = lessonIdsOf(path);
  const completedLessons = lessonIds.filter((id) => completedLessonIds.has(id)).length;
  const started = completedLessons > 0;
  const prerequisitesMet = path.prerequisitePathIds.every((id) => completedPathIds.has(id));
  const open = unlockAll || prerequisitesMet || started;

  const lessonStatuses = new Map<string, ProgressStatus>();
  let previousAllComplete = true;
  for (const id of lessonIds) {
    if (completedLessonIds.has(id)) lessonStatuses.set(id, 'completed');
    else lessonStatuses.set(id, open && (unlockAll || previousAllComplete) ? 'available' : 'locked');
    previousAllComplete &&= completedLessonIds.has(id);
  }

  const stageStatuses = path.stages.map((stage): ProgressStatus => {
    const statuses = stage.lessonIds.map((id) => lessonStatuses.get(id));
    if (statuses.length > 0 && statuses.every((status) => status === 'completed')) return 'completed';
    return statuses.includes('available') || statuses.includes('completed') ? 'available' : 'locked';
  });

  const status: ProgressStatus =
    lessonIds.length > 0 && completedLessons === lessonIds.length ? 'completed' : open ? 'available' : 'locked';

  return { status, completedLessons, totalLessons: lessonIds.length, stageStatuses, lessonStatuses };
}
