import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';
import { reflectedEdge } from '../../src/melee/stage/growth-fx.js';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';

// First expedition fight, seed 11, third turn. The centre is targeted twice.
const volley = {
  type: 'volley', distance: 'mid', defense: { fighter: 'hero', links: [],
    cards: [{ center: 4, cells: [4], precise: true, order: 0 }, { center: 8, cells: [8], order: 1 }] },
};
const shots = [4, 4, 8].map((zone, index) => ({
  type: 'shot', kind: 'parry', index, zone, red: index === 1, precise: index < 2,
  profile: ['rush', 'heavy', 'drop'][index], enemyDamage: [11, 16, 11][index],
  enemyHp: [49, 33, 22][index], playerHp: 100, playerDamage: 0,
}));
const after = [{ type: 'fatigue', damage: 3, playerHp: 97, enemyHp: 22 }, { type: 'turn' }];
const list = (script, type) => script.cues.filter(c => c.type === type);

for (const id of ['hero', 'liv']) {
  it(id + ' reserves the large arc for the final return and clears it before planning', () => {
    const pixels = (intensity, time) => {
      const fx = createFx(reflectedEdge, { x: 140, y: 100, fighter: id, intensity, rising: true, last: intensity === 3 });
      const surface = createFrame(280, 200);
      fx.update(time);
      if (!fx.done()) fx.draw(surface);
      return surface.color.reduce((n, c) => n + Number(c !== 0), 0);
    };
    expect(pixels(1, .018)).toBeGreaterThan(50);
    expect(pixels(3, .16)).toBeGreaterThan(pixels(2, .16));
    expect(pixels(2, .22)).toBe(0);
    expect(pixels(3, .44)).toBe(0);
  });
  const { liveDefense, cutFighter, exchangeMoves } = battleArt(FIGHTER_ART[id]);
  const opts = { liveDefense, cutFighter, exchangeMoves, doctrineArt: true };
  const open = { ...volley, defense: { ...volley.defense, fighter: id } };
  it(id + ' carries a reflected volley into a cut after the last real return and stop', () => {
    const cut = { type: 'strike', kinds: ['quickCut'], name: '짧은 베기', enemyDamage: 8, playerHp: 100, enemyHp: 14 };
    const script = compileTurn([open, ...shots, cut, { type: 'turn' }], opts);
    expect(list(script, 'hp').map(c => c.enemy)).toEqual([49, 33, 22, 14]);
    const last = list(script, 'exchangeCut').at(-1);
    const pass = list(script, 'cutPass')[0];
    const between = list(script, 'pose').filter(c => c.actor === 'hero' && c.t >= last.t && c.t < pass.t);
    expect(between.length).toBeGreaterThan(0);
    expect(between.every(c => c.pose.startsWith('hero-cut-load-'))).toBe(true);
    expect(between[0].t).toBeGreaterThan(last.t + script.freezes[0].d);
    expect(list(script, 'hp').at(-1).t).toBeCloseTo(pass.t + pass.land, 3);
  });
  it.each(['far', 'mid'])(id + ' releases the entire %s burst before the first return strikes the archer', distance => {
    const script = compileTurn([{ ...open, distance }, ...shots, ...after], opts);
    const launches = list(script, 'arrow').filter(c => !c.back);
    expect(launches).toHaveLength(3);
    expect(list(script, 'hp')[0].t - launches[2].t).toBeGreaterThan(.016);
    expect(launches[2].t - launches[0].t).toBeLessThan(.38);
  });

  it(id + ' returns all three arrows in flight order, on the original damage events', () => {
    const script = compileTurn([open, ...shots, ...after], opts);
    const contacts = list(script, 'contact');
    const arrows = list(script, 'arrow');
    const damage = list(script, 'hp');
    expect(contacts.map(c => c.zone)).toEqual([4, 4, 8]);
    expect(arrows).toHaveLength(6);
    const release = list(script, 'lunge').filter(c => c.actor === 'hero');
    expect(release).toHaveLength(1);
    expect(release[0].t).toBe(arrows.at(-1).t);
    expect(release[0].t).toBeGreaterThan(contacts.at(-1).t);
    expect(damage.map(c => [c.player, c.enemy])).toEqual([[100, 49], [100, 33], [100, 22], [97, 22]]);
    expect(damage[2].t - damage[0].t).toBeLessThan(.6);
    expect(damage[2].t - damage[0].t).toBeGreaterThan(.4);
    expect(list(script, 'cardContact')).toHaveLength(3);
    expect(list(script, 'exchangeCut').map(c => c.t)).toEqual(damage.slice(0, 3).map(c => c.t));
    expect(list(script, 'number').filter(c => c.actor === 'archer').map(c => c.offsetX)).toEqual([-19, 0, 19]);
    expect(list(script, 'label').some(c => c.at === 'hero' && c.t <= damage[2].t)).toBe(false);
    const actor = t => t - frozenBefore(script, t);
    for (const [i, contact] of contacts.entries()) {
      const [flight, back] = arrows.filter(a => a.shot === i);
      expect(contact.contactPose).toBe(liveDefense[contact.zone].contact);
      expect(actor(contact.t) - actor(flight.t)).toBeCloseTo(flight.dur, 3);
      expect(actor(damage[i].t) - actor(back.t)).toBeCloseTo(back.dur, 3);
      expect(back.t).toBeGreaterThanOrEqual(contact.t);
      expect(list(script, 'sfx').filter(s => s.t === damage[i].t && s.id.startsWith('counter'))).toHaveLength(1);
    }
    expect(list(script, 'pose').filter(c => c.pose === 'archer-idle' && c.t < damage[2].t)).toHaveLength(0);
    expect(script.freezes).toHaveLength(1);
    expect(script.freezes[0].t).toBe(damage[2].t);
  });
  it(id + ' keeps a lethal pair at range to two damage numbers and no idle reset', () => {
    const pair = [shots[0], { ...shots[1], enemyHp: 0 }];
    const script = compileTurn([{ ...open, distance: 'far' }, ...pair], opts);
    expect(list(script, 'hp').map(c => c.enemy)).toEqual([49, 0]);
    expect(list(script, 'number').map(c => c.value)).toEqual([11, 16]);
    expect(list(script, 'arrow')).toHaveLength(4);
    expect(list(script, 'pose').some(c => c.pose === 'archer-idle')).toBe(false);
    expect(script.freezes).toHaveLength(1);
  });
  it(id + ' reserves the fast exchange for uninterrupted ranged parries', () => {
    const slow = (head, seq, settings) => {
      const events = [head, ...seq, ...after];
      expect(compileTurn(events, { ...opts, ...settings })).toEqual(
        compileTurn(events, { ...opts, ...settings, cutFighter: null }));
    };
    slow(open, shots, { reducedMotion: true });
    slow(open, shots, { defenseFlow: false });
    slow({ ...open, distance: 'close' }, shots);
    slow({ ...open, retreat: true }, shots);
    slow(open, [shots[0], { type: 'gimmickSurge' }, ...shots.slice(1)]);
    slow(open, [shots[0]]);
    for (const change of [{ kind: 'hit' }, { kind: 'guard' }, { finisher: true }, { heavy: true }]) {
      slow(open, [shots[0], { ...shots[1], ...change }, shots[2]]);
    }
  });
}
