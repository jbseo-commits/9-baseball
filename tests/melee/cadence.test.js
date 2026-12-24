import { expect, it } from 'vitest';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn, settleMastery } from '../../src/melee/stage/timeline.js';
import { Actor, crownCover, MeleeStage } from '../../src/melee/stage/stage.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
import { chainWake, pressureWave } from '../../src/melee/stage/growth-fx.js';
import { bladeRibbon } from '../../src/melee/stage/technique-fx.js';

function painted(effect, at, options) {
  const points = [];
  const dot = (x, y) => points.push([x, y]);
  effect.draw({ blend: dot, line: dot, glow() {}, glowLine() {} }, at, options);
  return points;
}

it('gives the hurt clip time to settle, even after rebasing, and releases the idle clock', () => {
  const hurt = { row: 'hurt', total: .2, next: 'idle' };
  const idle = { row: 'idle', total: .5, loop: true };
  const target = Object.create(Actor.prototype);
  target.show = () => {};
  target.clock = new ClipClock({
    clip: name => name === 'hurt' ? hurt : idle,
    frameAt: (c, t) => ({ i: Math.floor(t * 10) }),
  });
  target.setPose('hurt', 2, { recoilSpan: .296 });
  target.clock.rebase(-2);
  target.animate(.237);
  expect(target.clock.cur).toEqual({ row: 'hurt', i: 1 });
  target.animate(.306);
  expect(target.clock.cur).toEqual({ row: 'idle', i: 0 });
  target.animate(.397);
  expect(target.clock.cur.i).toBe(1);
  expect(hurt.total).toBe(.2);
  target.setPose('hurt', .5);
  target.animate(.701);
  expect(target.clock.pose).toBe('idle');
});

it.each([1, -1])('keeps the low hook and its sparks over the stone (%i)', direction => {
  const options = { fighter: 'liv', scale: 1.25, mode: 'crush', ground: 27.5,
    chain: { style: 'finish', depth: 3, linked: true, direction, transfer: 1 } };
  const points = Array.from({ length: 33 }, (_, i) => painted(chainWake, i / 60, options)).flat();
  expect(points.length).toBeGreaterThan(500);
  expect(Math.max(...points.map(p => p[1]))).toBeLessThanOrEqual(options.ground);
});

it('moves the wedge light behind the backswing and clears it before the next exchange', () => {
  const options = { fighter: 'hero', move: 'redWedge', slope: 0, height: 70 };
  const first = painted(pressureWave, .017, options);
  expect(first.some(([x]) => x < -140)).toBe(true);
  expect(first.some(([x]) => x > 140)).toBe(true);
  const swing = painted(pressureWave, .31, options);
  expect(swing.filter(([x, y]) => x < -95 && y < -25).length).toBeGreaterThan(100);
  expect(painted(pressureWave, .58, options)).toEqual([]);
});

it('retains a moving blade tip on recovery without lighting ordinary poses', () => {
  const opts = { dx: 11, dy: 63, phase: 'recover', fighter: 'hero', kind: 'scarfBreak-breach',
    leading: true, floor: 235, x: 230, y: 101 };
  expect(painted(bladeRibbon, .13, opts)).toHaveLength(0);
  const points = painted(bladeRibbon, .13, { ...opts, release: true });
  expect(points.length).toBeGreaterThan(100);
  expect(points).toContainEqual([0, 0]);
  expect(painted(bladeRibbon, .22, { ...opts, release: true })).toHaveLength(0);
});

it.each(['far', 'mid', 'close'])('keeps both figures inside the tall phone crop at %s', distance => {
  const stage = Object.create(MeleeStage.prototype);
  stage.encounterAssets = true;
  stage.portraitWidth = 428;
  stage.enemyArt = { idleHeight: 106, idleBounds: [18, 32, 136, 144] };
  const { hero, archer, as } = stage.positions(distance);
  const { x, z } = stage.cameraTarget('plan', distance);
  const half = 214 / z;
  expect(x - half).toBeLessThanOrEqual(hero - 68);
  expect(x + half).toBeGreaterThanOrEqual(archer + 56 * 1.25 * as);
  stage.portraitWidth = 0;
  expect(stage.cameraTarget('plan', distance).z).toBe(1.16);
});

