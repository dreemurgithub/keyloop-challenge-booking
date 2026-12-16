import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    strictPort: true,
    // Same-origin calls in dev: /api/* -> backend on :3000
    proxy: {
      '/api': {
        target: process.env.API_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  // `vite preview` serves the built dist/ (PM2 app booking-fe). It reuses server.proxy above.
  preview: {
    port: 3001,
    strictPort: true,
  },
});
