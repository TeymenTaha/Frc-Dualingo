import type { AnswerResultDto, LessonBlockDto, LessonResultDto } from '@frc/shared';

/**
 * Client-side flow of one lesson run. Grading and completion happen on the server;
 * this only decides what to show next. Wrongly answered exercises go to the end of the queue.
 */
export interface LessonSessionState {
  /** Block indexes still to go; the first one is on screen. */
  queue: number[];
  completedSteps: number;
  totalSteps: number;
  /** How many times each block has been shown (used to remount a retried exercise). */
  rounds: Record<number, number>;
  checked: AnswerResultDto | null;
  result: LessonResultDto | null;
}

export type LessonSessionAction = { type: 'checked'; answer: AnswerResultDto } | { type: 'continue' };

export function initialSession(blocks: readonly LessonBlockDto[]): LessonSessionState {
  return {
    queue: blocks.map((_, index) => index),
    completedSteps: 0,
    totalSteps: blocks.length,
    rounds: {},
    checked: null,
    result: null,
  };
}

export function lessonSessionReducer(state: LessonSessionState, action: LessonSessionAction): LessonSessionState {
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

export function isFinished(state: LessonSessionState): boolean {
  return state.queue.length === 0;
}
