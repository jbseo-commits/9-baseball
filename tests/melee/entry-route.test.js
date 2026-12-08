import { expect, it } from 'vitest';
import { afterPrologue } from '../../src/melee/campaign/entry-route.js';

it('leads a completed first prologue into the deck expedition', () => {
  expect(afterPrologue('completed', 'tutorial')).toBe('expedition');
});

it('returns to the map after a skip, the preview or a replay', () => {
  expect(afterPrologue('skipped', 'tutorial')).toBe('map');
  expect(afterPrologue('completed', 'tutorial-preview')).toBe('map');
  expect(afterPrologue('completed', 'map')).toBe('map');
  expect(afterPrologue(undefined, 'tutorial')).toBe('map');
});
