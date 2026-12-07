import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: class {}, W: 480, H: 270 }));
import { GateStage } from '../../src/melee/stage/prologue/gate-stage.js';
import { StoryClock, gateShot } from '../../src/melee/stage/prologue/direction.js';

describe('gate camera on interrupted presentation', () => {
  it('settles a pose already started at time zero when skipping', () => {
    const stage = Object.create(GateStage.prototype);
    const actor = () => ({ show: vi.fn(), clock: { settle: vi.fn(() => 'held-frame') } });
    Object.assign(stage, { hero: actor(), archer: actor(), actorT: .2, storyClock: { skip: vi.fn() }, settleStory: vi.fn() });
    stage.skipStory();
    expect(stage.hero.clock.settle).toHaveBeenCalledWith(.2);
    expect(stage.archer.show).toHaveBeenCalledWith('held-frame');
  });
  it.each(['warning', 'ankle'])('%s skip finishes at the last shot, not the interrupted tween', async (id) => {
    const stage = Object.create(GateStage.prototype);
    Object.assign(stage, {
      camera: { cur: { x: 80, y: 170, z: 1 } }, flags: {},
      sound: { play: vi.fn() }, archer: { x: 390, y: 214, setPose: vi.fn() },
      hero: { setPose: vi.fn(), show: vi.fn() }, renderSet: vi.fn(),
    });
    const clock = new StoryClock((cue, silent) => stage.storyCue(cue, silent));
    const shot = gateShot(id), done = clock.start(shot);
    clock.advance(.2);
    expect(stage.storyCamera).not.toBeNull();
    clock.skip(); stage.settleStory();
    await expect(done).resolves.toBe(true);
    expect(stage.camera.cur).toEqual(shot.events.filter((e) => e.type === 'camera').at(-1).value);
    expect(stage.storyCamera).toBeNull();
  });
});
