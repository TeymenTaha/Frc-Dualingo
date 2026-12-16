import { Navigate, useNavigate, useParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { PracticeCard } from '../practice/PracticeCard.tsx';
import { useLearnTrack, usePathDetail, useSetActiveTrack } from './learnApi.ts';
import { PathList } from './PathList.tsx';
import { PathMap } from './PathMap.tsx';
import { TrackSelector } from './TrackSelector.tsx';
import styles from './LearnPage.module.css';

/** /learn → active track; /learn/:trackSlug → its current path; /learn/:trackSlug/:pathSlug. */
export function LearnPage() {
  const me = useCurrentUser();
  const { trackSlug } = useParams();
  const defaultTrack = me.activeTrackSlug ?? me.tracks[0]?.slug;

  if (!trackSlug || !me.tracks.some((track) => track.slug === trackSlug)) {
    return defaultTrack ? <Navigate to={`/learn/${defaultTrack}`} replace /> : null;
  }
  return <TrackLearning key={trackSlug} trackSlug={trackSlug} />;
}

function TrackLearning({ trackSlug }: { trackSlug: string }) {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const { pathSlug } = useParams();
  const navigate = useNavigate();
  const setActiveTrack = useSetActiveTrack();
  const learn = useLearnTrack(trackSlug);
  const selectedPathSlug = pathSlug ?? learn.data?.currentPathSlug ?? null;
  const path = usePathDetail(selectedPathSlug);

  function selectTrack(slug: string) {
    if (slug === trackSlug) return;
    navigate(`/learn/${slug}`);
    setActiveTrack.mutate({ trackSlug: slug });
  }

  return (
    <>
      {me.tracks.length > 1 && <TrackSelector tracks={me.tracks} value={trackSlug} onChange={selectTrack} />}

      <PracticeCard trackSlug={trackSlug} hideWhenEmpty className={styles.practice} />

      {learn.isPending && <Spinner label={t('common.loading')} />}
      {learn.isError && <LoadError error={learn.error} onRetry={() => void learn.refetch()} />}
      {learn.data && learn.data.paths.length === 0 && <Alert tone="info">{t('learn.noPaths')}</Alert>}

      {learn.data && learn.data.paths.length > 0 && (
        <div className={styles.layout}>
          <aside className={styles.paths}>
            <PathList
              paths={learn.data.paths}
              selectedSlug={selectedPathSlug}
              onSelect={(slug) => navigate(`/learn/${trackSlug}/${slug}`)}
            />
          </aside>
          <div className={styles.map}>
            {path.isPending && <Spinner label={t('common.loading')} />}
            {path.isError && <LoadError error={path.error} onRetry={() => void path.refetch()} />}
            {path.data && <PathMap key={path.data.slug} path={path.data} />}
          </div>
        </div>
      )}
    </>
  );
}
