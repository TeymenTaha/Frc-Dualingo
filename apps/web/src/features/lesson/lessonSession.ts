import type { AnswerResultDto, LessonBlockDto } from '@frc/shared';

/**
 * Client-side flow of one lesson or practice run. Grading and completion happen on the server;
 * this only decides what to show next. Wrongly answered exercises go to the end of the queue.
 * `Result` is what the server returns when the run is complete.
 */
export interface LessonSessionState<Result> {
  /** Block indexes still to go; the first one is on screen. */
  queue: number[];
  completedSteps: number;
  totalSteps: number;
  /** How many times each block has been shown (used to remount a retried exercise). */
  rounds: Record<number, number>;
  checked: AnswerResultDto<Result> | null;
  result: Result | null;
}

export type LessonSessionAction<Result> = { type: 'checked'; answer: AnswerResultDto<Result> } | { type: 'continue' };

export function initialSession<Result>(blocks: readonly LessonBlockDto[]): LessonSessionState<Result> {
  return {
    queue: blocks.map((_, index) => index),
    completedSteps: 0,
    totalSteps: blocks.length,
    rounds: {},
    checked: null,
    result: null,
  };
}

export function lessonSessionReducer<Result>(
  state: LessonSessionState<Result>,
  action: LessonSessionAction<Result>,
): LessonSessionState<Result> {
  switch (action.type) {
    case 'checked':
      return { ...state, checked: action.answer, result: action.answer.result ?? state.result };
    case 'continue': {
      const [current, ...rest] = state.queue;
      if (current === undefined) return state;
      if (state.checked && !state.checked.correct) {
        return {
          ...state,
          queue: [...rest, current],
          rounds: { ...state.rounds, [current]: (state.rounds[current] ?? 0) + 1 },
          checked: null,
        };
      }
      return { ...state, queue: rest, completedSteps: state.completedSteps + 1, checked: null };
    }
  }
}

export function isFinished(state: LessonSessionState<unknown>): boolean {
  return state.queue.length === 0;
}
