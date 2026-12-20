import { PageHeader } from '../../components/ui/PageHeader.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { AccountSettings } from './AccountSettings.tsx';
import { DeleteAccountSettings } from './DeleteAccountSettings.tsx';
import { LanguageSettings } from './LanguageSettings.tsx';
import { NotificationSettings } from './NotificationSettings.tsx';
import { PasswordSettings } from './PasswordSettings.tsx';
import { PrivacySettings } from './PrivacySettings.tsx';
import { DailyGoalSettings, LearningSettings } from './LearningSettings.tsx';
import { SessionSettings } from './SessionSettings.tsx';
import styles from './SettingsPage.module.css';
import { TeamSettings } from './TeamSettings.tsx';
import { TimezoneSettings } from './TimezoneSettings.tsx';

export function SettingsPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('nav.settings')} description={t('pages.settings.description')} />
      <div className={styles.stack}>
        <LanguageSettings />
        <TimezoneSettings />
        <div className={styles.wide}>
          <LearningSettings />
        </div>
        <DailyGoalSettings />
        <TeamSettings />
        <PrivacySettings />
        <NotificationSettings />
        <AccountSettings />
        <PasswordSettings />
        <SessionSettings />
        <DeleteAccountSettings />
      </div>
    </>
  );
}
