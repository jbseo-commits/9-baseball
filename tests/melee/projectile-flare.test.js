import { describe, expect, it } from 'vitest';
import { createFrame, createFx, painterFor } from '../../src/vendor/pixelfx/core/index.js';
import { PixelLayer } from '../../src/melee/stage/pixel-layer.js';
import { PAL } from '../../src/melee/stage/fx.js';
import { arrowPathAt, flightArrow } from '../../src/melee/stage/projectile-art.js';
import { bowFocus, heavyDraw, launchFlare, traceFlight } from '../../src/melee/stage/projectile-flare.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';

const art = battleArt(FIGHTER_ART.hero);
const options = { cutFighter: 'hero', liveDefense: art.liveDefense, doctrineArt: true };
function scene(distance, extra = {}, reducedMotion = false) {
  const volley = { type: 'volley', distance, defense: { fighter: 'hero', links: [],
    cards: [{ kind: 'assist', order: 0, center: 4, cells: [4], shape: 'point' }] } };
  const shot = { type: 'shot', kind: 'guard', zone: 4, index: 0, profile: 'rush',
    playerHp: 80, playerDamage: 0, enemyHp: 64, enemyDamage: 0, ...extra };
  return compileTurn([volley, shot, { type: 'turn' }], { ...options, reducedMotion }).cues;
}

describe('incoming flight clock', () => {
  it.each([['far', .164], ['mid', .136], ['close', .128]])('keeps the draw but shortens %s flight', (distance, duration) => {
    const cues = scene(distance);
    const arrow = cues.find(c => c.type === 'arrow');
    const contact = cues.find(c => c.type === 'contact');
    expect(arrow.t).toBeCloseTo(.66, 3);
    expect(arrow.dur).toBe(duration);
    expect(contact.t).toBeCloseTo(arrow.t + duration, 3);
    expect(cues.find(c => c.id === 'loose').t).toBe(arrow.t);
    expect(cues.find(c => c.id === 'guard').t).toBe(contact.t);
    expect(cues.find(c => c.type === 'bowFocus').t).toBeCloseTo(arrow.t - .104, 3);
    expect(cues.filter(c => c.actor === 'hero' && c.type === 'pose' && c.t <= arrow.t).at(-1).pose)
      .toBe(art.liveDefense[4].guard.open);
    const reduced = scene(distance, {}, true);
    expect(reduced.some(c => c.type === 'bowFocus')).toBe(false);
    expect(reduced.find(c => c.type === 'contact').t).toBe(contact.t);
  });

  it('keeps red charge and hit damage while giving a lob more time than a direct shot', () => {
    const red = scene('far', { red: true, kind: 'hit', playerDamage: 11, playerHp: 69 });
    const arrow = red.find(c => c.type === 'arrow');
    expect(arrow.dur).toBe(.131);
    expect(arrow.t - red.find(c => c.id === 'charge').t).toBeCloseTo(.62, 3);
    expect(red.find(c => c.type === 'hp')).toMatchObject({ t: red.find(c => c.type === 'contact').t, player: 69 });
    expect(scene('far', { profile: 'drop' }).find(c => c.type === 'arrow').dur).toBe(.189);
  });

  it('accelerates free shots without moving the authored release, ground or reattachment beats', () => {
    const socket = { point: [80, 65], at: .06 };
    const run = (patch, ground = false) => {
      const pattern = { tell: 'draw', tellSeconds: .4, release: 'loose', releaseSeconds: .4, travel: 'arc',
        recovery: 'rest', recoverSeconds: .21, flightMs: 400, releases: [socket], ...patch };
      const cues = scene('mid', { ground, visual: { socket, pattern, first: true } });
      const flight = cues.find(c => c.type === 'ordnance');
      expect(flight.t).toBe(.76);
      expect(cues.find(c => c.type === 'contact').t).toBeCloseTo(flight.t + flight.dur, 3);
      return flight.dur;
    };
    expect(run({})).toBe(.24);
    expect(run({ flightMs: 220 })).toBe(.22);
    expect(run({ reattachMs: 600 })).toBe(.4);
    expect(run({ ground: true, displayShot: { floorCarrier: true } }, true)).toBe(.4);
  });
});

