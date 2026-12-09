import { expect, it } from 'vitest';
import { afterPrologue } from '../../src/melee/campaign/entry-route.js';

it('leads a first prologue into the deck expedition whether it was finished or skipped', () => {
  expect(afterPrologue('completed', 'tutorial')).toBe('expedition');
  expect(afterPrologue('skipped', 'tutorial')).toBe('expedition');
});

it('returns the preview, a replay and an unknown close to the practice map', () => {
  expect(afterPrologue('completed', 'tutorial-preview')).toBe('map');
  expect(afterPrologue('skipped', 'tutorial-preview')).toBe('map');
  expect(afterPrologue('completed', 'map')).toBe('map');
  expect(afterPrologue(undefined, 'tutorial')).toBe('map');
});
