import { useTranslation } from '../../i18n/useTranslation.ts';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { Alert } from './Alert.tsx';
import { Button } from './Button.tsx';
import styles from './LoadError.module.css';

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();
  return (
    <div className={styles.wrapper}>
      <Alert tone="error">
        {t('errors.loadFailed')} {errorMessage(error)}
      </Alert>
      <Button variant="secondary" onClick={onRetry}>
        {t('common.retry')}
      </Button>
    </div>
  );
}
