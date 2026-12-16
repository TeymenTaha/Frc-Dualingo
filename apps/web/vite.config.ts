import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Same-origin API in development so session cookies work without CORS.
      // The E2E run points this at its own API server.
      '/api': process.env['API_PROXY_TARGET'] ?? 'http://127.0.0.1:3000',
      '/media': process.env['API_PROXY_TARGET'] ?? 'http://127.0.0.1:3000',
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived library chunks: they change far less often than app code, so browsers keep
        // them cached across releases. Lesson-only libraries (dnd-kit) stay in the lazy lesson chunk.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
            { name: 'data', test: /node_modules[\\/](zod|@tanstack)[\\/]/ },
          ],
        },
      },
    },
  },
  css: {
    modules: { localsConvention: 'camelCaseOnly' },
  },
});
