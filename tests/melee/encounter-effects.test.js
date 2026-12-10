import { describe, expect, it, vi } from 'vitest';
import { EncounterEffects } from '../../src/melee/stage/encounter-effects.js';
import { drawShot, flightArrow, shotMaterial } from '../../src/melee/stage/projectile-art.js';
import { PAL } from '../../src/melee/stage/fx.js';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';

const socket = { point: [280, 190] };
const pattern = { travel: 'straight', shot: 'ember', flightMs: 200, choreography: 'shieldBurst' };
const projectile = (shot, extra = {}) => ({ shot, zone: 4, kind: 'parry', dur: 0.2, visual: { socket, pattern }, ...extra });

function scene() {
  const wardPoint = vi.fn((_zone, _t, pose) => ({ x: pose === 'catch' ? 150 : 120, y: 170 }));
  const effects = new EncounterEffects({
    script: true, wardPoint, wardRear: () => false,
    archerPoint: () => ({ x: 310, y: 184 }),
    archer: { world: (x, y) => ({ x, y }) },
  });
  const ink = vi.spyOn(effects, 'ink');
  return { effects, wardPoint, ink };
}

describe('manifest projectile rendering', () => {
  it('keeps the authored projectile registered on the same pixel in both flight directions', () => {
    const rects = [];
    const trace = { rect: (...rect) => rects.push(rect), fill: vi.fn() };
    const at = { x: 120, y: 92 };
    for (const direction of [1, -1]) {
      rects.length = 0;
      drawShot(trace, at, { x: at.x - direction * 20, y: at.y }, { shot: 'shard' });
      expect(rects.length).toBeGreaterThan(20);
      expect(rects.every((rect) => rect.every(Number.isInteger))).toBe(true);
      expect(rects.some(([x, y, w]) => y === at.y && x <= at.x && x + w > at.x)).toBe(true);
    }
    expect(shotMaterial({ displayShot: { kind: 'spool', ink: '#b06945' } })).toEqual({ kind: 'spool', ink: 0xb06945 });
  });

  it('writes opaque steel and fletching pixels for the opening duel arrow', () => {
    const frame = createFrame(80, 40);
    createFx(flightArrow, { x: 45, y: 20, colors: PAL.arrowFletch, angle: Math.PI }).draw(frame);
    const opaque = frame.color.filter((pixel) => (pixel >>> 24) === 255);
    expect(opaque.length).toBeGreaterThan(20);
    expect(new Set(opaque).size).toBeGreaterThan(4);
  });
  it('draws finite positions between the release frame and the registered blade point', () => {
    const { effects, ink } = scene();
    effects.launch(projectile(0, { contactPose: 'catch' }), 0);
    effects.draw(0);
    expect(ink).toHaveBeenLastCalledWith(expect.anything(), { x: 280, y: 190 }, expect.anything(), pattern, undefined, undefined);
    effects.draw(0.1);
    expect(ink.mock.lastCall[1]).toEqual({ x: 215, y: 180 });
    effects.draw(0.19);
    expect(ink.mock.lastCall[1]).toEqual({ x: 157, y: 171 });
  });

  it('continues a guard ricochet from the old steel point after the defender changes pose', () => {
    const { effects, wardPoint, ink } = scene();
    const incoming = projectile(0, { kind: 'guard', contactPose: 'catch' });
    effects.launch(incoming, 0);
    effects.contact({ ...incoming, deflect: true }, 0.2);
    wardPoint.mockReturnValue({ x: 250, y: 100 });
    effects.draw(0.2);
    expect(ink.mock.lastCall[1]).toEqual({ x: 150, y: 170 });
    effects.draw(0.32);
    expect(ink.mock.lastCall[1]).toEqual({ x: 166, y: 150 });
    effects.draw(0.45);
    expect(effects.arms).toHaveLength(0);
  });

  it('shows one incoming head on the blade at impact and then releases the reflected shot', () => {
    const { effects, ink } = scene();
    const incoming = projectile(0, { contactPose: 'catch' });
    effects.launch(incoming, 0);
    effects.contact(incoming, 0.2);
    effects.launch({ ...incoming, back: true }, 0.2);
    effects.draw(0.2);
    expect(ink).toHaveBeenCalledTimes(1);
    expect(ink.mock.lastCall[1]).toEqual({ x: 150, y: 170 });
    expect(ink.mock.lastCall[2].x).toBeGreaterThan(150);
    ink.mockClear();
    effects.draw(0.21);
    expect(ink).toHaveBeenCalledTimes(1);
    expect(ink.mock.lastCall[1].x).toBeGreaterThan(150);
    expect(ink.mock.lastCall.at(-1)).toBe(true);
  });

  it('starts each ranged return from its own contact even with multiple projectiles active', () => {
    const { effects, ink } = scene();
    const first = projectile(0, { contactPose: 'catch' });
    const second = projectile(1);
    effects.launch(first, 0);
    effects.launch(second, 0.1);
    effects.contact(first, 0.2);
    effects.contact(second, 0.3);
    effects.launch({ ...first, back: true }, 0.3);
    effects.draw(0.4);
    expect(ink.mock.lastCall[1]).toEqual({ x: 230, y: 177 });
    expect(ink.mock.lastCall.at(-1)).toBe(true);
  });

  it('retains the native two-leg tether instead of spawning a free ricochet', () => {
    const { effects, wardPoint, ink } = scene();
    const tethered = { ...pattern, secondContactMs: 400, reattachMs: 650 };
    const first = projectile(0, { more: true, contactPose: 'catch', visual: { socket, pattern: tethered } });
    effects.launch(first, 0);
    effects.contact({ ...first, deflect: true }, 0.2);
    const second = projectile(1, { visual: { ...first.visual, returning: true } });
    effects.launch(second, 0.2);
    effects.draw(0.2);
    expect(ink.mock.lastCall[1]).toEqual({ x: 150, y: 170 });
    effects.contact({ ...second, deflect: true }, 0.4);
    wardPoint.mockReturnValue({ x: 250, y: 100 });
    effects.draw(0.525);
    expect(ink.mock.lastCall[1]).toEqual({ x: 215, y: 177 });
  });
});
