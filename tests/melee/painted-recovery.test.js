import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { masteryPose } from '../../src/melee/stage/technique-motion.js';

// Measure in the actor's space after placing the support boot. Atlas coordinates
// alone miss a sliding joint when a drawing changes which foot bears weight.
function recovery(id, kind) {
  const art = battleArt(FIGHTER_ART[id]);
  const motion = art.masteryMotion[kind];
  const poses = motion.beats.filter(([, t]) => t >= motion.strike).map(([i]) => masteryPose(kind, i));
  return [...poses, ...motion.settle].map(name => {
    const { sockets, sole, track, edges, slot, grip } = art.posesByName[name];
    const placed = ([x, y]) => [x + track - sole[0], y - sole[1]];
    return { slot, grip, knee: placed(sockets[8]), hip: placed(sockets[7]), tip: placed(edges[0]) };
  });
}

it('loads the front knee progressively after the rising sword cut', () => {
  const frames = recovery('hero', 'scarfBreak-breach').slice(2);
  expect(new Set(frames.map(f => f.slot)).size).toBe(4);
  for (const [i, frame] of frames.slice(1).entries()) {
    const prior = frames[i];
    expect(Math.abs(frame.knee[0] - prior.knee[0])).toBeLessThanOrEqual(3);
    expect(frame.knee[1]).toBeGreaterThanOrEqual(prior.knee[1]);
    expect(frame.hip[1]).toBeGreaterThan(prior.hip[1]);
    expect(frame.hip[1] - prior.hip[1]).toBeLessThanOrEqual(5);
  }
});

it('raises the hook through waist height before extending and retracting it', () => {
  const frames = recovery('liv', 'hookReap-crush');
  expect(new Set(frames.map(f => f.slot)).size).toBe(frames.length);
  const [contact, low, waist, reach] = frames;
  expect(contact.slot).toBe(21);
  expect(reach.grip).toEqual([125, 66]);
  expect(waist.tip[1]).toBeLessThan(low.tip[1]);
  expect(reach.tip[1]).toBeLessThan(waist.tip[1]);
  for (const [a, b] of [[low, waist], [waist, reach]]) {
    expect(Math.hypot(b.tip[0] - a.tip[0], b.tip[1] - a.tip[1])).toBeLessThan(32);
    expect(Math.abs(b.hip[1] - a.hip[1])).toBeLessThanOrEqual(7);
  }
});
