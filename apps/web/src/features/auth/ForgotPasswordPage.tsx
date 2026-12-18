import { requestPasswordResetInputSchema } from '@frc/shared';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useRequestPasswordReset } from './authApi.ts';
import styles from './AuthForm.module.css';
import { useFormErrors } from './useFormErrors.ts';

/** /forgot-password: asks for a reset link by e-mail. */
export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { errorMessage, fieldMessage } = useErrorMessage();
  const request = useRequestPasswordReset();
  const { fieldErrors, setFieldErrors, formError, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [email, setEmail] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    clearFieldErrors();
    const { data, errors } = validateForm(requestPasswordResetInputSchema, { email });
    if (errors) return setFieldErrors(errors);
    request.mutate(data, { onError: (error) => applyApiError(error, ['email']) });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('auth.forgot.title')}</h1>
        <p className={styles.subtitle}>{t('auth.forgot.subtitle')}</p>
      </div>
      {request.isSuccess ? (
        <Alert tone="success">{t('auth.forgot.sent')}</Alert>
      ) : (
        <>
          {formError !== null && <Alert tone="error">{errorMessage(formError)}</Alert>}
          <TextField
            label={t('auth.fields.email')}
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError('email');
            }}
            error={fieldMessage(fieldErrors['email'])}
            required
          />
          <Button type="submit" fullWidth loading={request.isPending}>
            {request.isPending ? t('auth.forgot.submitting') : t('auth.forgot.submit')}
          </Button>
        </>
      )}
      <p className={styles.switch}>
        <Link to="/login">{t('auth.forgot.backToLogin')}</Link>
      </p>
    </form>
  );
}
