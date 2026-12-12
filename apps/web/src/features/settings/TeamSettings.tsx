import { updateTeamInputSchema } from '@frc/shared';
import { useState } from 'react';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import { useUpdateTeam } from '../profile/profileApi.ts';
import { parseTeamNumberInput } from '../profile/teamNumber.ts';
import { TeamNumberField } from '../profile/TeamNumberField.tsx';
import { SettingsForm } from './SettingsForm.tsx';
import styles from './SettingsPage.module.css';

export function TeamSettings() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const { fieldMessage } = useErrorMessage();
  const update = useUpdateTeam();
  const { fieldErrors, setFieldErrors, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [teamText, setTeamText] = useState(me.team ? String(me.team.frcNumber) : '');

  function save() {
    const { data, errors } = validateForm(updateTeamInputSchema, { teamNumber: parseTeamNumberInput(teamText) });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    update.mutate(data, { onError: (error) => applyApiError(error, ['teamNumber']) });
  }

  return (
    <SettingsForm
      title={t('settings.team.title')}
      onSubmit={save}
      isPending={update.isPending}
      isSuccess={update.isSuccess}
      error={Object.keys(fieldErrors).length > 0 ? null : update.error}
    >
      <div className={styles.narrow}>
        <TeamNumberField
          value={teamText}
          onChange={(text) => {
            setTeamText(text);
            clearFieldError('teamNumber');
          }}
          error={fieldMessage(fieldErrors['teamNumber'])}
        />
      </div>
    </SettingsForm>
  );
}
