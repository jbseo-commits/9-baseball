// Melee rebirth preview: a second, separate build pass for melee.html. The baseball app keeps its own
// vite.config.js build untouched; this pass only adds melee.html and its chunks to the same dist/.
import { defineConfig } from 'vite';
import base from './vite.config.js';

// Production keeps the pose, contact and pattern data read by the encounter.
// The source manifests retain the authoring history and review metadata.
const runtimeEncounterManifests = {
  name: 'melee-runtime-encounter-manifests',
  apply: 'build',
  enforce: 'pre',
  transform(code, id) {
    const path = id.replaceAll('\\', '/');
    if (!/(?:\/enemy-roster\/production\/[^/]+|\/melee\/ash-shield-burst)\/manifest\.json$/.test(path)) return;
    const { animations, loop, combat, patterns } = JSON.parse(code);
    return { code: JSON.stringify({ animations, loop, combat, patterns }), map: null };
  },
};

export default defineConfig({
  base: base.base,
  plugins: [...base.plugins, runtimeEncounterManifests],
  experimental: base.experimental,
  build: {
    emptyOutDir: false,
    assetsInlineLimit: 0,
    copyPublicDir: false, // the baseball pass already copied public/
    rolldownOptions: {
      input: { melee: 'melee.html', storyViewport: 'docs/melee/story-viewport.html' },
      output: {
        entryFileNames: 'assets/melee/[name]-[hash].js',
        chunkFileNames: 'assets/melee/[name]-[hash].js',
        assetFileNames: 'assets/melee/[name]-[hash][extname]',
      },
    },
  },
});
