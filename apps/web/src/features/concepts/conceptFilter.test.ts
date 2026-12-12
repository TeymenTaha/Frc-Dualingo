import type { ConceptSummaryDto } from '@frc/shared';
import { describe, expect, it } from 'vitest';
import { filterConcepts } from './conceptFilter.ts';

const concept = (slug: string, trackSlug: string, status: ConceptSummaryDto['status'], tr: string, en: string): ConceptSummaryDto => ({
  slug,
  trackSlug,
  status,
  title: { tr, en },
  summary: { tr: `${tr} özeti`, en: `${en} summary` },
  learnedAt: status === 'learned' ? '2026-12-12T10:00:00.000Z' : null,
  introducedIn: null,
});

const list = [
  concept('can-bus', 'electronics', 'learned', 'CAN Hattı', 'CAN Bus'),
  concept('integer-division', 'software', 'learned', 'Tam Sayı Bölmesi', 'Integer Division'),
  concept('polycarbonate', 'mechanical', 'seen', 'Polikarbonat', 'Polycarbonate'),
];

describe('filterConcepts', () => {
  it('filters by status and track', () => {
    expect(filterConcepts(list, { status: 'learned', trackSlug: null, query: '' }, 'en').map((c) => c.slug)).toEqual([
      'can-bus',
      'integer-division',
    ]);
    expect(filterConcepts(list, { status: 'learned', trackSlug: 'software', query: '' }, 'en').map((c) => c.slug)).toEqual([
      'integer-division',
    ]);
    expect(filterConcepts(list, { status: 'seen', trackSlug: null, query: '' }, 'en').map((c) => c.slug)).toEqual(['polycarbonate']);
  });

  it('searches title and summary in the current locale, case-insensitively, with every term', () => {
    expect(filterConcepts(list, { status: 'learned', trackSlug: null, query: 'BÖLME' }, 'tr').map((c) => c.slug)).toEqual([
      'integer-division',
    ]);
    // Turkish dotted/dotless i: "HATTI" lowercases to "hattı" in Turkish.
    expect(filterConcepts(list, { status: 'learned', trackSlug: null, query: 'HATTI' }, 'tr').map((c) => c.slug)).toEqual(['can-bus']);
    expect(filterConcepts(list, { status: 'learned', trackSlug: null, query: 'can summary' }, 'en').map((c) => c.slug)).toEqual([
      'can-bus',
    ]);
    expect(filterConcepts(list, { status: 'learned', trackSlug: null, query: 'gear' }, 'en')).toEqual([]);
  });
});
