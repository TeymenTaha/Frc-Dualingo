import type { ConceptSummaryDto, Locale } from '@frc/shared';
import { inlineText } from '../../lib/markdown.ts';

export interface ConceptFilter {
  status: 'learned' | 'seen';
  trackSlug: string | null;
  query: string;
}

/** Client-side filtering of the user's concept list (bounded by their own progress). */
export function filterConcepts(concepts: ConceptSummaryDto[], filter: ConceptFilter, locale: Locale): ConceptSummaryDto[] {
  const terms = filter.query.trim().toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  return concepts.filter((concept) => {
    if (concept.status !== filter.status) return false;
    if (filter.trackSlug !== null && concept.trackSlug !== filter.trackSlug) return false;
    const haystack = inlineText(`${concept.title[locale]} ${concept.summary[locale]}`).toLocaleLowerCase(locale);
    return terms.every((term) => haystack.includes(term));
  });
}
