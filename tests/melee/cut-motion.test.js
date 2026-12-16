import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { cardDefOf, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
import { cutScore, cutOffset } from '../../src/melee/stage/cut-motion.js';
import { compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';

const event = (kinds, enemyDamage = 10) => ({ type: 'strike', kinds, name: '베기', enemyDamage, playerHp: 51, enemyHp: 35 - enemyDamage });
const turn = (cutFighter, e, reducedMotion = false) => compileTurn([e], { cutFighter, reducedMotion });

it('keeps the low hook arc and one hit when a heavy card joins a quick cut', () => {
  const blow = { ...event(['quickCut', 'livSweep'], 20), heavy: true };
  const { cues } = turn('liv', blow);
  const hp = cues.filter(c => c.type === 'hp');
  expect(hp).toHaveLength(1);
  expect(cues.find(c => c.type === 'cutPass')).toMatchObject({ impact: 'hero-cut-strike-21', linked: true, power: 3 });
  expect(cues.filter(c => c.type === 'impactFrame').map(c => c.t)).toEqual([hp[0].t]);
  expect(cues.some(c => c.id === 'charge' && c.t < hp[0].t)).toBe(true);
  expect(cues.filter(c => c.fx === 'cutContact').map(c => c.t)).toEqual([hp[0].t]);
  expect(cues.some(c => c.pose === 'hero-finisher-cut')).toBe(false);
  const reduced = turn('liv', blow, true).cues;
  expect(reduced.some(c => c.type === 'impactFrame' || c.id === 'charge')).toBe(false);
  expect(reduced.filter(c => c.type === 'hp').map(c => c.enemy)).toEqual([15]);
});

// Second stop of expeditions 56 and 516, immediately after the first reward.
// Resolve both turns, including the two incoming hits, through the engine.
const opening = {
  hero: { seed: 3119332309, distance: 'close', openingCards: ['precise', 'assist'],
    deck: ['wide', 'cut', 'assist', 'stance', 'ironMark', 'heavy', 'quickCut', 'precise', 'precise', 'precise', 'ironSet', 'heroLunge'],
    first: [[1, 5], [2, 4]], hp: [52, 5], impact: 3.314 },
  liv: { seed: 2701670012, distance: 'mid', openingCards: ['cut', 'precise'],
    deck: ['wide', 'cut', 'cut', 'quickCut', 'assist', 'latchCenter', 'stance', 'precise', 'precise', 'precise', 'bindShaft', 'livSweep'],
    first: [[1, 5], [0, 2]], hp: [64, 6], impact: 3.28 },
};

for (const id of ['hero', 'liv']) {
  const art = battleArt(FIGHTER_ART[id]);
  it(id + ' lets the retreat finish before planting for a cut over a ground attack', async () => {
    const { encounter } = await loadEncounter('SCRIPT-N01', 'grave');
    const pattern = encounter.patterns.find(p => p.ground);
    const shot = { type: 'shot', zone: 6, index: 0, kind: 'evade', ground: true,
      playerHp: 51, enemyHp: 35, enemyDamage: 0, playerDamage: 0,
      visual: { first: true, pattern, socket: pattern.releases[0] } };
    const open = { type: 'volley', distance: 'mid', defense: { fighter: id, cards: [], links: [] } };
    const script = compileTurn([open, shot, event(['quickCut'])],
      { cutFighter: id, doctrineArt: true, liveDefense: art.liveDefense });
    const step = script.cues.find(c => c.type === 'knock' && c.actor === 'hero');
    const pass = script.cues.find(c => c.type === 'cutPass');
    const poses = script.cues.filter(c => c.actor === 'hero' && c.type === 'pose' && c.t >= step.t && c.t < pass.t);
    expect(poses.some(c => c.pose === 'hero-ready')).toBe(false);
    expect(poses.find(c => c.pose.startsWith('hero-cut-load-')).t).toBeGreaterThanOrEqual(step.t + step.dur - .001);
  });

  it(id + ' transfers recoil into a planted pivot without replaying idle or delaying damage', async () => {
    const { seed, distance, deck, first, openingCards, hp, impact } = opening[id];
    const { encounter } = await loadEncounter('BELL-N01', 'gate');
    const state = createBattle(seed, { fighter: id, encounter, playerHp: 82, expeditionDeck: deck,
      startDistance: distance, run: { rage: 2, openingCards } });
    const second = commitTurn(state, { ...emptyPlan(),
      covers: first.map(([index, zone]) => ({ source: state.hand[index], zone })) }).state;
    const mods = second.hand.filter(uid => cardDefOf(second, uid).strike);
    expect(mods).toHaveLength(2);
    const result = commitTurn(second, { ...emptyPlan(), mods });
    expect([result.state.player.hp, result.state.enemy.hp]).toEqual(hp);
    const opts = { cutFighter: id, liveDefense: art.liveDefense, doctrineArt: true };
    const script = compileTurn(result.events, opts);
    const contact = script.cues.findLast(c => c.type === 'contact');
    const pass = script.cues.find(c => c.type === 'cutPass');
    const group = script.cues.filter(c => c.t >= contact.t && c.t <= pass.t && c.actor === 'hero' && c.type === 'pose');
    expect(group[0].pose).toMatch(/^hero-hit-/);
    expect(group.at(-1).pose).toBe('hero-cut-load-38');
    expect(group.length).toBeGreaterThanOrEqual(4);
    // The old left-facing reversal moved the head 45/51 source pixels
    // in a single drawing. Include the approach, strike and release.
    const marks = script.cues.filter(c => c.t > contact.t && c.pose?.startsWith('hero-cut-'))
      .map(c => art.posesByName[c.pose]);
    const travel = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (const [i, frame] of marks.entries()) {
      if (!i) continue;
      const prev = marks[i - 1];
      expect(travel(prev.sockets[1], frame.sockets[1])).toBeLessThan(30);
      expect(travel(prev.sockets[8], frame.sockets[8])).toBeLessThan(10);
      expect(Math.abs(prev.sole[1] - frame.sole[1])).toBeLessThanOrEqual(3);
    }
    const clock = new ClipClock(art);
    for (const [i, c] of group.entries()) {
      clock.set(c.pose, c.t);
      const next = group[i + 1]?.t ?? pass.t + .1;
      expect(next - c.t).toBeGreaterThanOrEqual(.054);
      const span = next - c.t - frozenBefore(script, next) + frozenBefore(script, c.t);
      clock.tick(c.t + Math.min(c.hold ?? Infinity, span - .001));
      expect(clock.cur.row).not.toBe('idle');
      expect(art.socketsStart(c.pose)).toHaveLength(9);
    }
    const payments = script.cues.filter(c => c.type === 'hp' && c.t >= pass.t);
    expect(payments).toEqual([{ t: impact, type: 'hp', player: hp[0], enemy: hp[1] }]);
    expect(script.cues.find(c => c.fx === 'cutContact').t).toBe(impact);
    for (const option of [{ reducedMotion: true }, { defenseFlow: false }]) {
      const other = compileTurn(result.events, { ...opts, ...option });
      const last = other.cues.findLast(c => c.type === 'contact');
      const strike = other.cues.find(c => c.pose?.startsWith('hero-cut-load-'));
      expect(other.cues.some(c => c.t > last.t && c.t < strike.t && c.pose === 'hero-ready')).toBe(true);
    }
  });
  const moves = ['quickCut', 'cleave', 'woundCut', 'edgeBurst',
    ...(id === 'hero' ? ['heroLunge', 'heroRelease', 'heroOath'] : ['livSweep', 'livReap', 'livHarvest'])];
  it(id + ' changes footwork and release with card order, never the contact or time cost', () => {
    const skill = id === 'hero' ? 'heroLunge' : 'livSweep';
    const play = kinds => cutScore(id, { ...event(kinds, 20), heavy: id === 'liv' }, false);
    const forward = play(['quickCut', skill]);
    const reverse = play([skill, 'quickCut']);
    const drawings = (cut, phase) => cut.poses.map(p => art.posesByName[p.pose])
      .filter(mark => mark.phase === phase).map(mark => mark.slot);
    expect(drawings(forward, 'load')).not.toEqual(drawings(reverse, 'load'));
    expect(drawings(forward, 'recover')).not.toEqual(drawings(reverse, 'recover'));
    expect(reverse.travel).toEqual(forward.travel);
    for (const cut of [forward, reverse]) {
      expect(cut).toMatchObject({ hit: .464, hold: .072, end: id === 'hero' ? .994 : 1.043 });
      expect(cut.end - cut.poses.at(-1).at).toBeGreaterThan(.09);
      const mark = art.posesByName[cut.travel.impact];
      const at = t => cutOffset(cut.travel, t, { x: 118, y: 236, k: 1.25 }, mark, { x: 292, feetY: 219 }, 80);
      expect(Math.abs(at(cut.hit).dx - at(cut.hit - .016).dx)).toBeLessThan(4);
      expect(at(cut.hit - .016).lift).toBeLessThan(1);
    }
  });

  it(id + ' uses distinct registered cels throughout every single or paired cut', () => {
    for (const first of moves) for (const last of [null, ...moves]) {
      const cut = cutScore(id, event(last ? [first, last] : [first]), false);
      const marks = cut.poses.map(c => art.posesByName[c.pose]);
      expect(marks.filter(m => m.phase === 'strike')).toHaveLength(1);
      for (let i = 1; i < marks.length; i++) {
        expect(marks[i].slot).not.toBe(marks[i - 1].slot);
        expect(cut.poses[i].at - cut.poses[i - 1].at).toBeGreaterThan(.049);
      }
    }
  });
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
