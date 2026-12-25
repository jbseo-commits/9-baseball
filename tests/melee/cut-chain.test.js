import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { withReel } from '../../src/melee/art/reel.js';
import { PIVOT } from '../../src/melee/art/assets.js';
import { DEPTH_CARDS } from '../../src/melee/engine/depth-cards.js';
import { chainOffset, chainScore, slamFrame } from '../../src/melee/stage/cut-chain.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { turnClock } from '../../src/melee/stage/turn-clock.js';

const event = (kinds, enemyHp = 30) => ({ type: 'strike', kinds, name: kinds.map(k => DEPTH_CARDS[k].name).join(' · '),
  heavy: false, wounds: 0, enemyDamage: 21, playerHp: 53, enemyHp });
const own = { hero: ['quickCut', 'woundCut', 'edgeBurst', 'cleave', 'heroLunge', 'heroRelease', 'heroOath'],
  liv: ['quickCut', 'woundCut', 'edgeBurst', 'cleave', 'livSweep', 'livReap', 'livHarvest'] };

for (const id of ['hero', 'liv']) {
  const art = withReel(battleArt(FIGHTER_ART[id]));
  const run = (e, opts) => compileTurn([e], { cutFighter: id, cutChain: art.cutChain, doctrineArt: true, ...opts });

  it(id + ' draws one cut per card and pays the damage once, on the last one', () => {
    for (const a of own[id]) for (const b of own[id]) for (const kinds of [[a, b], [a, b, 'quickCut'], [a, a, a]]) {
      const { cues } = run(event(kinds));
      const cuts = cues.filter(c => c.type === 'pose' && c.beat === 'cut');
      expect(cuts).toHaveLength(kinds.length);
      cuts.forEach((c, i) => {
        expect(art.known(`hero-reel-${c.reel}-cut`) && art.known(`hero-reel-${c.reel}-wind`)).toBe(true);
        expect(art.posesByName[`hero-reel-${c.reel}-cut`].phase).toBe('strike');
        if (i) expect(c.reel).not.toBe(cuts[i - 1].reel);
      });
      const last = cuts.at(-1).t;
      for (const paid of [c => c.type === 'hp', c => c.type === 'number']) {
        expect(cues.filter(paid).map(c => c.t)).toEqual([last]);
      }
      expect(cues.filter(c => (c.fx === 'chainHit' || c.fx === 'pierceRings'))).toHaveLength(kinds.length);
      // 세 장이면 도약 내려찍기, 두 장이면 마지막 카드의 동작으로 끝난다
      const three = kinds.length === 3;
      expect(cuts.map(c => c.reel === 'chainSlam')).toEqual(kinds.map((_, i) => three && i === 2));
      if (!three && a !== b) expect(cuts.map(c => c.reel)).toEqual(kinds);
      expect(cues.filter(c => c.fx === 'chainCrack').map(c => c.t)).toEqual(three ? [last] : []);
      expect(cues.filter(c => c.type === 'impactFrame').map(c => c.t)).toEqual(three ? [last] : []);
      expect(cues.filter(c => c.type === 'label').map(c => c.text)).toEqual(kinds.map(k => DEPTH_CARDS[k].name));
    }
  });

  it(id + ' keeps the tempo of the supplied fast clip and plays every drawing', () => {
    const { cues, duration, freezes = [], slows = [] } = run(event(['quickCut', 'edgeBurst', 'cleave']));
    const { time } = turnClock({ cues, duration, freezes, slows });
    const [a, b, c] = cues.filter(x => x.type === 'pose' && x.beat === 'cut').map(x => time(x.t));
    expect(b - a).toBeGreaterThan(.17);
    expect(b - a).toBeLessThan(.25);
    expect(c - b).toBeGreaterThan(.26);
    expect(c - b).toBeLessThan(.36);
    // 준비 그림은 잘라내지 않고 그 시간 안에 다 돌린다
    for (const w of cues.filter(x => x.type === 'pose' && x.beat === 'wind')) expect(w.fit).toBeGreaterThan(.1);
  });

  it(id + ' keeps the feet beside the enemy between cuts and returns to the lane', () => {
    const score = chainScore(id, event(['quickCut', 'edgeBurst', 'cleave']));
    const root = { x: 150, y: 220, k: 1 }, target = { x: 330, y: 150, feetY: 218 };
    const at = t => chainOffset(score, t, root, art.posesByName, target, PIVOT[0]);
    for (const { at: hit, impact } of score.steps) {
      const mark = art.posesByName[impact];
      const tip = root.x + at(hit).dx + mark.track - PIVOT[0] + mark.edges[0][0] - mark.sole[0];
      expect(Math.abs(target.x - 2 - tip)).toBeLessThan(1);
    }
    let prev = at(0).dx;
    for (let t = 0; t < score.end; t += 1 / 60) {
      const { dx } = at(t);
      expect(Math.abs(dx - prev)).toBeLessThan(22);
      if (t > score.steps[0].at && t < score.leave) expect(dx).toBeGreaterThan(20);
      prev = dx;
    }
    expect(Math.abs(prev)).toBeLessThan(4);
    expect(at(score.end)).toBeNull();
    for (const beat of ['wind', 'cut', 'after']) expect(art.posesByName[`hero-reel-chainSlam-${beat}`].cut).toBe(true);
  });

  it(id + ' leaves single cuts, blocked cuts and reduced motion on the old drawing', () => {
    const drawn = (e, opts) => run(e, opts).cues.some(c => c.fx?.startsWith('chain') || c.chain);
    expect(drawn(event(['quickCut']))).toBe(false);
    expect(drawn({ ...event(['quickCut', 'cleave']), enemyDamage: 0 })).toBe(false);
    expect(drawn(event(['quickCut', 'cleave']), { reducedMotion: true })).toBe(false);
    expect(drawn(event(['quickCut', 'cleave']), { cutChain: undefined })).toBe(false);
    const still = run(event(['quickCut', 'edgeBurst', 'cleave']), { reducedMotion: true }).cues;
    expect(still.find(c => c.type === 'label').text).toBe('짧은 베기 외 2장');
  });
}

