import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { cutScore, cutOffset } from '../../src/melee/stage/cut-motion.js';
import { compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';

const event = (kinds, enemyDamage = 10) => ({ type: 'strike', kinds, name: '베기', enemyDamage, playerHp: 51, enemyHp: 35 - enemyDamage });
const turn = (cutFighter, e, reducedMotion = false) => compileTurn([e], { cutFighter, reducedMotion });

for (const id of ['hero', 'liv']) {
  const art = battleArt(FIGHTER_ART[id]);
  const moves = ['quickCut', 'cleave', 'woundCut', 'edgeBurst',
    ...(id === 'hero' ? ['heroLunge', 'heroRelease', 'heroOath'] : ['livSweep', 'livReap', 'livHarvest'])];
  it(id + ' plants every drawn attack and solves contact from the actual blade across lanes', () => {
    expect(art.cutFighter).toBe(id);
    for (const move of moves) {
      const { poses, hit, travel } = cutScore(id, event([move]), false);
      for (const { pose } of poses) {
        expect(art.known(pose)).toBe(true);
        expect(art.clip(pose).frames).toHaveLength(1);
        expect(art.socketsStart(pose)).toHaveLength(9);
      }
      const mark = art.posesByName[travel.impact];
      expect(mark.phase).toBe('strike');
      for (const width of [92, 176, 227, 274]) {
        const root = { x: 118, y: 236, k: 1.25 };
        const target = { x: root.x + width, feetY: 219 };
        const sample = time => cutOffset(travel, time, root, mark, target, 80);
        const contact = sample(hit);
        expect(contact.lift).toBeCloseTo(0);
        expect(contact.dy).toBe(-17);
        const tip = root.x + contact.dx + (mark.track - 80 + mark.edges[0][0] - mark.sole[0]) * root.k;
        expect(tip).toBeCloseTo(target.x - 2);
        expect(sample(travel.end - .001).dx).toBeCloseTo(0, 1);
        expect(sample(travel.end)).toBeNull();
        expect(root.x).toBe(118);
      }
    }
  });

  it(id + ' winds up a combination without splitting damage, hit-stop or the contact sound', () => {
    const combined = event(['quickCut', 'cleave'], 26);
    const script = turn(id, combined);
    const { cues, freezes } = script;
    const pass = cues.find(c => c.type === 'cutPass');
    const hit = cues.find(c => c.pose === pass.impact);
    const hp = cues.filter(c => c.type === 'hp');
    expect(hp).toEqual([{ t: hit.t, type: 'hp', player: 51, enemy: 9 }]);
    expect(cues.find(c => c.fx === 'cutContact')?.t).toBe(hit.t);
    expect(cues.filter(c => c.type === 'sfx' && c.id === 'heavyCounter').map(c => c.t)).toEqual([hit.t]);
    expect(freezes).toEqual([{ t: hit.t, d: .072 }]);
    const exit = cues.filter(c => c.pose?.startsWith('hero-cut-recover-'));
    expect(exit.length).toBeGreaterThanOrEqual(7);
    expect(exit[0].t - hit.t).toBeCloseTo(.104);
    expect(cues.find(c => c.type === 'label' && c.cut)?.t).toBe(pass.t);
    const clear = cues.find(c => c.type === 'cutReceiptEnd');
    expect(clear.t).toBeGreaterThan(exit.at(-1).t);
    expect(clear.t).toBe(cues.findLast(c => c.pose === 'hero-ready').t);
    for (const c of exit) expect(art.socketsStart(c.pose)).toHaveLength(9);
    expect(hit.t + .06 - frozenBefore(script, hit.t + .06) - pass.t).toBeCloseTo(pass.land);
    expect(cues.filter(c => c.type === 'dash')).toHaveLength(0);
    expect(cues.filter(c => c.pose?.includes('cut-load')).length).toBeGreaterThan(5);
    expect(cues.findLast(c => c.actor === 'hero' && c.type === 'pose').pose).toBe('hero-ready');
  });

  it(id + ' leaves a whiff quiet and removes the tracking shot in reduced motion', () => {
    const miss = turn(id, event(['woundCut'], 0));
    expect(miss.freezes).toHaveLength(0);
    expect(miss.cues.some(c => c.fx === 'cutContact' || c.type === 'knock' || c.pose === 'archer-hit')).toBe(false);
    const reduced = turn(id, event(['cleave']), true);
    expect(reduced.cues.some(c => c.type === 'cutPass' || c.type === 'afterimage' || c.fx === 'cutContact')).toBe(false);
    expect(reduced.cues.filter(c => c.pose?.startsWith('hero-cut-'))).toHaveLength(3);
    expect(reduced.cues.filter(c => c.type === 'hp')).toHaveLength(1);
  });
}
