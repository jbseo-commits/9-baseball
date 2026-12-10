// Melee rebirth preview: a second, separate build pass for melee.html. The baseball app keeps its own
// vite.config.js build untouched; this pass only adds melee.html and its chunks to the same dist/.
import { defineConfig } from 'vite';
import base from './vite.config.js';

// Production keeps the pose, contact and pattern data read by the encounter.
// The source manifests retain the authoring history and review metadata.
const runtimeArtManifests = {
  name: 'melee-runtime-art-manifests',
  apply: 'build',
  enforce: 'pre',
  transform(code, id) {
    const path = id.replaceAll('\\', '/');
    if (path.endsWith('/docs/melee/enemy-roster/roster.json')) {
      const { families, enemies } = JSON.parse(code);
      // Keep provenance and redraw briefs in the source roster, where the art tools read them.
      return { code: JSON.stringify({ families, enemies: enemies.map(({ source, redraw, ...entry }) => entry) }), map: null };
    }
    if (/\/melee\/(?:doctrines|masteries)\/manifest\.json$/.test(path)) {
      const packs = Object.entries(JSON.parse(code)).map(([id, { cell, pivot, moves }]) => {
        const runtimeMoves = Object.entries(moves).map(([kind, { active, frames }]) => [
          kind, { active, frames: frames.map(({ at, contact, seconds }) => ({ at, contact, seconds })) },
        ]);
        return [id, { cell, pivot, moves: Object.fromEntries(runtimeMoves) }];
      });
      return { code: JSON.stringify(Object.fromEntries(packs)), map: null };
    }
    if (path.endsWith('/melee/actions-v2/masteries/manifest.json')) {
      const { fighters } = JSON.parse(code);
      const runtime = Object.entries(fighters).map(([id, { rows, moves }]) => [id, {
        rows,
        moves: Object.fromEntries(Object.entries(moves).map(([kind, { active, frames, dedicatedContact }]) => [
          kind, { active, dedicatedContact, frames: frames.map(({ at, contact, seconds }) => ({ at, contact, seconds })) },
        ])),
      }]);
      return { code: JSON.stringify({ fighters: Object.fromEntries(runtime) }), map: null };
    }
    if (!/(?:\/enemy-roster\/production\/[^/]+|\/melee\/ash-shield-burst)\/manifest\.json$/.test(path)) return;
    const { animations, loop, combat, patterns } = JSON.parse(code);
    return { code: JSON.stringify({ animations, loop, combat, patterns }), map: null };
  },
};

export default defineConfig({
  base: base.base,
  plugins: [...base.plugins, runtimeArtManifests],
  experimental: base.experimental,
  build: {
    license: { fileName: 'assets/melee/software-licenses.txt' },
    emptyOutDir: false,
    assetsInlineLimit: 0,
    copyPublicDir: false, // the baseball pass already copied public/
    rolldownOptions: {
      input: {
        melee: 'melee.html', storyViewport: 'docs/melee/story-viewport.html',
        playtest: 'docs/melee/playtest/index.html', playtestGate: 'docs/melee/playtest/gate.html',
        playtestObserver: 'docs/melee/playtest/observer.html',
      },
      output: {
        entryFileNames: 'assets/melee/[name]-[hash].js',
        chunkFileNames: 'assets/melee/[name]-[hash].js',
        assetFileNames: 'assets/melee/[name]-[hash][extname]',
      },
    },
  },
});
