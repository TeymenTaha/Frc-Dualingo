import { z } from 'zod';

/**
 * Localized user-facing content text; every supported locale is required. Strict, so a field put
 * inside it by mistake (e.g. an image inside a block's body) is reported instead of silently dropped.
 */
export const localizedTextSchema = z
  .object({
    tr: z.string().trim().min(1),
    en: z.string().trim().min(1),
  })
  .strict();
