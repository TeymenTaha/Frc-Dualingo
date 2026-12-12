import type { ConceptDto, ConceptListDto, ConceptStatus } from '@frc/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient.ts';
import { gamificationQueryKey } from '../gamification/gamificationApi.ts';
import { notificationsQueryKey } from '../notifications/notificationsApi.ts';

/** Root key for concept queries; their status depends on lesson completions too. */
export const conceptsQueryKey = ['concepts'] as const;

export function useConcept(slug: string | null) {
  return useQuery({
    queryKey: [...conceptsQueryKey, 'detail', slug],
    queryFn: () => apiRequest<ConceptDto>('GET', `/concepts/${encodeURIComponent(slug ?? '')}`),
    enabled: slug !== null,
  });
}

export function useMyConcepts() {
  return useQuery({
    queryKey: [...conceptsQueryKey, 'mine'],
    queryFn: () => apiRequest<ConceptListDto>('GET', '/me/concepts'),
  });
}

export function useSetConceptLearned() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, learned }: { slug: string; learned: boolean }) =>
      apiRequest<{ status: ConceptStatus; learnedAt: string | null }>(
        learned ? 'PUT' : 'DELETE',
        `/me/concepts/${encodeURIComponent(slug)}`,
      ),
    onSuccess: async (state, { slug }) => {
      queryClient.setQueryData<ConceptDto>([...conceptsQueryKey, 'detail', slug], (concept) =>
        concept ? { ...concept, ...state } : concept,
      );
      // Marking concepts can unlock achievements.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [...conceptsQueryKey, 'mine'] }),
        queryClient.invalidateQueries({ queryKey: gamificationQueryKey }),
        queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
      ]);
    },
  });
}
