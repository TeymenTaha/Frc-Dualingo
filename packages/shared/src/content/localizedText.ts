import { z } from 'zod';

/** Localized user-facing content text; every supported locale is required. */
export const localizedTextSchema = z.object({
  tr: z.string().trim().min(1),
  en: z.string().trim().min(1),
});
