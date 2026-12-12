import { NOTIFICATION_TYPES, type NotificationType } from '@frc/shared';
import { useState } from 'react';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useUpdateSettings } from '../profile/profileApi.ts';
import styles from './CheckboxSettings.module.css';
import { SettingsForm } from './SettingsForm.tsx';

export function NotificationSettings() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const update = useUpdateSettings();
  const [muted, setMuted] = useState<NotificationType[]>(me.mutedNotifications);

  const toggle = (type: NotificationType, enabled: boolean) =>
    setMuted((current) => (enabled ? current.filter((entry) => entry !== type) : [...current, type]));

  return (
    <SettingsForm
      title={t('notifications.settingsTitle')}
      onSubmit={() => update.mutate({ mutedNotifications: muted })}
      isPending={update.isPending}
      isSuccess={update.isSuccess}
      error={update.error}
    >
      <fieldset className={styles.fieldset}>
        <legend className={styles.hint}>{t('notifications.settingsHint')}</legend>
        {NOTIFICATION_TYPES.map((type) => (
          <label key={type} className={styles.label}>
            <input
              type="checkbox"
              checked={!muted.includes(type)}
              onChange={(event) => toggle(type, event.target.checked)}
            />
            {t(`notifications.types.${type}`)}
          </label>
        ))}
      </fieldset>
    </SettingsForm>
  );
}
