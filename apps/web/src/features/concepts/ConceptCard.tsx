import type { ConceptDto } from '@frc/shared';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { CodeBlock } from '../../components/content/CodeBlock.tsx';
import { Diagram } from '../../components/content/Diagram.tsx';
import { InlineMarkdown, Markdown } from '../../components/content/Markdown.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import styles from './ConceptCard.module.css';
import { useConcept, useSetConceptLearned } from './conceptsApi.ts';

interface ConceptCardProps {
  slug: string;
  lessonLinks: boolean;
  canGoBack: boolean;
  onBack: () => void;
  onClose: () => void;
  onOpenRelated: (slug: string) => void;
}

export function ConceptCard({ slug, lessonLinks, canGoBack, onBack, onClose, onOpenRelated }: ConceptCardProps) {
  const { t } = useTranslation();
  const concept = useConcept(slug);

  return (
    <div className={styles.card}>
      <header className={styles.header}>
        {canGoBack && (
          <button type="button" className={styles.iconButton} onClick={onBack} aria-label={t('concepts.back')}>
            <span aria-hidden="true">←</span>
          </button>
        )}
        <span className={styles.kicker}>{t('concepts.cardLabel')}</span>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label={t('concepts.close')}>
          <span aria-hidden="true">×</span>
        </button>
      </header>
      {concept.isPending && (
        <div className={styles.center}>
          <Spinner label={t('concepts.loading')} />
        </div>
      )}
      {concept.isError && (
        <div className={styles.center}>
          <LoadError error={concept.error} onRetry={() => void concept.refetch()} />
        </div>
      )}
      {concept.data && <ConceptContent concept={concept.data} lessonLinks={lessonLinks} onOpenRelated={onOpenRelated} />}
    </div>
  );
}

function ConceptContent({
  concept,
  lessonLinks,
  onOpenRelated,
}: {
  concept: ConceptDto;
  lessonLinks: boolean;
  onOpenRelated: (slug: string) => void;
}) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { errorMessage } = useErrorMessage();
  const setLearned = useSetConceptLearned();
  const learned = concept.status === 'learned';
  const lesson = concept.introducedIn;
  const lessonOpen = lesson !== null && (lesson.status === 'available' || lesson.status === 'completed');

  return (
    <>
      <div className={styles.body}>
        <div>
          <span className={styles.track} style={{ '--track-color': trackAccent(concept.trackSlug) } as CSSProperties}>
            {localized(concept.track.name)}
          </span>
          <h2 id="concept-title" className={styles.title}>
            <InlineMarkdown source={localized(concept.title)} />
          </h2>
          <p className={styles.summary}>
            <InlineMarkdown source={localized(concept.summary)} />
          </p>
        </div>

        <section aria-labelledby="concept-detail" className={styles.section}>
          <h3 id="concept-detail" className={styles.heading}>
            {t('concepts.detail')}
          </h3>
          <Markdown source={localized(concept.detail)} />
        </section>

        {concept.diagram && (
          <div className={styles.figure}>
            <Diagram diagram={concept.diagram} />
          </div>
        )}

        <section aria-labelledby="concept-usage" className={styles.section}>
          <h3 id="concept-usage" className={styles.heading}>
            {t('concepts.usage')}
          </h3>
          <Markdown source={localized(concept.usage)} />
        </section>

        <section aria-labelledby="concept-examples" className={styles.section}>
          <h3 id="concept-examples" className={styles.heading}>
            {concept.examples.length > 1 ? t('concepts.examples') : t('concepts.example')}
          </h3>
          {concept.examples.map((example, index) => (
            <div key={index} className={styles.example}>
              <Markdown source={localized(example.text)} />
              {example.code !== undefined && <CodeBlock code={example.code} />}
            </div>
          ))}
        </section>

        {concept.related.length > 0 && (
          <section aria-labelledby="concept-related" className={styles.section}>
            <h3 id="concept-related" className={styles.heading}>
              {t('concepts.related')}
            </h3>
            <ul className={styles.related}>
              {concept.related.map((related) => (
                <li key={related.slug}>
                  <button type="button" className={styles.relatedButton} onClick={() => onOpenRelated(related.slug)}>
                    <InlineMarkdown source={localized(related.title)} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {lesson && (
          <section aria-labelledby="concept-lesson" className={styles.section}>
            <h3 id="concept-lesson" className={styles.heading}>
              {t('concepts.introducedIn')}
            </h3>
            <p className={styles.lesson}>
              <span>{localized(lesson.title)}</span>
              {lessonLinks && lessonOpen && (
                <Link to={`/lesson/${lesson.slug}`} className={styles.lessonLink}>
                  {lesson.status === 'completed' ? t('concepts.reviewLesson') : t('concepts.openLesson')}
                </Link>
              )}
              {lessonLinks && !lessonOpen && (
                <span className={styles.muted}>
                  {lesson.status === 'locked' ? t('concepts.lessonLocked') : t('concepts.lessonOtherTrack')}
                </span>
              )}
            </p>
          </section>
        )}
      </div>

      <footer className={styles.footer}>
        {setLearned.isError && (
          <p role="alert" className={styles.error}>
            {errorMessage(setLearned.error)}
          </p>
        )}
        <p className={styles.status} aria-live="polite">
          {learned ? t('concepts.learnedStatus') : t('concepts.notLearnedStatus')}
        </p>
        {/* Not disabled while saving: a disabled button would drop keyboard focus inside the dialog. */}
        <Button
          variant={learned ? 'secondary' : 'primary'}
          fullWidth
          aria-pressed={learned}
          aria-busy={setLearned.isPending || undefined}
          onClick={() => {
            if (!setLearned.isPending) setLearned.mutate({ slug: concept.slug, learned: !learned });
          }}
        >
          {learned ? t('concepts.unmarkLearned') : t('concepts.markLearned')}
        </Button>
      </footer>
    </>
  );
}
