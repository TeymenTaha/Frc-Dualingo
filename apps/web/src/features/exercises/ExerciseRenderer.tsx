import type { ExerciseAnswer, ExerciseView } from '@frc/shared';
import type { CheckedState } from './types.ts';
import { CodeCompletion } from './types/CodeCompletion.tsx';
import { CodeOrdering } from './types/CodeOrdering.tsx';
import { ErrorDetection } from './types/ErrorDetection.tsx';
import { FillBlanks } from './types/FillBlanks.tsx';
import { Matching } from './types/Matching.tsx';
import { MultipleChoice } from './types/MultipleChoice.tsx';
import { OutputPrediction } from './types/OutputPrediction.tsx';
import { TrueFalse } from './types/TrueFalse.tsx';

interface ExerciseRendererProps {
  exercise: ExerciseView;
  onAnswerChange: (answer: ExerciseAnswer | null) => void;
  checked: CheckedState | null;
}

/** Picks the renderer for an exercise type. Remount (via `key`) to reset the draft. */
export function ExerciseRenderer({ exercise, onAnswerChange, checked }: ExerciseRendererProps) {
  const common = { onAnswerChange, checked };
  switch (exercise.type) {
    case 'multiple-choice':
      return <MultipleChoice exercise={exercise} {...common} />;
    case 'true-false':
      return <TrueFalse exercise={exercise} {...common} />;
    case 'fill-blanks':
      return <FillBlanks exercise={exercise} {...common} />;
    case 'matching':
      return <Matching exercise={exercise} {...common} />;
    case 'code-completion':
      return <CodeCompletion exercise={exercise} {...common} />;
    case 'code-ordering':
      return <CodeOrdering exercise={exercise} {...common} />;
    case 'error-detection':
      return <ErrorDetection exercise={exercise} {...common} />;
    case 'output-prediction':
      return <OutputPrediction exercise={exercise} {...common} />;
  }
}
