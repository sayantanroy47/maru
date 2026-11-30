import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The tests. (The library build is vite.lib.config.ts.)
export default defineConfig({
  plugins: [react()],
  // Some tests play every pastime from start to finish: slow machines need the room.
  test: { testTimeout: 30_000, setupFiles: ['./vitest.setup.ts'] },
});
