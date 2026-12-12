import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Same-origin API in development so session cookies work without CORS.
      '/api': 'http://127.0.0.1:3000',
    },
  },
  css: {
    modules: { localsConvention: 'camelCaseOnly' },
  },
});