it('clears the spent volley for the leap and returns the lens after the impact hold', () => {
  const { cues } = compileTurn([event(['quickCut', 'edgeBurst', 'cleave'])], { cutChain:'liv', cutFighter:'liv', doctrineArt:true });
  const wind = cues.find(c => c.type === 'cutReceiptEnd' && c.windup);
  const hit = cues.find(c => c.fx === 'chainHit' && c.slam);
  expect(wind.t).toBeLessThan(hit.t);
  expect(cues.find(c => c.type === 'cutReceiptEnd' && !c.windup).t).toBeGreaterThan(hit.t);
  expect([-.4,-.14,0,.08,.34].map(slamFrame)).toEqual([0,1,1,1,0]);
});

it('answers a parry with the card\'s own cut and leaps only for the kill', () => {
  const caught = { type: 'shot', index: 0, zone: 4, kind: 'parry', precise: true, enemyDamage: 6, damage: 0, playerHp: 53, enemyHp: 40 };
  for (const id of ['hero', 'liv']) for (const kind of own[id]) {
    expect(chainScore(id, event([kind]))).toBeNull();
    const score = chainScore(id, event([kind]), { parried: true });
    expect(score.steps).toHaveLength(1);
    expect(score.steps[0]).toMatchObject({ slam: false, last: true, move: kind });
    expect(chainScore(id, event([kind], 0)).steps[0]).toMatchObject({ slam: true, ready: { move: kind } });
    const { cues } = compileTurn([caught, event([kind], 0)], { cutFighter: id, cutChain: id, doctrineArt: true });
    const slam = cues.find(c => c.type === 'pose' && c.beat === 'cut' && c.reel === 'chainSlam');
    expect(cues.filter(c => c.fx === 'chainCrack').map(c => c.t)).toEqual([slam.t]);
    expect(cues.filter(c => c.type === 'number' && c.value === 21).map(c => c.t)).toEqual([slam.t]);
    const guarded = compileTurn([{ ...caught, kind: 'guard', precise: false }, event([kind])], { cutFighter: id, cutChain: id, doctrineArt: true });
    expect(guarded.cues.some(c => c.fx === 'chainCrack')).toBe(false);
  }
});

it('hands a killing slam over to the fall without a second hit', () => {
  const { cues } = compileTurn([event(['quickCut', 'edgeBurst', 'cleave'], 0), { type: 'end', result: 'won' }],
    { cutFighter: 'hero', cutChain: 'hero', doctrineArt: true });
  const hit = cues.find(c => c.type === 'hp').t, down = cues.find(c => c.pose === 'archer-down').t;
  expect(down - hit).toBeGreaterThan(.3);
  expect(down - hit).toBeLessThan(.8);
  expect(cues.some(c => c.pose === 'archer-idle' && c.t > hit)).toBe(false);
});

it('has no chain for the fighters without the drawn cuts', () => {
  for (const id of ['ines', 'karna', 'sera']) expect(chainScore(id, event(['quickCut', 'cleave']))).toBeNull();
});

it('sets the tempo and the enemy\'s answer by the card, not by one formula', () => {
  for (const [id, light, heavy] of [['hero', 'quickCut', 'cleave'], ['liv', 'quickCut', 'livHarvest']]) {
    const gap = kinds => { const { steps } = chainScore(id, event(kinds)); return steps[1].at - steps[0].at; };
    expect(gap(['edgeBurst', heavy])).toBeGreaterThan(gap(['edgeBurst', light]) * 1.5);
    const reacts = new Set(own[id].map(kind => chainScore(id, event([kind]), { parried: true }).steps[0].react));
    expect(reacts.size).toBeGreaterThanOrEqual(4);
  }
});
