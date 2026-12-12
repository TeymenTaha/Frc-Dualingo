import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useMe } from './authApi.ts';
import { safeRedirectPath } from './redirect.ts';

const ONBOARDING_PATH = '/onboarding';

/** Signed-in area. Unauthenticated users go to login; users who have not onboarded go to onboarding. */
export function RequireAuth() {
  const me = useMe();
  const location = useLocation();
  const { t, setLocale } = useTranslation();
  const serverLocale = me.data?.locale;

  // The account's language is the source of truth once signed in.
  useEffect(() => {
    if (serverLocale) setLocale(serverLocale);
  }, [serverLocale, setLocale]);

  if (me.isPending) return <Spinner label={t('common.loading')} />;
  if (me.isError) return <LoadError error={me.error} onRetry={() => void me.refetch()} />;

  if (!me.data) {
    const target = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(target)}`} replace />;
  }
  const onOnboarding = location.pathname === ONBOARDING_PATH;
  if (!me.data.onboardingCompleted && !onOnboarding) return <Navigate to={ONBOARDING_PATH} replace />;
  if (me.data.onboardingCompleted && onOnboarding) return <Navigate to="/" replace />;

  return <Outlet />;
}

/** Login and registration; signed-in users are sent on to where they were going. */
export function RequireGuest() {
  const me = useMe();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();

  if (me.isPending) return <Spinner label={t('common.loading')} />;
  if (me.data) return <Navigate to={safeRedirectPath(searchParams.get('redirect'))} replace />;
  // On a load error the forms are still usable; submitting will surface the problem.
  return <Outlet />;
}
