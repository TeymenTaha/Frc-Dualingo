import type {
  PracticeAnswerResultDto,
  PracticePlayDto,
  PracticeSummaryDto,
  StartPracticeInput,
  SubmitPracticeAnswerInput,
} from '@frc/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';
import { gamificationQueryKey } from '../gamification/gamificationApi.ts';
import type { ExerciseSubmission } from '../lesson/ExercisePlayer.tsx';
import { invalidateRewards } from '../lesson/lessonApi.ts';

/** Under the gamification key, so every completion that refreshes rewards refreshes this too. */
const practiceQueryKey = [...gamificationQueryKey, 'practice'] as const;

export function usePracticeSummary(trackSlug?: string) {
  return useQuery({
    queryKey: [...practiceQueryKey, trackSlug ?? 'all'],
    queryFn: () =>
      apiRequest<PracticeSummaryDto>(
        'GET',
        `/me/practice${trackSlug ? `?track=${encodeURIComponent(trackSlug)}` : ''}`,
      ),
  });
}

/** /practice, /practice?track=<slug> or /practice?lesson=<slug>. */
export function practiceUrl(scope: StartPracticeInput): string {
  if (scope.scope === 'track') return `/practice?track=${encodeURIComponent(scope.trackSlug)}`;
  if (scope.scope === 'lesson') return `/practice?lesson=${encodeURIComponent(scope.lessonSlug)}`;
  return '/practice';
}

export function practiceScopeFromSearch(search: URLSearchParams): StartPracticeInput {
  const lessonSlug = search.get('lesson');
  if (lessonSlug) return { scope: 'lesson', lessonSlug };
  const trackSlug = search.get('track');
  if (trackSlug) return { scope: 'track', trackSlug };
  return { scope: 'all' };
}

/**
 * Starts a practice session. A query (not a mutation) for the same reason as lesson attempts:
 * StrictMode's double effects must not start two sessions. `run` changes to start another one.
 */
export function usePracticeSession(scope: StartPracticeInput, run: number) {
  return useQuery({
    queryKey: ['practice-session', scope, run],
    queryFn: () => apiRequest<PracticePlayDto>('POST', '/practice/sessions', scope),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useSubmitPracticeAnswer(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, answer }: ExerciseSubmission) =>
      apiRequest<PracticeAnswerResultDto>('POST', `/practice/sessions/${encodeURIComponent(sessionId)}/answers`, {
        exerciseId: key,
        answer,
      } satisfies SubmitPracticeAnswerInput),
    onSuccess: async (answer) => {
      if (answer.result) await invalidateRewards(queryClient);
    },
  });
}
