import { describe, expect, it, vi } from 'vitest';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { doctrinePose, DOCTRINE_MOTION } from '../../src/melee/stage/technique-motion.js';

// Exercise the loop that schedules sound and draws actors. Calling just
// visiblePoseStep would miss a playback-speed check at its call site.
function playback({ speed = 2, reducedMotion = false, scheduled = true } = {}) {
  const events = [], frames = [];
  const nothing = () => {};
  const cues = [.01, .035, .06].map((t, i) => ({ t, type: 'pose', actor: 'hero', pose: 'hero-liv-' + i }));
  cues.push({ t: .06, type: 'sfx', id: 'counter', mastery: true });
  const layer = () => ({ lightSprite: {}, update: nothing });
  const hero = {
    setPose(pose) { this.pose = pose; },
    apply() { frames.push(this.pose); },
  };
  const stage = Object.assign(Object.create(MeleeStage.prototype), {
    root: {}, speed, reducedMotion, sceneT: 0, realT: 0, actorT: 0, cueIndex: 0, seed: 21,
    script: { cues, duration: 1, freezes: [], slows: [] },
    sound: {
      scheduleStrike: vi.fn((id) => { events.push('schedule ' + id); return scheduled; }),
      play: vi.fn((id) => events.push('play ' + id)),
    },
    queuedAudio: new WeakSet(), heroArt: { id: 'liv' }, hero, archer: { apply: nothing },
    fx: layer(), fxBack: layer(), screenFx: layer(), impactFx: layer(), ghostLayer: {},
    updateMoves: nothing, trackSteel: nothing, trackResponse: nothing, trackFoot: nothing,
    drawShadows: nothing, updateGhosts: nothing, updateAmbient: nothing,
    updateCamera: nothing, updateScreen: nothing, drawOverlay: nothing,
  });
  return { stage, frames, events };
}

describe('accelerated battle playback', () => {
  it.each(Object.entries(DOCTRINE_MOTION))('draws each authored %s technique pose before the next', (kind, motion) => {
    // A 21 ms lead places ironPoint's .18 and .24 drawings in one
    // 30 Hz display tick at 2x. Check the real pose lists at two offsets.
    for (const offset of [.021, .059]) {
      const { stage, frames } = playback();
      const cues = motion.frames.map(([i, t]) => ({
        type: 'pose', actor: 'hero', pose: doctrinePose(kind, i), t: t + offset,
      }));
      stage.script.cues = cues;
      for (let tick = 0; tick < 20 && stage.cueIndex < cues.length; tick++) stage.tick(1 / 30);
      const changes = frames.filter((pose, i) => pose && pose !== frames[i - 1]);
      expect(changes).toEqual(cues.map(c => c.pose));
    }
  });

  it.each([60, 30, 20])('shows the approach, plant and impact at 2x on a %i Hz screen', hz => {
    const { stage, frames, events } = playback();
    stage.tick(1 / hz);
    expect(frames).toEqual(['hero-liv-0']);
    expect(events).toEqual([]);
    stage.tick(1 / hz);
    expect(frames.at(-1)).toBe('hero-liv-1');
    expect(events).toEqual(['schedule counter']);
    // 12.5 ms of script time remains at 2x, plus the display's paint allowance.
    const expectedDelay = { 60: .00625, 30: .0154167, 20: .0245833 };
    expect(stage.sound.scheduleStrike.mock.calls[0][1]).toBeCloseTo(expectedDelay[hz], 5);
    stage.tick(1 / hz);
    expect(frames.at(-1)).toBe('hero-liv-2');
    expect(events).toEqual(['schedule counter']);
    const before = stage.sceneT;
    stage.tick(1 / hz);
    expect(stage.sceneT - before).toBeCloseTo(2 / hz);
  });

  it('plays the cue at contact if a device refused scheduling', () => {
    const { stage } = playback({ scheduled: false });
    stage.tick(1 / 30);
    stage.tick(1 / 30);
    expect(stage.sound.play).not.toHaveBeenCalled();
    stage.tick(1 / 30);
    expect(stage.sound.play).toHaveBeenCalledTimes(1);
  });

  it('retains the uncapped cue advance for reduced motion', () => {
    const { stage, events } = playback({ reducedMotion: true });
    stage.tick(1 / 30);
    expect(stage.sceneT).toBeCloseTo(2 / 30);
    expect(events).toEqual(['play counter']);
  });

  it('keeps normal speed and quiet stretches at their authored rate', () => {
    const { stage } = playback({ speed: 1 });
    stage.tick(1 / 60);
    expect(stage.sceneT).toBeCloseTo(1 / 60);
  });
});
