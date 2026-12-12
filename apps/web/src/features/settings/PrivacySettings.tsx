import { useId, useState } from 'react';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useUpdateSettings } from '../profile/profileApi.ts';
import styles from './CheckboxSettings.module.css';
import { SettingsForm } from './SettingsForm.tsx';

export function PrivacySettings() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const update = useUpdateSettings();
  const [visible, setVisible] = useState(me.showOnLeaderboards);
  const hintId = useId();

  return (
    <SettingsForm
      title={t('social.privacyTitle')}
      onSubmit={() => update.mutate({ showOnLeaderboards: visible })}
      isPending={update.isPending}
      isSuccess={update.isSuccess}
      error={update.error}
    >
      <div className={styles.option}>
        <label className={styles.label}>
          <input
            type="checkbox"
            checked={visible}
            onChange={(event) => setVisible(event.target.checked)}
            aria-describedby={hintId}
          />
          {t('social.showOnLeaderboards')}
        </label>
        <p id={hintId} className={styles.hint}>
          {t('social.showOnLeaderboardsHint')}
        </p>
      </div>
    </SettingsForm>
  );
}
