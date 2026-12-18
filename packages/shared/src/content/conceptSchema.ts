import { z } from 'zod';
import { diagramSchema } from './diagramSchema.ts';
import { contentSourceSchema } from './lessonSchema.ts';
import { localizedTextSchema } from './localizedText.ts';
import { contentSlugSchema } from './schemas.ts';

const CONCEPT_REFERENCE = /\[\[concept:([a-z0-9]+(?:-[a-z0-9]+)*)\|[^\]]+\]\]/g;

/** Concept slugs referenced as `[[concept:slug|text]]` in markdown, in order of first appearance. */
export function findConceptReferences(markdown: string): string[] {
  return [...new Set([...markdown.matchAll(CONCEPT_REFERENCE)].map((match) => match[1] ?? ''))];
}

export const conceptExampleSchema = z
  .object({
    /** Short markdown explanation of the example. */
    text: localizedTextSchema,
    /** Optional code shown under the text; shared by both locales. */
    code: z.string().min(1).max(2000).optional(),
  })
  .strict();

/**
 * `content/concepts/<slug>.json` – a knowledge card. Concepts are shared records: lessons link to
 * them with `[[concept:slug|text]]` in text blocks, and the same slug is reused across lessons.
 */
export const conceptFileSchema = z
  .object({
    slug: contentSlugSchema,
    /** Track the concept belongs to (used for filtering). */
    track: contentSlugSchema,
    title: localizedTextSchema,
    /** One or two sentences, shown in lists and at the top of the card. */
    summary: localizedTextSchema,
    /** Markdown: what it is and how it works. */
    detail: localizedTextSchema,
    /** Markdown: where and how it is used in practice on an FRC team. */
    usage: localizedTextSchema,
    examples: z.array(conceptExampleSchema).min(1).max(4),
    diagram: diagramSchema.optional(),
    /** Other concept slugs, shown as links on the card. */
    related: z.array(contentSlugSchema).max(6).default([]),
    sources: z.array(contentSourceSchema).min(1),
  })
  .strict()
  .superRefine((concept, ctx) => {
    if (concept.related.includes(concept.slug)) {
      ctx.addIssue({ code: 'custom', path: ['related'], message: 'A concept cannot be related to itself' });
    }
    if (new Set(concept.related).size !== concept.related.length) {
      ctx.addIssue({ code: 'custom', path: ['related'], message: 'Related concepts must be distinct' });
    }
    for (const locale of ['tr', 'en'] as const) {
      for (const field of ['summary', 'detail', 'usage'] as const) {
        if (findConceptReferences(concept[field][locale]).length > 0) {
          ctx.addIssue({
            code: 'custom',
            path: [field, locale],
            message: 'Use "related" instead of concept references',
          });
        }
      }
    }
  });

export type ConceptFile = z.infer<typeof conceptFileSchema>;
export type ConceptExample = z.infer<typeof conceptExampleSchema>;
