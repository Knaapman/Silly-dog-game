import { playStatsPlugin } from './play-stats-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { serviceWorker } from './sw-plugin';

const localPlay = process.env.npm_lifecycle_event === 'play';
export default defineConfig({
  define: { __LOCAL_PLAY__: JSON.stringify(localPlay) },
  // relative paths, so the built game works from any folder or sub-path
  base: './',
  plugins: [react(), tailwindcss(), serviceWorker(), localPlay && playStatsPlugin()],
  server: {
    // HMR can be disabled (e.g. when an external tool edits files) with DISABLE_HMR=true.
    hmr: process.env.DISABLE_HMR !== 'true'
  },
  build: {
    chunkSizeWarningLimit: 4000
  }
});
