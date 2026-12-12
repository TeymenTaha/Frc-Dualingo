import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'apps/web',
      'packages/shared',
      'apps/api/vitest.unit.config.ts',
      'apps/api/vitest.integration.config.ts',
    ],
  },
});
