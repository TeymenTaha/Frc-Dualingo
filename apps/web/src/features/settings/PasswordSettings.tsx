import { changePasswordInputSchema } from '@frc/shared';
import { useState } from 'react';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useChangePassword } from '../auth/authApi.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import { SettingsForm } from './SettingsForm.tsx';

const FIELDS = ['currentPassword', 'newPassword'] as const;

export function PasswordSettings() {
  const { t } = useTranslation();
  const { fieldMessage } = useErrorMessage();
  const change = useChangePassword();
  const { fieldErrors, setFieldErrors, formError, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  function save() {
    const { data, errors } = validateForm(changePasswordInputSchema, { currentPassword, newPassword });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    change.mutate(data, {
      onSuccess: () => {
        setCurrentPassword('');
        setNewPassword('');
      },
      onError: (error) => applyApiError(error, [...FIELDS]),
    });
  }

  return (
    <SettingsForm
      title={t('settings.password.title')}
      onSubmit={save}
      isPending={change.isPending}
      isSuccess={change.isSuccess}
      error={formError}
    >
      <p>{t('settings.password.description')}</p>
      <TextField
        label={t('settings.password.current')}
        type="password"
        autoComplete="current-password"
        name="currentPassword"
        value={currentPassword}
        onChange={(event) => {
          setCurrentPassword(event.target.value);
          clearFieldError('currentPassword');
        }}
        error={fieldMessage(fieldErrors['currentPassword'])}
      />
      <TextField
        label={t('settings.password.new')}
        hint={t('auth.fields.passwordHint')}
        type="password"
        autoComplete="new-password"
        name="newPassword"
        value={newPassword}
        onChange={(event) => {
          setNewPassword(event.target.value);
          clearFieldError('newPassword');
        }}
        error={fieldMessage(fieldErrors['newPassword'])}
      />
    </SettingsForm>
  );
}
