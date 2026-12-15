import { it, expect } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { fracture, releaseLight } from '../../src/melee/stage/growth-fx.js';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';

const card = (zone, trained = false) => ({
  cells: [zone], center: zone, kind: 'assist', shape: 'point', trained, order: 0,
});

it.each([['hero','pitchBlackPierce'], ['liv','thornfieldSweep'], ['karna','hearthShatter'], ['ines','tornVeil']])('%s breaks the rim during recovery only', (fighter, move) => {
  function pixels(t) {
    const fx = createFx(fracture, { fighter, move, x: 160, y: 100, theta: 0, height: 25 });
    const f = createFrame(320, 200);
    fx.update(t);
    if (!fx.done()) fx.draw(f);
    return f.color.reduce((n, pixel) => n + Number(pixel !== 0), 0);
  }
  expect(pixels(.1)).toBe(0);
  expect(pixels(.35)).toBeGreaterThan(50);
  expect(pixels(.46)).toBeGreaterThan(20);
  expect(pixels(.63)).toBe(0);
});
const volley = (cards, links = []) => ({
  type: 'volley', turn: 1, distance: 'far', shots: cards.length,
  defense: { cards, fighter: 'liv', links },
});
const shot = (zone, index = 0, kind = 'guard') => ({
  type: 'shot', zone, index, kind, playerDamage: 0, enemyDamage: 0, playerHp: 80, enemyHp: 60,
});
const tech = { support: 'assist', form: 'point', signature: 'hookReap', variant: 'guard', relay: 'prepare' };
const opts = { doctrineArt: true, tech };
const of = (scene, type) => scene.cues.filter(c => c.type === type);
const hp = scene => of(scene, 'hp').map(c => [c.t, c.player, c.enemy]);

it('grows only the contributing catch, breaks on a miss and never re-rolls HP', () => {
  const events = [volley([card(4), card(7)], [[4, 7]]), shot(4), shot(7, 1), shot(0, 2, 'hit'), shot(4, 3)];
  const early = compileTurn(events, { doctrineArt: true });
  const grown = compileTurn(events, opts);
  expect(of(early, 'cardContact').map(c => c.flow.strength)).toEqual([0, 2, 0]);
  expect(of(grown, 'cardContact').map(c => [c.flow.strength, c.flow.order])).toEqual([[1, 1], [2, 2], [1, 1]]);
  expect(hp(grown)).toEqual(hp(early));
  expect(of(compileTurn(events, { ...opts, reducedMotion: true }), 'cardContact')).toHaveLength(0);
  expect(of(compileTurn(events, { ...opts, defenseFlow: false }), 'cardContact')).toHaveLength(0);
  const single = compileTurn([volley([card(4, true)]), shot(4)], { doctrineArt: true });
  expect(of(single, 'cardContact')[0].flow.strength).toBe(1);
});

it('keeps the nine-zone payoff exclusive to an uninterrupted, distinct set', () => {
  const all = Array.from({ length: 9 }, (_, i) => i);
  const flow = zones => of(compileTurn([volley(all.map(i => card(i))), ...zones.map((z, i) => shot(z, i))], opts), 'cardContact');
  expect(flow(all).filter(c => c.flow.complete).map(c => c.zone)).toEqual([8]);
  expect(flow([...all.slice(0, 8), 0]).some(c => c.flow.complete)).toBe(false);
  expect(of(compileTurn([volley(all.map(i => card(i))), ...all.map((z, i) => shot(z, i)),
    { type: 'interrupt' }], opts), 'cardContact').some(c => c.flow.complete)).toBe(false);
});

it.each(['ironPoint', 'crossRiposte', 'shieldRush', 'shadowStep'])('%s attaches to the resolved technique drawing', kind => {
  const action = { type: 'followup', kind, zone: 7, fromZone: 7, playerHp: 60, enemyHp: 30,
    enemyDamage: ['ironPoint', 'crossRiposte'].includes(kind) ? 4 : 0 };
  const scene = compileTurn([volley([card(7)]), action], { ...opts, tech: { ...tech, signature: kind } });
  const [light] = of(scene, 'techniqueLight');
  const slice = scene.cues.filter(c => c.t === light.t);
  const fx = slice.find(c => c.type === 'fx');
  expect(fx).toBeDefined();
  expect(slice.indexOf(light)).toBeGreaterThan(slice.indexOf(fx));
  if (action.enemyDamage) {
    const pose = slice.find(c => c.actor === 'hero' && c.type === 'pose');
    expect(pose).toBeDefined();
    expect(slice.indexOf(pose)).toBeLessThan(slice.indexOf(light));
  }
});

