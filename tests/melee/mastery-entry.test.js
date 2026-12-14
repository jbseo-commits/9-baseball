import { expect, it } from 'vitest';
import packed from '../../assets/melee/actions-v2/masteries/manifest.json';
import { doctrineCel } from '../../src/melee/art/doctrines.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { masteryPose } from '../../src/melee/stage/technique-motion.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

it.each(Object.entries(packed.fighters))('%s distinguishes the four loads before contact without moving the hit', (id, { moves }) => {
  const art = FIGHTER_ART[id];
  const starts = new Set();
  const loads = new Set();
  for (const [key, move] of Object.entries(moves)) {
    const [kind, mode] = key.split('-');
    const action = { type: 'followup', kind, mastery: { name: key, mode }, playerHp: 70, enemyHp: 40 };
    const motion = art.masteryMotion[key];
    const scene = (reducedMotion) => compileTurn([action], { masteryMotion: art.masteryMotion, reducedMotion }).cues;
    const cues = scene(false);
    const poses = cues.filter(c => c.pose?.startsWith('hero-mastery-') && c.type === 'pose');
    const pivot = cues.find(c => c.pose === 'hero-turn-' + key + '-0');
    const impact = poses[move.active];
    const lead = poses[0].t - pivot.t;
    starts.add(Math.round(lead * 1000));

    // First and second drawings, not labels or clocks, must distinguish the entries.
    const load = [0, 1].map(i => {
      const name = masteryPose(key, i);
      const { x, y } = doctrineCel(id, key, i, true);
      expect(poses[i].pose).toBe(name);
      expect(art.clip(name).frames[0]).toMatchObject({ x, y });
      expect(art.socketsFor(name)).toHaveLength(9);
      expect(art.posesByName[name].phase).toBe('load');
      return [x, y];
    });
    loads.add(JSON.stringify(load));

    // No transfer frame can collide with another pose even on a 25 Hz display.
    const approach = cues.filter(c => c.type === 'pose' && c.actor === 'hero'
      && c.t >= pivot.t && c.t <= poses[0].t);
    expect(approach).toHaveLength(4 + motion.steps + 1);
    for (let i = 1; i < approach.length; i++) {
      expect(Math.round((approach[i].t - approach[i - 1].t) * 1000)).toBeGreaterThanOrEqual(40);
    }
    const [x, y] = move.frames[move.active].at;
    expect(art.clip(impact.pose).frames[0]).toMatchObject({ x, y });
    expect(impact.t - poses[0].t).toBeCloseTo(motion.strike, 5);
    expect(cues.find(c => c.type === 'hp').t).toBe(impact.t);
    expect(scene(true).find(c => c.type === 'hp').t).toBe(impact.t);
  }
  expect(starts.size).toBe(4);
  expect(loads.size).toBe(4);
});
