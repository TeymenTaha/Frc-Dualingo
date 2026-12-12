import type { ExerciseView } from '@frc/shared';

/** Server verdict for the current answer; once set, the renderer is read-only. */
export interface CheckedState {
  correct: boolean;
  mistakes: readonly string[];
}

/**
 * Every renderer owns its draft and reports it; it never grades.
 * `null` means the answer is incomplete (the Check button stays disabled).
 */
export interface ExerciseRendererProps<V extends ExerciseView, A> {
  exercise: V;
  onAnswerChange: (answer: A | null) => void;
  checked: CheckedState | null;
}

/** Marks an item after checking: wrong if the server listed it, right if it was chosen in a correct answer. */
export function verdictOf(checked: CheckedState | null, id: string, chosen: boolean): 'correct' | 'wrong' | undefined {
  if (!checked) return undefined;
  if (checked.mistakes.includes(id)) return 'wrong';
  return chosen && checked.correct ? 'correct' : undefined;
}
