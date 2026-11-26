import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Playground dev server and build.
export default defineConfig({
  plugins: [react()],
  server: { port: 5183 },
  build: { outDir: 'playground-dist' },
  // Some tests play every pastime from start to finish: slow machines need the room.
  test: { testTimeout: 30_000, setupFiles: ['./vitest.setup.ts'] },
});