it('returns each reflected shot with a body response without replacing the next release', () => {
  const pattern = { index: 3, tellSeconds: .4, tell: 'tell', release: 'release', recovery: 'recover',
    releaseSeconds: .65, recoverSeconds: .3, flightMs: 320, replayRelease: true,
    releases: [{ at: 0 }, { at: .17 }, { at: .34 }] };
  const shots = pattern.releases.map((socket, i) => ({
    ...shot(7, i, 'parry'), precise: true, enemyDamage: 5, enemyHp: 55 - i * 5,
    visual: { first: !i, pattern, socket },
  }));
  const liveDefense = { 7: { prepare: 'load', contact: 'hero-ward-7', recover: 'lift', handoff: ['low', 'pivot', 'high'] } };
  const events = [volley([{ ...card(7), precise: true }]), ...shots];
  const scene = compileTurn(events, { ...opts, liveDefense });
  const contacts = of(scene, 'contact');
  expect(contacts.map(c => c.contactPose)).toEqual(Array(3).fill('hero-ward-7'));
  const launch = of(scene, 'ordnance').filter(c => !c.back);
  expect(of(scene, 'releaseTell').map(c => c.t)).toEqual(launch.map(c => +(c.t - .17).toFixed(3)));
  expect(of(scene, 'sfx').filter(c => c.beat).map(c => c.beat.order)).toEqual([1, 2, 3]);
  expect(of(compileTurn(events, { ...opts, reducedMotion: true }), 'releaseTell')).toHaveLength(0);
  const returns = of(scene, 'knock').filter(c => c.actor === 'archer');
  expect(returns.map(c => c.t)).toEqual(contacts.map(c => +(c.t + .22).toFixed(3)));
  expect(returns.map(c => c.dx)).toEqual([3, 3, 9]);
  const before = contacts.map(c => of(scene, 'pose').filter(p => p.actor === 'hero' && p.t < c.t).at(-1).pose);
  expect(before).toEqual(['load', 'pivot', 'load']);
  expect(hp(scene)).toEqual(hp(compileTurn(events, { ...opts, reducedMotion: true, liveDefense })));
});

it('reserves the full release for an actual mastery and keeps lethal hits out of idle', () => {
  const e = { type: 'followup', kind: 'hookReap', playerHp: 45, enemyHp: 0, enemyDamage: 14 };
  const events = [volley([card(7)]), e, { type: 'end', result: 'won' }];
  const full = { ...opts, masteryMotion: FIGHTER_ART.liv.masteryMotion };
  expect(of(compileTurn(events, full), 'techniqueLight')[0].strength).toBe(2);
  expect(of(compileTurn(events, full), 'sfx').some(c => c.mastery)).toBe(false);
  e.mastery = { name: '가시밭 쓸기', mode: 'crush' };
  const normal = compileTurn(events, full);
  expect(of(normal, 'sfx').some(c => c.mastery && c.id === 'heavyCounter')).toBe(true);
  expect(of(normal, 'pose').filter(c => c.actor === 'archer').map(c => c.pose)).toEqual(['archer-hit', 'archer-down']);
  expect(normal.cues.filter(c => c.flourish === 'strike')).toHaveLength(1);
  const contact = of(normal, 'hp')[0].t;
  expect(of(normal, 'sfx').find(c => c.id === 'slash').t).toBeCloseTo(contact - .15);
  const quiet = compileTurn(events, { ...full, reducedMotion: true });
  expect(quiet.cues.some(c => c.flourish || c.type === 'gather')).toBe(false);
  expect(hp(normal)).toEqual(hp(quiet));
  e.enemyHp = 4;
  expect(of(compileTurn(events.slice(0, 2), full), 'pose').some(c => c.pose === 'archer-idle')).toBe(true);
});

it('aligns zoom apex with the zero-distance cut on the scene clock', () => {
  const events = [volley([card(4)]), { ...shot(4, 0, 'parry'), finisher: true, enemyDamage: 20 }];
  const scene = compileTurn(events, opts);
  const zoom = of(scene, 'zoom').find(c => c.scene);
  expect(zoom.t + zoom.dur * .15).toBeCloseTo(of(scene, 'pose').find(c => c.pose === 'hero-finisher-cut').t);
});

it.each([['hero', 'vigilLockdown'], ['karna', 'hearthShatter']])('%s lifts the ground strike from the weapon to the recoil', (fighter, move) => {
  const draw = t => {
    const fx = createFx(releaseLight, { fighter, move, x: 140, y: 170, height: 4, attack: true, theta: .89 });
    const f = createFrame(320, 200);
    fx.update(t);
    if (!fx.done()) fx.draw(f);
    return f.color.slice(0, 110 * 320).reduce((n, pixel) => n + Number(pixel !== 0), 0);
  };
  expect(draw(.13)).toBeGreaterThan(draw(.02) + 100);
  expect(draw(.48)).toBe(0);
});

it.each(['hero', 'liv', 'karna', 'ines', 'sera'])('%s has distinct contact and recovery pixels and no permanent overlay', fighter => {
  const draw = t => {
    const fx = createFx(releaseLight, { fighter, x: 160, y: 100, attack: fighter !== 'sera',
      theta: .23, height: 30, move: 'hookReap', mode: 'guard' });
    const f = createFrame(320, 200);
    fx.update(t);
    if (!fx.done()) fx.draw(f);
    return f.color.reduce((n, pixel) => n + Number(pixel !== 0), 0);
  };
  expect(draw(.033)).toBeGreaterThan(10);
  expect(draw(.15)).not.toBe(draw(.033));
  expect(draw(.5)).toBe(0);
});
