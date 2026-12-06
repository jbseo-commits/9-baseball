// Melee rebirth preview: a second, separate build pass for melee.html. The baseball app keeps its own
// vite.config.js build untouched; this pass only adds melee.html and its chunks to the same dist/.
import { defineConfig } from 'vite';
import base from './vite.config.js';

export default defineConfig({
  base: base.base,
  plugins: base.plugins,
  experimental: base.experimental,
  build: {
    emptyOutDir: false,
    copyPublicDir: false, // the baseball pass already copied public/
    rolldownOptions: {
      input: { melee: 'melee.html' },
      output: {
        entryFileNames: 'assets/melee/[name]-[hash].js',
        chunkFileNames: 'assets/melee/[name]-[hash].js',
        assetFileNames: 'assets/melee/[name]-[hash][extname]',
      },
    },
  },
});
