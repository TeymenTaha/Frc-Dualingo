import { useParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ApiError } from '../../lib/apiClient.ts';
import { usePublicProfile } from './profileApi.ts';
import { ProfileSummary } from './ProfileSummary.tsx';

export function PublicProfilePage() {
  const { username = '' } = useParams();
  const { t } = useTranslation();
  const profile = usePublicProfile(username);

  if (profile.isPending) return <Spinner label={t('common.loading')} />;
  if (profile.isError) {
    if (profile.error instanceof ApiError && profile.error.status === 404) {
      return <Alert tone="info">{t('profile.notFound')}</Alert>;
    }
    return <LoadError error={profile.error} onRetry={() => void profile.refetch()} />;
  }
  return <ProfileSummary {...profile.data} />;
}
