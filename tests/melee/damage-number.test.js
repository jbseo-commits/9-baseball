import { expect, it, vi } from 'vitest';
import { damageNumber, numberMask, numberScale } from '../../src/melee/stage/damage-number.js';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { injury } from '../../src/melee/stage/impact-debris.js';
import { spawnNumber } from '../../src/melee/stage/fx.js';
import { StageLife } from '../../src/melee/stage/stage-life.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';

it('grows with the blow, pops for a moment and stays still under reduced motion', () => {
  const height = (weight, t, still) => numberMask('12', numberScale(weight, t, still)).h;
  expect(height('light', .3)).toBe(14);
  expect(height('strong', .3)).toBe(21);
  expect(height('slam', 0)).toBeGreaterThan(height('slam', .3));
  expect(height('slam', 0, true)).toBe(height('slam', .3));
  expect(numberMask('8', 3).data).not.toEqual(numberMask('3', 3).data);
});

it('colours what I deal white or yellow and what I take red', () => {
  const layer = { spawn: vi.fn() };
  spawnNumber(layer, { x: 0, y: 0 }, 6, 'deal');
  spawnNumber(layer, { x: 0, y: 0 }, 8, 'deal', 1, { weight: 'slam' });
  spawnNumber(layer, { x: 0, y: 0 }, 9, 'hurt');
  spawnNumber(layer, { x: 0, y: 0 }, 0, 'deal');
  expect(layer.spawn.mock.calls.map(([, o]) => o.tone)).toEqual(['deal', 'crit', 'hurt']);
});

it('draws every weight and material, then leaves', () => {
  for (const material of ['blood', 'iron', 'sap', undefined]) for (const weight of ['light', 'strong', 'slam']) {
    const fx = createFx(damageNumber, { x: 110, y: 80, value: 27, weight, tone: 'crit', material, seed: 7 });
    const f = createFrame(220, 160);
    fx.update(.1);
    fx.draw(f);
    expect(f.color.some(Boolean)).toBe(true);
    fx.update(.8);
    expect(fx.done()).toBe(true);
  }
});

it('bleeds by the weight of the blow, not only by the damage printed', () => {
  const at = weight => injury({ type: 'number', actor: 'archer', value: 8, tone: 'deal', weight }, 'gate');
  expect(at('slam').force).toBeGreaterThan(at('strong').force);
  expect(at('strong').force).toBeGreaterThan(at('light').force);
  expect([at('light').deep, at('strong').deep, at('slam').deep]).toEqual([false, true, true]);
  const pool = hit => {
    const life = Object.assign(Object.create(StageLife.prototype), { decals: [], seed: 3, now: 0 });
    life.spill(200, 200, hit, 0);
    return Math.max(...life.decals[0].rows[1].map(r => r[2]));
  };
  expect(pool(at('slam'))).toBeGreaterThan(pool(at('light')) * 1.5);
});

it('sits above the standing head even while the enemy kneels', () => {
  const stage = Object.assign(Object.create(MeleeStage.prototype), {
    enemyArt: { boundsAt: () => [36, 44, 123, 144] }, archer: { y: 224, k: 1, laneX: 300, cur: { row: 'defeat', i: 2 } },
    world: { position: { y: 0 }, scale: { y: 1 } },
  });
  expect(stage.overhead().y).toBeLessThanOrEqual(124);
});
