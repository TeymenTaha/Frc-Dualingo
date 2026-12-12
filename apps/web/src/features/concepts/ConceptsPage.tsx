import type { ConceptSummaryDto } from '@frc/shared';
import { useId, useMemo, useState, type CSSProperties } from 'react';
import { useConceptOpener } from '../../components/content/conceptLinks.ts';
import { InlineMarkdown } from '../../components/content/Markdown.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { PageHeader } from '../../components/ui/PageHeader.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import { useTracks } from '../tracks/tracksApi.ts';
import { ConceptCardProvider } from './ConceptCardProvider.tsx';
import { filterConcepts, type ConceptFilter } from './conceptFilter.ts';
import { useMyConcepts } from './conceptsApi.ts';
import styles from './ConceptsPage.module.css';

/** Learned Concepts page: /concepts */
export function ConceptsPage() {
  const { t } = useTranslation();
  return (
    <ConceptCardProvider lessonLinks>
      <PageHeader title={t('nav.concepts')} description={t('pages.concepts.description')} />
      <ConceptBrowser />
    </ConceptCardProvider>
  );
}

function ConceptBrowser() {
  const { t, locale } = useTranslation();
  const localized = useLocalized();
  const concepts = useMyConcepts();
  const tracks = useTracks();
  const [filter, setFilter] = useState<ConceptFilter>({ status: 'learned', trackSlug: null, query: '' });
  const searchId = useId();
  const trackId = useId();

  const all = concepts.data?.concepts;
  const visible = useMemo(() => (all ? filterConcepts(all, filter, locale) : []), [all, filter, locale]);

  if (concepts.isPending) return <Spinner label={t('common.loading')} />;
  if (concepts.isError) return <LoadError error={concepts.error} onRetry={() => void concepts.refetch()} />;

  const count = (status: ConceptFilter['status']) => concepts.data.concepts.filter((concept) => concept.status === status).length;
  const trackOptions = (tracks.data ?? []).filter((track) => concepts.data.concepts.some((concept) => concept.trackSlug === track.slug));
  const filtered = filter.trackSlug !== null || filter.query.trim() !== '';

  return (
    <div className={styles.browser}>
      <div className={styles.tabs} role="group" aria-label={t('concepts.tabsLabel')}>
        {(['learned', 'seen'] as const).map((status) => (
          <button
            key={status}
            type="button"
            className={styles.tab}
            aria-pressed={filter.status === status}
            onClick={() => setFilter((current) => ({ ...current, status }))}
          >
            {t(status === 'learned' ? 'concepts.tabLearned' : 'concepts.tabSeen', { count: count(status) })}
          </button>
        ))}
      </div>

      <div className={styles.filters} role="search">
        <div className={styles.field}>
          <label htmlFor={searchId} className={styles.label}>
            {t('concepts.searchLabel')}
          </label>
          <input
            id={searchId}
            type="search"
            className={styles.input}
            placeholder={t('concepts.searchPlaceholder')}
            value={filter.query}
            onChange={(event) => setFilter((current) => ({ ...current, query: event.target.value }))}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={trackId} className={styles.label}>
            {t('concepts.trackFilter')}
          </label>
          <select
            id={trackId}
            className={styles.input}
            value={filter.trackSlug ?? ''}
            onChange={(event) => setFilter((current) => ({ ...current, trackSlug: event.target.value || null }))}
          >
            <option value="">{t('concepts.allTracks')}</option>
            {trackOptions.map((track) => (
              <option key={track.slug} value={track.slug}>
                {localized(track.name)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className={styles.count} aria-live="polite">
        {t('concepts.resultCount', { count: visible.length })}
      </p>

      {visible.length === 0 ? (
        <p className={styles.empty}>
          {filtered ? t('concepts.noResults') : t(filter.status === 'learned' ? 'concepts.emptyLearned' : 'concepts.emptySeen')}
        </p>
      ) : (
        <ul className={styles.list}>
          {visible.map((concept) => (
            <ConceptRow key={concept.slug} concept={concept} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ConceptRow({ concept }: { concept: ConceptSummaryDto }) {
  const { t, locale } = useTranslation();
  const localized = useLocalized();
  const open = useConceptOpener();
  const title = localized(concept.title);
  const lessonTitle = concept.introducedIn ? localized(concept.introducedIn.title) : null;
  const learnedOn =
    concept.learnedAt === null ? null : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(concept.learnedAt));

  return (
    <li>
      <button
        type="button"
        className={styles.row}
        style={{ '--track-color': trackAccent(concept.trackSlug) } as CSSProperties}
        aria-haspopup="dialog"
        onClick={() => open?.(concept.slug)}
      >
        <span className={styles.title}>
          <InlineMarkdown source={title} />
        </span>
        <span className={styles.summary}>
          <InlineMarkdown source={localized(concept.summary)} />
        </span>
        <span className={styles.meta}>
          {lessonTitle && <span>{t('concepts.introducedInLesson', { lesson: lessonTitle })}</span>}
          {learnedOn && <span>{t('concepts.learnedOn', { date: learnedOn })}</span>}
        </span>
      </button>
    </li>
  );
}
