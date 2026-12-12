import { useId, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useUpdateSettings } from '../profile/profileApi.ts';
import { SettingsForm } from './SettingsForm.tsx';
import styles from './TimezoneSettings.module.css';

function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** IANA zones the browser knows, keeping the saved one even if the browser lacks it. */
function timeZoneOptions(saved: string): string[] {
  const zones = Intl.supportedValuesOf('timeZone');
  return zones.includes(saved) ? zones : [saved, ...zones];
}

export function TimezoneSettings() {
  const me = useCurrentUser();
  const { t, locale } = useTranslation();
  const update = useUpdateSettings();
  const [timezone, setTimezone] = useState(me.timezone);
  const selectId = useId();
  const hintId = useId();
  const options = useMemo(() => timeZoneOptions(me.timezone), [me.timezone]);
  const device = deviceTimeZone();
  const localTime = new Intl.DateTimeFormat(locale, { timeZone: timezone, hour: '2-digit', minute: '2-digit' }).format(
    new Date(),
  );

  return (
    <SettingsForm
      title={t('settings.timezone.title')}
      onSubmit={() => update.mutate({ timezone })}
      isPending={update.isPending}
      isSuccess={update.isSuccess}
      error={update.error}
    >
      <div className={styles.field}>
        <label htmlFor={selectId} className={styles.label}>
          {t('settings.timezone.label')}
        </label>
        <select
          id={selectId}
          className={styles.select}
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
          aria-describedby={hintId}
        >
          {options.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
        <p id={hintId} className={styles.hint}>
          {t('settings.timezone.hint', { time: localTime })}
        </p>
      </div>
      {device !== timezone && (
        <div className={styles.device}>
          <span>{t('settings.timezone.device', { zone: device.replaceAll('_', ' ') })}</span>
          <Button variant="ghost" onClick={() => setTimezone(device)}>
            {t('settings.timezone.useDevice')}
          </Button>
        </div>
      )}
    </SettingsForm>
  );
}
