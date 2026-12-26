import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { DEPTH_CARDS } from '../../src/melee/engine/depth-cards.js';
import { cutFloor, cutScore, cutOffset } from '../../src/melee/stage/cut-motion.js';
import { releaseLight } from '../../src/melee/stage/growth-fx.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';

function strike(kinds, enemyDamage = 21) {
  const heavy = kinds.some(k => DEPTH_CARDS[k].exhaust || DEPTH_CARDS[k].strike.close >= 16);
  return { type: 'strike', kinds, heavy, enemyDamage, playerHp: 53, enemyHp: 60 - enemyDamage };
}

// Compare body drawings and rendered shapes, not the names of moves.
function pixels(fighter, cut, time = .142) {
  const fx = createFx(releaseLight, {
    fighter, cut, attack: true, x: 160, y: 112, height: 32, theta: -.21, strength: 2,
  });
  const f = createFrame(320, 192);
  fx.update(time);
  if (!fx.done()) fx.draw(f);
  return f.color.reduce((hash, pixel) => (Math.imul(hash, 31) + pixel) | 0, 0);
}

for (const id of ['hero', 'liv']) {
  const art = battleArt(FIGHTER_ART[id]);
  const moves = Object.keys(DEPTH_CARDS).filter(k => {
    const def = DEPTH_CARDS[k];
    return def.strike && (!def.owner || def.owner === id);
  });
  it(id + ' has a different painted contact, footwork and path of light for each strike card', () => {
    const cels = new Set(), steps = new Set(), shapes = new Set();
    for (const move of moves) {
      const { travel, poses } = cutScore(id, strike([move]), false);
      const mark = art.posesByName[travel.impact];
      cels.add(mark.slot);
      const root = { x: 158, y: 236, k: 1.25 };
      const target = { x: 272, y: 156, feetY: 234 };
      const load = poses.filter(p => p.pose.startsWith('hero-cut-load-')).slice(-2).map(p => art.posesByName[p.pose]);
      const at = t => cutOffset(travel, t, root, mark, target, 80);
      steps.add(at(travel.wind).dx);
      expect(Math.abs(at(travel.land).dx - at(travel.land - .016).dx)).toBeLessThan(4);
      for (const m of load) {
        // The forward edge is clear of the shield even on the final
        // millisecond. The landing itself is still at the original spot.
        const x = root.x + at(travel.land - .001).dx + (m.edges[0][0] - 80) * root.k;
        expect(x, move).toBeLessThan(218);
      }
      // 달빛 관통은 반걸음만 딛고, 나머지 거리는 빛이 간다
      if (move === 'heroMoon') expect(at(travel.land).dx).toBeLessThanOrEqual(14);
      else expect(root.x + at(travel.land).dx + (mark.edges[0][0] - 80) * root.k).toBeCloseTo(target.x - 2);
      expect(at(travel.end)).toBeNull();
      const shape = pixels(id, travel);
      shapes.add(shape);
      expect(shape).not.toBe(0);
      expect(pixels(id, { ...travel, trained: true })).not.toBe(shape);
      expect(pixels(id, { ...travel, count: 3 })).not.toBe(shape);
      expect(pixels(id, travel, .5)).toBe(0);
    }
    expect([cels.size, steps.size, shapes.size]).toEqual([moves.length, moves.length, moves.length]);
    expect(pixels(id, { move: 'woundCut', wounds: 2 })).not.toBe(pixels(id, { move: 'woundCut', wounds: 0 }));
  });

  it(id + ' carries the shadow into a higher lane without lifting it off the floor during a jump', () => {
    const { travel } = cutScore(id, strike(['woundCut']), false);
    const mark = art.posesByName[travel.impact];
    const actor = { x: 118, y: 236, k: 1.25, plant: {} };
    const target = { x: 292, feetY: 219 };
    const floor = t => {
      actor.cutTravel = cutOffset(travel, t, actor, mark, target, 80);
      return cutFloor(actor);
    };
    expect(floor(0)).toBe(236);
    expect(floor((travel.wind + travel.land) / 2)).toBeCloseTo(227.5);
    expect(actor.cutTravel.lift).toBeGreaterThan(0);
    expect(floor(travel.land)).toBeCloseTo(219);
    actor.plant = null;
    expect(cutFloor(actor)).toBe(236);
  });

  it(id + ' uses the three positions of the hand without skipping the weight transfer', () => {
    // Include duplicate card types as a renderer stress case. Energy,
    // ownership and draw order still constrain which hands can be played.
    let rows = [[]];
    for (const count of [1, 2, 3]) {
      rows = rows.flatMap(prefix => moves.map(move => [...prefix, move]));
      const distinct = new Set();
      for (const kinds of rows) {
        const score = cutScore(id, strike(kinds), false);
        const marks = score.poses.map(({ pose }) => art.posesByName[pose]);
        const impact = marks.findIndex(m => m.phase === 'strike');
        for (const m of marks.slice(impact - 2, impact)) {
          expect(marks[impact].edges[0][0] - m.edges[0][0]).toBeGreaterThanOrEqual(43);
        }
        distinct.add(marks.map(m => m.slot).join('/'));
        expect(marks.filter(m => m.phase === 'strike')).toHaveLength(1);
        expect(marks.every(m => m.sockets.length === 9)).toBe(true);
        const shift = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        for (let i = 1; i < marks.length; i++) {
          const a = marks[i - 1], b = marks[i];
          expect(a.slot).not.toBe(b.slot);
          expect(shift(a.sockets[1], b.sockets[1])).toBeLessThan(31);
          expect(shift(a.sockets[8], b.sockets[8])).toBeLessThan(14);
          expect(score.poses[i].at - score.poses[i - 1].at).toBeGreaterThan(.049);
        }
      }
      expect(distinct.size).toBe(moves.length ** count);
    }
  });

  it(id + ' registers reduced poses and keeps the clock finite even with incomplete strike records', () => {
    for (const e of [{ enemyDamage: 10 }, { kinds: [], enemyDamage: 10 }, ...moves.map(k => strike([k]))]) {
      for (const reduced of [true, false]) {
        const { poses, hit, end } = cutScore(id, e, reduced);
        expect(poses.every(p => art.known(p.pose) && art.posesByName[p.pose]?.cut)).toBe(true);
        expect(Number.isFinite(hit) && end > hit && Number.isFinite(end)).toBe(true);
      }
    }
  });

  it(id + ' pays for a three-card attack only once and reads training from the actual attack', () => {
    const kinds = ['quickCut', 'woundCut', id === 'hero' ? 'heroRelease' : 'livReap'];
    const run = (trained, reducedMotion = false, damage = 27) => compileTurn([
      { type: 'volley', distance: 'close', defense: {
        cards: [], links: [], modifiers: [{ kind: trained, trained: true }],
      } },
      { ...strike(kinds, damage), wounds: 1 }, { type: 'turn' },
    ], { cutFighter: id, doctrineArt: true, reducedMotion });
    const script = run('woundCut');
    const pass = s => s.cues.find(c => c.type === 'cutPass');
    expect(pass(script)).toMatchObject({ count: 3, trained: true, wounds: 1 });
    expect(pass(run('readyBreath')).trained).toBe(false);
    const t = script.cues.find(c => c.pose === pass(script).impact).t;
    for (const at of [c => c.type === 'hp', c => c.fx === 'cutContact',
      c => c.type === 'sfx' && c.id === 'heavyCounter', c => c.type === 'number']) {
      expect(script.cues.filter(at).map(c => c.t)).toEqual([t]);
    }
    expect(script.freezes).toEqual([{ t, d: .072 }]);
    expect(pass(run('woundCut', true))).toBeUndefined();
    expect(run('woundCut', false, 0).cues.some(c => c.fx === 'cutContact')).toBe(false);
  });
}
