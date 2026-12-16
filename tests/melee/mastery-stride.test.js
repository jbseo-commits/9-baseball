import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { bladeRibbon } from '../../src/melee/stage/technique-fx.js';
import { masteryStrides, readStride, strideReach } from '../../src/melee/stage/mastery-stride.js';

function resolve(id, key, reducedMotion = false) {
  const art = battleArt(FIGHTER_ART[id]);
  const [kind, mode] = key.split('-');
  const { cues } = compileTurn([
    { type: 'volley', distance: 'close', defense: { cards: [] } },
    { type: 'followup', kind, mastery: { name: key, mode },
      enemyDamage: ['tempo', 'guard'].includes(mode) ? 0 : 10, enemyHp: 13, playerHp: 71 },
    { type: 'turn' },
  ], { doctrineArt: true, liveDefense: art.liveDefense, masteryMotion: art.masteryMotion, reducedMotion });
  const poses = art.posesByName;
  return { cues, poses, steps: masteryStrides(cues, poses) };
}

it.each([
  ['hero', 'scarfBreak-breach'], ['hero', 'scarfBreak-tempo'],
  ['hero', 'ironPoint-rip'], ['hero', 'ironPoint-crush'],
  ['liv', 'hookReap-crush'], ['liv', 'hookReap-rip'],
])('%s %s takes one crossing step and lands before the next action', (id, key) => {
  const { cues, steps } = resolve(id, key);
  expect(steps).toHaveLength(1);
  const [step] = steps;
  const { at, begin, end, release, hit } = step;
  const reach = key === 'scarfBreak-tempo' ? 0 : 20;
  const pose = t => readStride(step, t, 55, reach);
  if (reach) expect(cues.find(c => c.type === 'hp').t).toBe(at);
  else expect(cues.find(c => c.flourish === 'support').t).toBe(at);
  expect(pose(begin).dx).toBeCloseTo(0);
  expect(pose(at - .18).dx).toBeLessThan(-25);
  expect(pose(at)).toMatchObject({ dx: reach, lift: 0 });
  expect(pose(at)).toEqual(pose(release - .001));
  expect(pose(release + .34 * (end - release)).dx).toBeGreaterThan(reach + 8);
  expect(pose(end - .001).dx).toBeCloseTo(0, 1);
  expect(pose(end)).toBeNull();
  expect(strideReach(hit, 1.25, 80, 1)).toBe(0);
  expect(strideReach(hit, 1.25, 80, 600)).toBe(reach ? 160 : 0);
  expect(resolve(id, key, true).steps).toEqual([]);
});

it.each([['hero', 'scarfBreak-breach', .112, 29], ['liv', 'hookReap-crush', .102, 31]])(
  '%s reserves the last step for the contact drawing and cancels an interrupted return', (id, key, stop, reserve) => {
    const { cues, poses, steps: [step] } = resolve(id, key);
    expect(step.release - step.at).toBeCloseTo(stop);
    const before = readStride(step, step.at - .001, 60, 20);
    expect(20 - before.dx).toBeCloseTo(reserve, 1);
    expect(readStride(step, step.at - .001, 0, 0).dx).toBeCloseTo(0);
    const later = cues.findIndex(c => c.t > step.at);
    cues.splice(later, 0, { t: step.at + .001, type: 'dash', who: 'hero' });
    expect(masteryStrides(cues, poses)).toEqual([]);
  });

it('a defensive hold has no attacking stride', () => {
  expect(resolve('liv', 'hookBind-guard').steps).toEqual([]);
});

it('plants the low hook at the leading rim before dragging through it', () => {
  const { steps: [step] } = resolve('liv', 'hookReap-crush');
  const mark = step.hit;
  const tip = 1.25 * (mark.track - 80 + mark.edges[0][0] - mark.sole[0]);
  const reach = strideReach(mark, 1.25, 80, tip + 33);
  const sample = t => readStride(step, t, 60, reach).dx;
  expect(sample(step.at - .001)).toBeLessThanOrEqual(-24);
  expect(sample(step.at)).toBeCloseTo(7);
  expect(sample(step.release + (step.end - step.release) * .45)).toBeCloseTo(45);
});

it.each([['hero', 'scarfBreak-breach'], ['liv', 'hookReap-crush']])(
  '%s draws a rear arc above the floor and a shallow return across the boots', (fighter, kind) => {
    function height(shin) {
      const pixels = [];
      bladeRibbon.draw({ blend: (x, y) => pixels.push(y), glow() {} }, .016, {
        fighter, kind, phase: 'transfer', dx: shin ? -128 : 128, dy: 0,
        x: 124, y: 216, floor: 217, crossing: true, shin,
      });
      expect(Math.max(...pixels)).toBeLessThanOrEqual(1);
      return -Math.min(...pixels);
    }
    expect(height(false)).toBeGreaterThan(32);
    expect(height(true)).toBeGreaterThan(8);
    expect(height(true)).toBeLessThan(18);
  });
