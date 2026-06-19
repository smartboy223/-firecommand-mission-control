import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // logger.ts writes logs/*.json every telemetry tick; without this, Vite treats it as a
    // source change and triggers full-page reloads in dev.
    watch: {
      ignored: ['**/logs/**'],
    },
  },
});
