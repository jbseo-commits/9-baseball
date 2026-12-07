import { describe, expect, it, vi } from 'vitest';
import { EncounterEffects } from '../../src/melee/stage/encounter-effects.js';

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
