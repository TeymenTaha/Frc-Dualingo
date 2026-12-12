import { deleteAccountInputSchema } from '@frc/shared';
import { useState, type FormEvent } from 'react';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useDeleteAccount } from '../auth/authApi.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import styles from './DeleteAccountSettings.module.css';

/** Two steps: reveal the form, then confirm with the password. Deletion cannot be undone. */
export function DeleteAccountSettings() {
  const { t } = useTranslation();
  const { errorMessage, fieldMessage } = useErrorMessage();
  const remove = useDeleteAccount();
  const { fieldErrors, setFieldErrors, formError, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const { data, errors } = validateForm(deleteAccountInputSchema, { password });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    // On success the route guard sends the signed-out user to the login page.
    remove.mutate(data, { onError: (error) => applyApiError(error, ['password']) });
  }

  return (
    <Section title={t('settings.deleteAccount.title')}>
      <p>{t('settings.deleteAccount.description')}</p>
      {!open ? (
        <div>
          <Button variant="danger" onClick={() => setOpen(true)}>
            {t('settings.deleteAccount.start')}
          </Button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit} noValidate>
          <Alert tone="error">{t('settings.deleteAccount.warning')}</Alert>
          <TextField
            label={t('settings.deleteAccount.password')}
            type="password"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearFieldError('password');
            }}
            error={fieldMessage(fieldErrors['password'])}
          />
          {formError !== null && <Alert tone="error">{errorMessage(formError)}</Alert>}
          <div className={styles.actions}>
            <Button type="submit" variant="danger" loading={remove.isPending}>
              {t('settings.deleteAccount.confirm')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setOpen(false);
                setPassword('');
                clearFieldErrors();
              }}
            >
              {t('common.cancel')}
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}
