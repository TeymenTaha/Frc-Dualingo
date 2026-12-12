import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isLocale, resolveLocale, type Locale } from '@frc/shared';
import { en } from './locales/en.ts';
import { tr } from './locales/tr.ts';
import { translate } from './translate.ts';
import { I18nContext, type I18nContextValue } from './i18nContext.ts';
import type { Messages } from './types.ts';

const dictionaries: Record<Locale, Messages> = { en, tr };

// Until user settings exist on the server (Phase 1), the choice is remembered locally.
const STORAGE_KEY = 'frc.locale';

function getInitialLocale(): Locale {
  const stored = localStorage.getItem(STORAGE_KEY);
  return isLocale(stored) ? stored : resolveLocale(navigator.languages);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    localStorage.setItem(STORAGE_KEY, next);
    setLocaleState(next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, params) => translate(dictionaries[locale], key, params),
    }),
    [locale, setLocale],
  );

  return <I18nContext value={value}>{children}</I18nContext>;
}
