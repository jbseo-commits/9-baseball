import { expect, it } from 'vitest';
import { castArt, castCell } from '../../src/melee/art/cast.js';
import { wakingArt, wakingReel } from '../../src/melee/stage/prologue/direction.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { withReel } from '../../src/melee/art/reel.js';
import { parryFrame, parryPoses } from '../../src/melee/ui/ParryReel.jsx';

const fresh = ['reel', 'guard'];

it.each(['hero', 'liv'])('draws %s from the battle sheets in every scene outside a battle', id => {
  const art = castArt(id);
  for (const pose of ['hero-ready', 'hero-idle-a', 'hero-brace-hit-low', ...parryPoses(art, [0, 1, 2, 3, 4, 5, 6, 7, 8])]) {
    const cell = castCell(art, pose, 0);
    expect(fresh, pose).toContain(cell.sheet);
    expect(cell).toMatchObject({ cell: 180 });
  }
  for (let zone = 0; zone < 9; zone++) for (let ms = 0; ms < 3200; ms += 40) expect(fresh).toContain(parryFrame(art, zone, ms).actor.sheet);
});

it.each(['hero', 'liv'])('wakes, rises and rests %s with the same drawings in the prologue', id => {
  const art = wakingReel(withReel(battleArt(wakingArt(FIGHTER_ART[id]))));
  for (const pose of ['hero-down', 'hero-rise', 'hero-rest', 'hero-ready', 'hero-guard-mid']) {
    for (const f of art.clip(pose).frames) expect(fresh, pose).toContain(art.frames.find(g => g.key === art.clip(pose).row + ':' + f.i).sheet);
  }
  expect(art.clip('hero-rise').frames.reduce((n, f) => n + f.d, 0)).toBeCloseTo(1.35);
  expect(art.socketsStart('hero-down')).toHaveLength(9);
});

it('leaves fighters without redrawn sheets as they were', () => {
  for (const id of Object.keys(FIGHTER_ART).filter(id => !['hero', 'liv'].includes(id))) {
    const art = castArt(id);
    expect(art.reelUrl).toBeUndefined();
    expect(wakingReel(art)).toBe(art);
    expect(castCell(art, 'hero-ready', 0).x).toBeGreaterThanOrEqual(0);
  }
});
