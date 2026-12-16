import type { AnswerResultDto, LessonPlayDto, SubmitAnswerInput } from '@frc/shared';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';
import { conceptsQueryKey } from '../concepts/conceptsApi.ts';
import { gamificationQueryKey } from '../gamification/gamificationApi.ts';
import { notificationsQueryKey } from '../notifications/notificationsApi.ts';
import { socialQueryKey } from '../social/socialApi.ts';
import { learnQueryKey } from '../learn/learnApi.ts';
import type { ExerciseSubmission } from './ExercisePlayer.tsx';

/**
 * Starts a lesson run. A query (not a mutation) so React StrictMode's double effects do not
 * create two attempts; `run` changes to start a fresh attempt ("practice again").
 */
export function useLessonAttempt(lessonSlug: string, run: number) {
  return useQuery({
    queryKey: ['lesson-attempt', lessonSlug, run],
    queryFn: () => apiRequest<LessonPlayDto>('POST', `/lessons/${encodeURIComponent(lessonSlug)}/attempts`),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useSubmitAnswer(attemptId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, answer }: ExerciseSubmission) =>
      apiRequest<AnswerResultDto>('POST', `/attempts/${encodeURIComponent(attemptId)}/answers`, {
        exerciseKey: key,
        answer,
      } satisfies SubmitAnswerInput),
    onSuccess: async (answer) => {
      // Completion changes unlock state everywhere on the Learn page, and marks the lesson's
      // concepts as seen.
      if (answer.result) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: learnQueryKey }),
          queryClient.invalidateQueries({ queryKey: conceptsQueryKey }),
          invalidateRewards(queryClient),
        ]);
      }
    },
  });
}

/**
 * After a completed lesson or practice session: XP, streak, goal, achievements and due practice
 * (all under the gamification key), weekly XP in leaderboards and friends' lists, and
 * notifications (new achievements; today's streak reminder goes away).
 */
export async function invalidateRewards(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: gamificationQueryKey }),
    queryClient.invalidateQueries({ queryKey: socialQueryKey }),
    queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
  ]);
}
