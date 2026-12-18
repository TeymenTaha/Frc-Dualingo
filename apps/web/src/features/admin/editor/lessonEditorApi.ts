import type { AdminEditorContextDto, AdminLessonExportDto, AdminLessonSourceDto, LessonExportInput } from '@frc/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../../lib/apiClient.ts';
import { adminQueryKey } from '../adminApi.ts';

export function useEditorContext() {
  return useQuery({
    queryKey: [...adminQueryKey, 'editor'],
    queryFn: () => apiRequest<AdminEditorContextDto>('GET', '/admin/content/editor'),
  });
}

/** The lesson file to edit; disabled (no request) for a new lesson. */
export function useLessonSource(slug: string | null) {
  return useQuery({
    queryKey: [...adminQueryKey, 'editor', 'lesson', slug],
    queryFn: () =>
      apiRequest<AdminLessonSourceDto>('GET', `/admin/content/editor/lessons/${encodeURIComponent(slug ?? '')}`),
    enabled: slug !== null,
    // Refetching would replace the draft being edited.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}

/** Server check of a draft; returns the file text when it has no problems. */
export function useExportLesson() {
  return useMutation({
    mutationFn: (input: LessonExportInput) =>
      apiRequest<AdminLessonExportDto>('POST', '/admin/content/editor/export', input),
  });
}
