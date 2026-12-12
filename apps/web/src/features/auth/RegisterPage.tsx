import { isValidTimeZone, registerInputSchema } from '@frc/shared';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useRegister } from './authApi.ts';
import styles from './AuthForm.module.css';
import { useFormErrors } from './useFormErrors.ts';

function browserTimeZone(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zone && isValidTimeZone(zone) ? zone : 'UTC';
}

export function RegisterPage() {
  const { t, locale } = useTranslation();
  const { errorMessage, fieldMessage } = useErrorMessage();
  const [searchParams] = useSearchParams();
  const register = useRegister();
  const { fieldErrors, setFieldErrors, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [formError, setFormError] = useState<unknown>(null);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const { data, errors } = validateForm(registerInputSchema, {
      email,
      username,
      password,
      locale,
      timezone: browserTimeZone(),
    });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    register.mutate(data, {
      onError: (error) => {
        if (!applyApiError(error, ['email', 'username', 'password'])) setFormError(error);
      },
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('auth.register.title')}</h1>
        <p className={styles.subtitle}>{t('auth.register.subtitle')}</p>
      </div>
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
        label={t('auth.fields.username')}
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={username}
        onChange={(event) => {
          setUsername(event.target.value);
          clearFieldError('username');
        }}
        hint={t('auth.fields.usernameHint')}
        error={fieldMessage(fieldErrors['username'])}
        required
      />
      <TextField
        label={t('auth.fields.password')}
        type="password"
        name="password"
        autoComplete="new-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearFieldError('password');
        }}
        hint={t('auth.fields.passwordHint')}
        error={fieldMessage(fieldErrors['password'])}
        required
      />
      <Button type="submit" fullWidth loading={register.isPending}>
        {register.isPending ? t('auth.register.submitting') : t('auth.register.submit')}
      </Button>
      <p className={styles.switch}>
        {t('auth.register.switchPrompt')} <Link to={{ pathname: '/login', search: searchParams.toString() }}>{t('auth.register.switchLink')}</Link>
      </p>
    </form>
  );
}
