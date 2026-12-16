import { fileURLToPath } from 'node:url';

/** The repository's `content/` folder; `CONTENT_DIR` overrides it. */
export const DEFAULT_CONTENT_DIR = fileURLToPath(new URL('../../../../../content/', import.meta.url));
