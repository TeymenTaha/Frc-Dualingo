import { createContext } from 'react';
import type { Locale } from '@frc/shared';
import type { MessageKey, MessageParams } from './types.ts';

export interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, params?: MessageParams) => string;
}

// Kept in its own module so editing dictionaries or the provider during HMR
// does not create a second context instance.
export const I18nContext = createContext<I18nContextValue | null>(null);
