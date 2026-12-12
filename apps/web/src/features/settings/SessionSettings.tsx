import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useLogout } from '../auth/authApi.ts';

export function SessionSettings() {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();
  const logout = useLogout();
  return (
    <Section title={t('settings.session.title')}>
      <p>{t('settings.session.description')}</p>
      {logout.isError && <Alert tone="error">{errorMessage(logout.error)}</Alert>}
      <div>
        <Button variant="danger" onClick={() => logout.mutate()} loading={logout.isPending}>
          {t('auth.logout')}
        </Button>
      </div>
    </Section>
  );
}
