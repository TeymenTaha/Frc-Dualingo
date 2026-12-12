import { Link } from 'react-router';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useTranslation } from '../i18n/useTranslation.ts';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('pages.notFound.title')} description={t('pages.notFound.description')} />
      <Link to="/">{t('pages.notFound.backHome')}</Link>
    </>
  );
}
