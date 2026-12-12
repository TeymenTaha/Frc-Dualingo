import { updateSettingsInputSchema } from '@frc/shared';
import { useState } from 'react';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import { useUpdateSettings } from '../profile/profileApi.ts';
import { SettingsForm } from './SettingsForm.tsx';

export function AccountSettings() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const { fieldMessage } = useErrorMessage();
  const update = useUpdateSettings();
  const { fieldErrors, setFieldErrors, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [displayName, setDisplayName] = useState(me.displayName ?? '');

  function save() {
    const { data, errors } = validateForm(updateSettingsInputSchema, { displayName });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    update.mutate(data, { onError: (error) => applyApiError(error, ['displayName']) });
  }

  return (
    <SettingsForm
      title={t('settings.account.title')}
      onSubmit={save}
      isPending={update.isPending}
      isSuccess={update.isSuccess}
      error={Object.keys(fieldErrors).length > 0 ? null : update.error}
    >
      <TextField
        label={t('settings.account.displayName')}
        hint={t('settings.account.displayNameHint')}
        value={displayName}
        onChange={(event) => {
          setDisplayName(event.target.value);
          clearFieldError('displayName');
        }}
        error={fieldMessage(fieldErrors['displayName'])}
        autoComplete="name"
        name="displayName"
      />
    </SettingsForm>
  );
}
