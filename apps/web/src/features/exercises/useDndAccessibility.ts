import type { Announcements, ScreenReaderInstructions } from '@dnd-kit/core';
import { useTranslation } from '../../i18n/useTranslation.ts';

interface Positioned {
  data: { current?: { sortable?: { index: number } } | undefined };
}

const positionOf = (target: Positioned | null) => {
  const index = target?.data.current?.sortable?.index;
  return index === undefined ? null : index + 1;
};

/**
 * Localized screen-reader announcements for dnd-kit (its defaults are English only).
 * `keyboard`: the list can be reordered with the keyboard; `tap`: Enter/Space select instead.
 */
export function useDndAccessibility(mode: 'keyboard' | 'tap'): { announcements: Announcements; screenReaderInstructions: ScreenReaderInstructions } {
  const { t } = useTranslation();
  const overMessage = (over: Positioned | null) => {
    if (!over) return t('exercise.dndOutside');
    const position = positionOf(over);
    return position === null ? t('exercise.dndOver') : t('exercise.dndOverPosition', { position });
  };
  return {
    screenReaderInstructions: { draggable: mode === 'keyboard' ? t('exercise.dndInstructions') : t('exercise.dndTapInstructions') },
    announcements: {
      onDragStart: () => t('exercise.dndStart'),
      onDragOver: ({ over }) => overMessage(over),
      onDragMove: () => undefined,
      onDragEnd: ({ over }) => {
        if (!over) return t('exercise.dndDroppedOutside');
        const position = positionOf(over);
        return position === null ? t('exercise.dndDropped') : t('exercise.dndDroppedPosition', { position });
      },
      onDragCancel: () => t('exercise.dndCancel'),
    },
  };
}
