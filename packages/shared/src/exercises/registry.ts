import { z } from 'zod';
import type { Evaluation, ExerciseContext } from './common.ts';
import {
  codeCompletionAnswerSchema,
  codeCompletionSchema,
  evaluateCodeCompletion,
  toCodeCompletionView,
  type CodeCompletionAnswer,
  type CodeCompletionView,
} from './types/codeCompletion.ts';
import {
  codeOrderingAnswerSchema,
  codeOrderingSchema,
  evaluateCodeOrdering,
  toCodeOrderingView,
  type CodeOrderingAnswer,
  type CodeOrderingView,
} from './types/codeOrdering.ts';
import {
  errorDetectionAnswerSchema,
  errorDetectionSchema,
  evaluateErrorDetection,
  toErrorDetectionView,
  type ErrorDetectionAnswer,
  type ErrorDetectionView,
} from './types/errorDetection.ts';
import {
  evaluateFillBlanks,
  fillBlanksAnswerSchema,
  fillBlanksSchema,
  toFillBlanksView,
  type FillBlanksAnswer,
  type FillBlanksView,
} from './types/fillBlanks.ts';
import {
  evaluateMatching,
  matchingAnswerSchema,
  matchingSchema,
  toMatchingView,
  type MatchingAnswer,
  type MatchingView,
} from './types/matching.ts';
import {
  evaluateMultipleChoice,
  multipleChoiceAnswerSchema,
  multipleChoiceSchema,
  toMultipleChoiceView,
  type MultipleChoiceAnswer,
  type MultipleChoiceView,
} from './types/multipleChoice.ts';
import {
  evaluateOutputPrediction,
  outputPredictionAnswerSchema,
  outputPredictionSchema,
  toOutputPredictionView,
  type OutputPredictionAnswer,
  type OutputPredictionView,
} from './types/outputPrediction.ts';
import {
  evaluateTrueFalse,
  toTrueFalseView,
  trueFalseAnswerSchema,
  trueFalseSchema,
  type TrueFalseAnswer,
  type TrueFalseView,
} from './types/trueFalse.ts';

/** An authored exercise, including its solution. Server-side only. */
export const exerciseSchema = z.discriminatedUnion('type', [
  multipleChoiceSchema,
  trueFalseSchema,
  fillBlanksSchema,
  matchingSchema,
  codeCompletionSchema,
  codeOrderingSchema,
  errorDetectionSchema,
  outputPredictionSchema,
]);

export type Exercise = z.infer<typeof exerciseSchema>;
export type ExerciseType = Exercise['type'];

/** What the client receives: no solution, shuffled where order would reveal it. */
export type ExerciseView =
  | MultipleChoiceView
  | TrueFalseView
  | FillBlanksView
  | MatchingView
  | CodeCompletionView
  | CodeOrderingView
  | ErrorDetectionView
  | OutputPredictionView;

export interface ExerciseAnswerMap {
  'multiple-choice': MultipleChoiceAnswer;
  'true-false': TrueFalseAnswer;
  'fill-blanks': FillBlanksAnswer;
  matching: MatchingAnswer;
  'code-completion': CodeCompletionAnswer;
  'code-ordering': CodeOrderingAnswer;
  'error-detection': ErrorDetectionAnswer;
  'output-prediction': OutputPredictionAnswer;
}

export type ExerciseAnswer = ExerciseAnswerMap[ExerciseType];

export function toExerciseView(exercise: Exercise, ctx: ExerciseContext): ExerciseView {
  const base = { key: exercise.key, prompt: exercise.prompt, hint: exercise.hint ?? null };
  switch (exercise.type) {
    case 'multiple-choice':
      return { ...base, ...toMultipleChoiceView(exercise, ctx) };
    case 'true-false':
      return { ...base, ...toTrueFalseView(exercise) };
    case 'fill-blanks':
      return { ...base, ...toFillBlanksView(exercise, ctx) };
    case 'matching':
      return { ...base, ...toMatchingView(exercise, ctx) };
    case 'code-completion':
      return { ...base, ...toCodeCompletionView(exercise, ctx) };
    case 'code-ordering':
      return { ...base, ...toCodeOrderingView(exercise, ctx) };
    case 'error-detection':
      return { ...base, ...toErrorDetectionView(exercise, ctx) };
    case 'output-prediction':
      return { ...base, ...toOutputPredictionView(exercise, ctx) };
  }
}

/** Grades an untrusted answer. Returns null when the answer does not match the type's shape. */
export function evaluateExercise(exercise: Exercise, answer: unknown, ctx: ExerciseContext): Evaluation | null {
  switch (exercise.type) {
    case 'multiple-choice': {
      const parsed = multipleChoiceAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateMultipleChoice(exercise, parsed.data) : null;
    }
    case 'true-false': {
      const parsed = trueFalseAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateTrueFalse(exercise, parsed.data) : null;
    }
    case 'fill-blanks': {
      const parsed = fillBlanksAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateFillBlanks(exercise, parsed.data) : null;
    }
    case 'matching': {
      const parsed = matchingAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateMatching(exercise, parsed.data, ctx) : null;
    }
    case 'code-completion': {
      const parsed = codeCompletionAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateCodeCompletion(exercise, parsed.data) : null;
    }
    case 'code-ordering': {
      const parsed = codeOrderingAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateCodeOrdering(exercise, parsed.data, ctx) : null;
    }
    case 'error-detection': {
      const parsed = errorDetectionAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateErrorDetection(exercise, parsed.data) : null;
    }
    case 'output-prediction': {
      const parsed = outputPredictionAnswerSchema.safeParse(answer);
      return parsed.success ? evaluateOutputPrediction(exercise, parsed.data) : null;
    }
  }
}
