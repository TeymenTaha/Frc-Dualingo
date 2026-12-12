import { SUPPORTED_LOCALES, type Locale } from '@frc/shared';
import { Alert } from '../../components/ui/Alert.tsx';
import { ChoiceCard } from '../../components/ui/ChoiceCard.tsx';
import { ChoiceGroup } from '../../components/ui/ChoiceGroup.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useUpdateSettings } from '../profile/profileApi.ts';

/** Applies immediately and saves the choice to the account. */
export function LanguageSettings() {
  const { t, locale, setLocale } = useTranslation();
  const { errorMessage } = useErrorMessage();
  const update = useUpdateSettings();

  function change(next: Locale) {
    setLocale(next);
    update.mutate({ locale: next });
  }

  return (
    <Section title={t('settings.language.label')}>
      <p>{t('settings.language.hint')}</p>
      <ChoiceGroup legend={t('settings.language.label')} hideLegend>
        {SUPPORTED_LOCALES.map((option) => (
          <ChoiceCard
            key={option}
            type="radio"
            name="locale"
            value={option}
            checked={locale === option}
            onChange={() => change(option)}
            title={t(`locales.${option}`)}
          />
        ))}
      </ChoiceGroup>
      {update.isError && <Alert tone="error">{errorMessage(update.error)}</Alert>}
    </Section>
  );
}
