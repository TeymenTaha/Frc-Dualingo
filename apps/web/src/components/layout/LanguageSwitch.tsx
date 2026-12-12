import { SUPPORTED_LOCALES, type Locale } from '@frc/shared';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './LanguageSwitch.module.css';

interface LanguageSwitchProps {
  /** Called after the UI language changes, e.g. to persist it to the account. */
  onChange?: (locale: Locale) => void;
}

/** Compact language toggle for screens without the settings page (auth, onboarding). */
export function LanguageSwitch({ onChange }: LanguageSwitchProps) {
  const { t, locale, setLocale } = useTranslation();
  return (
    <div className={styles.switch} role="group" aria-label={t('settings.language.label')}>
      {SUPPORTED_LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          className={styles.option}
          aria-pressed={locale === option}
          onClick={() => {
            setLocale(option);
            onChange?.(option);
          }}
        >
          {option.toUpperCase()}
          <span className="visually-hidden"> – {t(`locales.${option}`)}</span>
        </button>
      ))}
    </div>
  );
}
