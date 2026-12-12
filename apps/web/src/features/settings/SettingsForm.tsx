import type { FormEvent, ReactNode } from 'react';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './SettingsForm.module.css';

interface SettingsFormProps {
  title: string;
  onSubmit: () => void;
  isPending: boolean;
  isSuccess: boolean;
  /** Request error to show as a form-level message. */
  error: unknown;
  children: ReactNode;
}

/** A settings section with its own save button and saved/error feedback. */
export function SettingsForm({ title, onSubmit, isPending, isSuccess, error, children }: SettingsFormProps) {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <Section title={title}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {children}
        {error !== null && error !== undefined && <Alert tone="error">{errorMessage(error)}</Alert>}
        <div className={styles.footer}>
          <Button type="submit" variant="secondary" loading={isPending}>
            {isPending ? t('common.saving') : t('common.save')}
          </Button>
          {isSuccess && (
            <span className={styles.saved} role="status">
              <span aria-hidden="true">✓</span> {t('common.saved')}
            </span>
          )}
        </div>
      </form>
    </Section>
  );
}
