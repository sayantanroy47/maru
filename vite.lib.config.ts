import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Library build: four entry points, React left external. The superpowers are
// most of the code, and nothing imports them outright (they are fetched with a
// dynamic import), so they land in a chunk of their own that an application's
// bundler splits off in turn. Minified, because much of it is path data that a
// consumer's dev server would otherwise serve at three times the size.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    lib: {
      entry: { index: 'src/index.ts', core: 'src/core/index.ts', dom: 'src/dom.ts', superpowers: 'src/superpowers.ts' },
      formats: ['es'],
    },
    minify: true,
    rollupOptions: {
      external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'],
    },
  },
});
