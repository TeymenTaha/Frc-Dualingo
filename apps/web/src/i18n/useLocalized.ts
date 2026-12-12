import type { LocalizedText } from '@frc/shared';
import { useTranslation } from './useTranslation.ts';

/** Picks the current locale's text from localized content (tracks, lessons, concepts). */
export function useLocalized(): (text: LocalizedText) => string {
  const { locale } = useTranslation();
  return (text) => text[locale];
}
