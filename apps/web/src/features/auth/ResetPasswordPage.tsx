import { confirmPasswordResetInputSchema } from '@frc/shared';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ApiError } from '../../lib/apiClient.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useConfirmPasswordReset } from './authApi.ts';
import styles from './AuthForm.module.css';
import { useFormErrors } from './useFormErrors.ts';

/** /reset-password?token=…: sets a new password from an e-mailed link. */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { errorMessage, fieldMessage } = useErrorMessage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const confirm = useConfirmPasswordReset();
  const { fieldErrors, setFieldErrors, formError, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [newPassword, setNewPassword] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    clearFieldErrors();
    const { data, errors } = validateForm(confirmPasswordResetInputSchema, { token, newPassword });
    if (errors) return setFieldErrors(errors);
    confirm.mutate(data, {
      onSuccess: () => navigate('/login?reset=done', { replace: true }),
      onError: (error) => applyApiError(error, ['newPassword']),
    });
  }

  const linkInvalid = !token || (formError instanceof ApiError && formError.code === 'RESET_TOKEN_INVALID');
  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('auth.reset.title')}</h1>
        <p className={styles.subtitle}>{t('auth.reset.subtitle')}</p>
      </div>
      {linkInvalid ? (
        <>
          <Alert tone="error">{t('errors.api.RESET_TOKEN_INVALID')}</Alert>
          <p className={styles.switch}>
            <Link to="/forgot-password">{t('auth.reset.requestNew')}</Link>
          </p>
        </>
      ) : (
        <>
          {formError !== null && <Alert tone="error">{errorMessage(formError)}</Alert>}
          <TextField
            label={t('auth.reset.newPassword')}
            type="password"
            name="newPassword"
            autoComplete="new-password"
            hint={t('auth.fields.passwordHint')}
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              clearFieldError('newPassword');
            }}
            error={fieldMessage(fieldErrors['newPassword'])}
            required
          />
          <Button type="submit" fullWidth loading={confirm.isPending}>
            {confirm.isPending ? t('auth.reset.submitting') : t('auth.reset.submit')}
          </Button>
        </>
      )}
    </form>
  );
}