it.each([
  ['hero', 'scarfBreak-breach', 'hero-idle-a', 3],
  ['liv', 'hookReap-crush', 'hero-victory', 5],
])('%s settles through painted boots and registered edges between actions', (id, kind, end, n) => {
  const art = battleArt(FIGHTER_ART[id]);
  expect(art.known('hero-typo')).toBe(false);
  art.clip('hero-typo');
  expect(art.known('hero-typo')).toBe(false);
  const motion = art.masteryMotion[kind];
  const pose = (t, pose) => ({ t, type: 'pose', actor: 'hero', pose });
  const last = pose(.25, 'hero-mastery-' + kind + '-5');
  const next = pose(.65, end);
  const cues = [last, pose(.35, 'hero-ready'), next];
  settleMastery(cues, motion);
  const exit = cues.slice(2);
  expect(exit).toHaveLength(n);
  expect(cues.slice(0, 2)).toEqual([last, next]);
  expect(new Set(exit.map(c => art.posesByName[c.pose].slot)).size).toBe(n);
  let time = last.t;
  for (const c of exit) {
    expect(c.t).toBeGreaterThan(time + .049);
    time = c.t;
    expect(time).toBeLessThan(next.t);
    const clip = art.clip(c.pose);
    expect(art.known(c.pose)).toBe(true);
    const key = clip.row + ':' + clip.frames[0].i;
    const frame = art.frames.find(f => f.key === key);
    const mark = art.posesByName[c.pose];
    expect(mark.slot).toBe(frame.slot);
    expect(mark.sole).toEqual(art.cells[frame.slot].sole);
    expect(art.bladeTips[c.pose]).toEqual(art.cells[frame.slot].edges);
    expect(art.socketsFor(c.pose)).toHaveLength(9);
    expect(art.socketsStart(c.pose)).toEqual(art.socketsAt(clip.row, clip.frames[0].i));
  }
  for (const interruption of [pose(.36, 'hero-guard-mid'), pose(.31, end), { type: 'dash', t: .32, who: 'both' }]) {
    const original = [last, interruption, next];
    const interrupted = original.slice();
    settleMastery(interrupted, motion);
    expect(interrupted).toEqual(original);
  }
});

it.each([false, true])('plays Liv’s five return drawings even in a short turn (lethal=%s)', lethal => {
  const art = battleArt(FIGHTER_ART.liv);
  const events = [
    { type: 'volley', distance: 'close', defense: { cards: [] } },
    { type: 'followup', kind: 'hookReap', mastery: { name: '가시밭 쓸기', mode: 'crush' },
      enemyDamage: 10, enemyHp: lethal ? 0 : 13, playerHp: 71 },
    lethal ? { type: 'end', result: 'won' } : { type: 'turn' },
  ];
  const play = (masteryMotion, reducedMotion = false) => compileTurn(events, {
    doctrineArt: true, liveDefense: art.liveDefense, masteryMotion, reducedMotion,
  });
  const result = play(art.masteryMotion);
  const untouched = play(FIGHTER_ART.liv.masteryMotion);
  const logic = s => s.cues.filter(c => ['hp', 'number', 'sfx', 'result', 'phase'].includes(c.type));
  expect(logic(result)).toEqual(logic(untouched));
  expect(result.duration).toBe(untouched.duration);
  const returns = s => s.cues.filter(c => c.pose?.startsWith('hero-return-')).map(c => c.pose);
  const hit = result.cues.find(c => c.pose === 'archer-sway');
  expect(hit?.recoilSpan).toBe(.296);
  if (!lethal) {
    const reset = result.cues.find(c => c.pose === 'archer-idle' && c.t > hit.t);
    expect(reset.t - hit.t).toBeGreaterThanOrEqual(.391);
  }
  expect(play(art.masteryMotion, true).cues.some(c => c.recoilSpan)).toBe(false);
  expect(returns(result)).toEqual(art.masteryMotion['hookReap-crush'].settle);
  expect(returns(play(art.masteryMotion, true))).toEqual([]);
});

it('maps a detached order plate to its own zone during a drag and clears it on the next scene', () => {
  const stage = Object.create(MeleeStage.prototype);
  stage.app = {};
  stage.toWorld = (x, y) => ({ x, y });
  stage.heroZones = () => Array.from({ length: 9 }, (_, i) =>
    ({ x: i === 3 ? 64 : 100 + i, y: 82, rx: 12.5, ry: 13 }));
  stage.orderTargets = [{ zone: 4, left: 42, right: 52.5, top: 78, bottom: 91.5 }];
  expect(stage.zoneAt(47, 84)).toBe(4);
  stage.hover = { zone: 4 };
  expect(stage.zoneAt(47, 84)).toBe(4);
  expect(stage.zoneAt(64, 82)).toBe(3);
  stage.camera = { mode: 'action' };
  stage.overlay = { clear() {} };
  stage.drawOverlay(5);
  expect(stage.zoneAt(47, 84)).toBe(3);
});

it('leaves the eyes and the warning visible when a head shot is only mitigated', () => {
  const bars = [];
  const mock = { rect(x, y, w, h) { return { fill: ({ color }) => bars.push({ x, y, w, h, color }) }; } };
  crownCover(mock, 100, 72, 12, 0xe2aa53);
  expect(bars.every(b => b.x + b.w < 88 || b.x > 112)).toBe(true);
  expect(bars.filter(b => b.color === 0xe2aa53).map(b => b.x + b.w / 2)).toEqual([85, 115]);
});
