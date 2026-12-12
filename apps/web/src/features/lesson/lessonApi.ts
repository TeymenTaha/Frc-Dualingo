import type { AnswerResultDto, LessonPlayDto, SubmitAnswerInput } from '@frc/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';
import { conceptsQueryKey } from '../concepts/conceptsApi.ts';
import { gamificationQueryKey } from '../gamification/gamificationApi.ts';
import { notificationsQueryKey } from '../notifications/notificationsApi.ts';
import { socialQueryKey } from '../social/socialApi.ts';
import { learnQueryKey } from '../learn/learnApi.ts';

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
    mutationFn: (input: SubmitAnswerInput) =>
      apiRequest<AnswerResultDto>('POST', `/attempts/${encodeURIComponent(attemptId)}/answers`, input),
    onSuccess: async (answer) => {
      // Completion changes unlock state everywhere on the Learn page, and marks the lesson's
      // concepts as seen.
      if (answer.result) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: learnQueryKey }),
          queryClient.invalidateQueries({ queryKey: conceptsQueryKey }),
          queryClient.invalidateQueries({ queryKey: gamificationQueryKey }),
          // Weekly XP feeds leaderboards and friends' lists.
          queryClient.invalidateQueries({ queryKey: socialQueryKey }),
          // New achievements notify; today's streak reminder goes away.
          queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
        ]);
      }
    },
  });
}
