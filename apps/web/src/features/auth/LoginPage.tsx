import { loginInputSchema } from '@frc/shared';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useLogin } from './authApi.ts';
import styles from './AuthForm.module.css';
import { useFormErrors } from './useFormErrors.ts';

export function LoginPage() {
  const { t } = useTranslation();
  const { errorMessage, fieldMessage } = useErrorMessage();
  const [searchParams] = useSearchParams();
  const login = useLogin();
  const { fieldErrors, setFieldErrors, formError, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    clearFieldErrors();
    const { data, errors } = validateForm(loginInputSchema, { email, password });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    login.mutate(data, {
      onError: (error) => applyApiError(error, ['email', 'password']),
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('auth.login.title')}</h1>
        <p className={styles.subtitle}>{t('auth.login.subtitle')}</p>
      </div>
      {searchParams.get('reset') === 'done' && formError === null && (
        <Alert tone="success">{t('auth.reset.done')}</Alert>
      )}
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
      <TextField
        label={t('auth.fields.password')}
        type="password"
        name="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearFieldError('password');
        }}
        error={fieldMessage(fieldErrors['password'])}
        required
      />
      <p className={styles.forgot}>
        <Link to="/forgot-password">{t('auth.login.forgot')}</Link>
      </p>
      <Button type="submit" fullWidth loading={login.isPending}>
        {login.isPending ? t('auth.login.submitting') : t('auth.login.submit')}
      </Button>
      <p className={styles.switch}>
        {t('auth.login.switchPrompt')}{' '}
        <Link to={{ pathname: '/register', search: searchParams.toString() }}>{t('auth.login.switchLink')}</Link>
      </p>
    </form>
  );
}
