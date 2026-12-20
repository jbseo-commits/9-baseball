// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';

// Pages uses one origin for the live game and every branch preview.
async function visit(path) {
  history.replaceState(null, '', path);
  vi.resetModules();
  return import('../../src/melee/campaign/deck-run.js');
}

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, '', '/');
  localStorage.clear();
  sessionStorage.clear();
});

it('keeps the live save, other previews and both modes independent on the same origin', async () => {
  const live = await visit('/9-baseball/?ego=0');
  live.saveDeckRun(live.createRun('hero', 17, null, 'red-oath'));
  const key = 'melee:deck-run:v1:hero';
  const original = localStorage.getItem(key);
  expect(JSON.parse(original).seed).toBe(17);

  const preview = await visit('/9-baseball/previews/a/melee.html');
  expect(preview.readDeckRun('hero')).toBeNull();
  preview.saveDeckRun(preview.createRun('hero', 19, null, 'iron-point'));
  preview.saveDeckRun(preview.createRun('hero', 20, null, 'red-oath'), preview.openDeckCheckpoint('hero', { ego: true }));
  expect(localStorage.getItem(key)).toBe(original);
  const second = await visit('/9-baseball/previews/ab/melee.html');
  expect(second.readDeckRun('hero')).toBeNull();
  const back = await visit('/9-baseball/previews/a/melee.html?ego=1');
  expect(back.readDeckRun('hero')?.seed).toBe(19);
  expect(back.readDeckRun('hero', { ego: true })?.seed).toBe(20);
  const home = await visit('/9-baseball/melee.html?from=/previews/a/');
  expect(home.readDeckRun('hero')?.seed).toBe(17);
});

it('does not read live tutorial, settings, story or recovery records from a preview', async () => {
  const live = await visit('/9-baseball/melee.html');
  const gate = await import('../../src/melee/campaign/gate-prologue.js');
  const settings = await import('../../src/melee/ui/combat-settings.js');
  const lore = await import('../../src/melee/campaign/world-lore.js');
  gate.saveGatePrologue('completed', undefined, 'hero', 'knock');
  settings.rememberCombatSetting({ muted: true });
  lore.markCutSeen('road');
  const run = live.createRun('hero', 42, null, 'red-oath');
  const pending = JSON.stringify({ run });
  const key = 'melee:deck-recovery:v1:hero';
  sessionStorage.setItem(key, pending);
  const preview = await visit('/previews/test-1/melee.html');
  expect((await import('../../src/melee/campaign/gate-prologue.js')).readGatePrologue()).toBeNull();
  expect((await import('../../src/melee/ui/combat-settings.js')).readCombatSettings().muted).toBe(false);
  expect((await import('../../src/melee/campaign/world-lore.js')).cutSeen('road')).toBe(false);
  expect(preview.readDeckRun('hero', { opening: true })).toBeNull();
  preview.saveDeckRun(run);
  expect(sessionStorage.getItem(key)).toBe(pending);
  expect(gate.gateResponse('hero')).toBe('knock');
});