describe('projectile light', () => {
  const source = { x: 210, y: 90 }, target = { x: 30, y: 138 };
  const path = u => arrowPathAt(source, target, u, 'drop');
  it('samples only the travelled part of the arc, even after a frame skip', () => {
    for (const u of [.04, .54, .95]) {
      const head = path(u), ahead = path(u + .02);
      const angle = Math.atan2(ahead.y - head.y, ahead.x - head.x);
      const points = traceFlight(path, u, head, angle, false);
      for (const [i, [x, y]] of points.entries()) {
        const point = path(u - Math.min(.62, u) * i / 10);
        expect(head.x + x * Math.cos(angle) - y * Math.sin(angle)).toBeCloseTo(point.x, 5);
        expect(head.y + y * Math.cos(angle) + x * Math.sin(angle)).toBeCloseTo(point.y, 5);
      }
    }
  });

  it('leaves one leading pixel, different wakes and a plain silhouette in reduced motion', () => {
    const draw = extra => {
      const at = { x: 40, y: 24 };
      const wake = traceFlight(u => ({ x: 140 - u * 125, y: 24 }), .8, at, Math.PI, false);
      const f = createFrame(160, 48);
      const fx = createFx(flightArrow, { ...at, angle: Math.PI, colors: PAL.arrowFletch,
        wake, showWake: true, progress: .8, ...extra });
      fx.update(.16);
      fx.draw(f);
      // The painter rotates pixel centres, so the first cell on a
      // left-facing sprite is the one just left of the coordinate.
      const painter = painterFor(f);
      painter.place(at.x, at.y, false, Math.PI);
      const tip = painter.cellX(0, 0);
      expect(f.color[painter.cellY(0, 0) * f.w + tip]).not.toBe(0);
      expect(f.color.some((v, i) => v && i % f.w < tip)).toBe(false);
      return f;
    };
    const hot = draw({ red: true }), standard = draw({});
    expect(hot.light).not.toEqual(standard.light);
    expect(draw({ back: true }).light).not.toEqual(hot.light);
    expect(draw({ profile: 'drop' }).color).not.toEqual(standard.color);
    expect(draw({ showWake: false }).light.some(Boolean)).toBe(false);
    expect(draw({ tight: true }).color.filter(Boolean).length).toBeLessThan(standard.color.filter(Boolean).length);
  });

  it('holds the reflected shot up to the hit even if release was late in a tick', () => {
    const layer = Object.assign(Object.create(PixelLayer.prototype), {
      frame: createFrame(110, 64), items: [], flush() {},
    });
    let elapsed = .005;
    const item = layer.spawn(flightArrow, { x: 55, y: 32, colors: PAL.arrowTeal }, {
      until: .2, elapsed: () => elapsed,
    });
    layer.update(.016);
    expect(item.age).toBe(.005);
    for (let i = 0; i < 12; i++) {
      elapsed += .016;
      layer.update(.016);
    }
    expect(layer.frame.color.some(Boolean)).toBe(true);
    layer.update(0, .06);
    expect(item.age).toBeCloseTo(.197);
    elapsed = .2;
    layer.update(.016);
    expect(layer.live).toBe(0);
    expect(layer.frame.color.some(Boolean)).toBe(false);
  });

  it.each([bowFocus, heavyDraw, launchFlare].map(mod => [mod.meta.duration, mod]))('retires the local light at %ss', (duration, mod) => {
    const frame = createFrame(120, 100);
    const fx = createFx(mod, { x: 60, y: 50, red: true });
    fx.update(duration * .4);
    fx.draw(frame);
    expect(frame.light.some(Boolean)).toBe(true);
    expect(frame.color.some((v, i) => v && Math.abs(i % frame.w - 60) > 50)).toBe(false);
    fx.update(duration * .61);
    expect(fx.done()).toBe(true);
  });
});
