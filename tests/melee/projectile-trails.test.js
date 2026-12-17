import { it, expect, describe } from 'vitest';
import cels from '../../assets/melee/ordnance/cels.json';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { PixelLayer } from '../../src/melee/stage/pixel-layer.js';
import { EncounterEffects, materialPath } from '../../src/melee/stage/encounter-effects.js';
import { materialFlight, materialBreak, materialStyle } from '../../src/melee/stage/projectile-trails.js';

const pattern = { travel: 'arc', flightMs: 240, shot: 'shard', releases: [{ point: [260, 100] }] };
const cue = { type: 'ordnance', kind: 'guard', zone: 4, shot: 0, dur: .24, visual: { pattern, socket: pattern.releases[0] } };
const from = { x: 260, y: 100 }, target = { x: 60, y: 100 };
const along = materialPath({ cue, pattern, from }, target);
const draw = (style, u = .62, tight = false) => {
  const surface = createFrame(300, 180);
  createFx(materialFlight, { style, u, tight, along }).draw(surface);
  return surface;
};

describe('material flight drawings', () => {
  it('paints every non-arrow sprite, even when its material is supplied by a display override', () => {
    for (const kind of Object.keys(cels)) {
      const style = materialStyle({ ...pattern, displayShot: { kind, ink: '#abcabc' } }, undefined, cue);
      if (kind === 'arrow') { expect(style).toBeNull(); continue; }
      expect(style.kind).toBe(kind);
      const { color, light } = draw(style);
      expect(color.some(Boolean), kind).toBe(true);
      expect(light.some(Boolean), kind).toBe(true);
      const hit = createFx(materialBreak, { x: 24, y: 30, kind: 'guard', style });
      const frame = createFrame(64, 64);
      hit.update(.07);
      hit.draw(frame);
      expect(frame.color.some(Boolean)).toBe(true);
      hit.update(.2);
      expect(hit.done()).toBe(true);
    }
  });

  it('gives a shard different silhouettes at the bell, kiln and glass encounters', () => {
    const results = ['BELL', 'KILN', 'GLASS'].map(family => {
      const style = materialStyle(pattern, family + '-N01', cue);
      const full = draw(style), close = draw(style, .62, true);
      expect(close.color.filter(Boolean).length).toBeLessThan(full.color.filter(Boolean).length);
      return full.color.reduce((n, v, i) => v ? (n + i) : n, 0);
    });
    expect(new Set(results).size).toBe(3);
  });

  it('preserves the material while changing the warning edge and the returned shot', () => {
    const hot = materialStyle(pattern, 'GLASS-E01', { red: true });
    const reflected = materialStyle(pattern, 'GLASS-E01', { red: true, back: true });
    expect(reflected.family).toBe(hot.family);
    expect(reflected.hot).toBe(false);
    expect(hot.edge).not.toBe(reflected.edge);
    expect(draw(hot).light).not.toEqual(draw(reflected).light);
  });

  it('follows the second leg of the tether and ends on the original point', () => {
    const turn = materialPath({ from, pattern: { travel: 'return' }, cue: { visual: { returning: true } } }, target);
    expect(turn(0)).toEqual(from);
    expect(turn(.5)).toEqual({ x: 179, y: 92 });
    expect(turn(1)).toEqual(target);
  });
});

function createScene(reducedMotion = false, rear = false) {
  const layer = () => Object.assign(Object.create(PixelLayer.prototype), {
    items: [], frame: createFrame(320, 200), flush() {},
  });
  const stage = { script: true, reducedMotion, actorT: 1, fx: layer(), fxBack: layer(),
    encounterAssets: { encounter: { id: 'BELL-N01' } },
    archer: { world: (x, y) => ({ x, y }) }, wardRear: () => rear,
    wardPoint: () => target, archerPoint: () => from };
  const effects = new EncounterEffects(stage);
  effects.launch(cue, stage.actorT);
  return { stage, effects };
}

it('keeps a trail fixed during hit-stop, retires on contact and clears after the break', () => {
  const { stage, effects } = createScene();
  stage.actorT += .14;
  stage.fx.update(.14);
  const item = stage.fx.items[0];
  expect(item.fx.options.along(item.fx.options.u)).toEqual(along(.14 / cue.dur));
  const before = stage.fx.frame.color.slice();
  stage.fx.update(0, .1);
  expect(stage.fx.frame.color).toEqual(before);
  stage.actorT = 1.24;
  effects.contact(cue, stage.actorT);
  stage.fx.update(.1);
  expect(stage.fx.live).toBe(1);
  expect(stage.fx.items[0].fx.options).toMatchObject(target);
  stage.actorT += .26;
  stage.fx.update(.26);
  expect(stage.fx.live).toBe(0);
});

it('keeps rear shots behind the actor and omits extra motion in reduced mode', () => {
  const { stage } = createScene(false, true);
  expect(stage.fxBack.live).toBe(1);
  expect(stage.fx.live).toBe(0);
  const quiet = createScene(true);
  quiet.effects.draw(1.1);
  expect(quiet.effects.arms).toHaveLength(1);
  quiet.effects.contact(cue, 1.24);
  expect(quiet.stage.fx.live + quiet.stage.fxBack.live).toBe(0);
});
