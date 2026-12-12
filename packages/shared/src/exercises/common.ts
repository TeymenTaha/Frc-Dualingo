import { z } from 'zod';
import { contentSlugSchema } from '../content/schemas.ts';
import { localizedTextSchema } from '../content/localizedText.ts';
import type { LocalizedText } from '../i18n/locales.ts';

/** Per-attempt context; `seed` makes shuffling and opaque ids stable within one attempt. */
export interface ExerciseContext {
  seed: string;
}

/** Result of grading one answer. Computed only on the server. */
export interface Evaluation {
  correct: boolean;
  /** Ids of the parts of the answer that are wrong (options, blanks, lines…), for highlighting. */
  mistakes: string[];
  /** Targeted feedback for specific wrong choices, shown in addition to the explanation. */
  feedback: LocalizedText[];
}

/** Fields every authored exercise has. */
export const exerciseBaseShape = {
  /** Unique within the lesson; stable identity used by the importer and progress records. */
  key: contentSlugSchema,
  prompt: localizedTextSchema,
  /** Why the correct answer is correct; shown after every answer. */
  explanation: localizedTextSchema,
  hint: localizedTextSchema.optional(),
};

/** Fields every exercise view (sent to the client) has. */
export interface ExerciseViewBase {
  key: string;
  prompt: LocalizedText;
  hint: LocalizedText | null;
}

export const optionIdSchema = z.string().regex(/^[a-z0-9-]{1,20}$/, 'Option ids use lowercase letters, digits and hyphens');

/** Java (or other) source shown with an exercise; plain text, never executed. */
export const codeSchema = z.string().min(1).max(4000);

/** FNV-1a 32-bit hash. */
function hash(input: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < input.length; index++) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

/** Deterministic PRNG (mulberry32) seeded from a string. */
export function seededRandom(seed: string): () => number {
  let state = hash(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle; with `avoidIdentity` a multi-item result never equals the input order. */
export function shuffled<T>(items: readonly T[], seed: string, avoidIdentity = false): T[] {
  const random = seededRandom(seed);
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap] as T, result[index] as T];
  }
  if (avoidIdentity && result.length > 1 && result.every((item, index) => item === items[index])) {
    result.push(result.shift() as T);
  }
  return result;
}

/** Id that hides the authored id (and therefore the authored order) from the client. */
export function opaqueId(seed: string, id: string): string {
  return `x${hash(`${seed}:${id}`).toString(36)}`;
}

const PLACEHOLDER = /\{\{([a-z0-9-]+)\}\}/g;

/** Blank ids referenced as `{{id}}` in a text, in order of appearance. */
export function placeholderIds(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((match) => match[1] as string);
}

/** Normalizes free-text answers: trims, collapses whitespace, optionally ignores case. */
export function normalizeAnswer(value: string, caseSensitive = false): string {
  const collapsed = value.trim().replace(/\s+/g, ' ');
  return caseSensitive ? collapsed : collapsed.toLowerCase();
}

export function sameSet(left: readonly string[], right: readonly string[]): boolean {
  const a = new Set(left);
  const b = new Set(right);
  return a.size === b.size && [...a].every((value) => b.has(value));
}

/** Adds a zod issue for each duplicated value. */
export function checkUnique(values: readonly string[], label: string, ctx: z.RefinementCtx): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) ctx.addIssue({ code: 'custom', message: `Duplicate ${label} "${value}"` });
    seen.add(value);
  }
}

/** Checks that both locales of a text use exactly the given placeholders, each once. */
export function checkPlaceholders(text: LocalizedText, expected: readonly string[], ctx: z.RefinementCtx): void {
  for (const locale of ['en', 'tr'] as const) {
    const found = placeholderIds(text[locale]);
    if (found.length !== new Set(found).size || !sameSet(found, expected)) {
      ctx.addIssue({
        code: 'custom',
        message: `Text (${locale}) must use each blank exactly once: ${expected.map((id) => `{{${id}}}`).join(', ')}`,
      });
    }
  }
}
