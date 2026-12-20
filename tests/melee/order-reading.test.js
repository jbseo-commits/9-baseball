// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { readAtGate } from '../../src/melee/stage/reading-pause.js';

function setup(reduce = false, started = true) {
  const media = Object.assign(new EventTarget(), { matches: reduce });
  const app = {
    ticker: { maxFPS: 0, started },
    renderer: { on: vi.fn(), off: vi.fn() },
    canvas: new EventTarget(),
    start: vi.fn(() => { app.ticker.started = true; }),
    stop: vi.fn(() => { app.ticker.started = false; }),
    render: vi.fn(),
  };
  const stage = { app, tick: vi.fn(), paintPeriod: .015 };
  return { media, stage, app };
}

it('restores the action rate and sound clock before a real exchange', () => {
  const { media, stage, app } = setup();
  const resume = readAtGate(stage, media);
  expect(app.ticker.maxFPS).toBeGreaterThan(0);
  expect(app.ticker.maxFPS).toBeLessThanOrEqual(24);
  stage.paintPeriod = .07;
  resume();
  expect(app.ticker).toEqual({ started: true, maxFPS: 0 });
  expect(app.stop).not.toHaveBeenCalled();
  expect(stage.paintPeriod).toBe(.015);
});

it('paints once in reduced motion, on rotation and after recovery, never after exit', async () => {
  const { media, stage, app } = setup(true);
  const frame = () => new Promise(requestAnimationFrame);
  stage.hero = { sprite: { getBounds: () => 'hero' } };
  stage.archer = { sprite: { getBounds: () => 'archer' } };
  stage.depth = { occlude: vi.fn() };
  stage.parallax = { occlude: vi.fn() };
  const resume = readAtGate(stage, media);
  expect(app.ticker.started).toBe(false);
  await frame();
  expect(stage.tick).toHaveBeenCalledWith(0);
  expect(app.render).toHaveBeenCalledTimes(1);
  expect(stage.depth.occlude).toHaveBeenCalledWith(['hero', 'archer'], Infinity);
  expect(stage.parallax.occlude).toHaveBeenCalledWith(['hero', 'archer'], Infinity);
  const resize = app.renderer.on.mock.calls.find(([k]) => k === 'resize')[1];
  resize();
  resize();
  await frame();
  expect(app.render).toHaveBeenCalledTimes(2);
  app.canvas.dispatchEvent(new Event('webglcontextrestored'));
  await frame();
  expect(app.render).toHaveBeenCalledTimes(3);
  resize();
  resume();
  expect(app.renderer.off).toHaveBeenCalledWith('resize', resize);
  expect(app.ticker.started).toBe(true);
  expect(app.start).toHaveBeenCalledOnce();
  app.canvas.dispatchEvent(new Event('webglcontextrestored'));
  await frame();
  expect(app.render).toHaveBeenCalledTimes(3);
});

it('honours a live motion preference and never starts a previously stopped or destroyed stage', () => {
  const { media, stage, app } = setup();
  const resume = readAtGate(stage, media);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(app.ticker.started).toBe(false);
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  expect(app.ticker.started).toBe(true);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  app.start.mockClear();
  stage.destroyed = true;
  resume();
  expect(app.start).not.toHaveBeenCalled();
  const idle = setup(true, false);
  readAtGate(idle.stage, idle.media)?.();
  expect(idle.app.start).not.toHaveBeenCalled();
});

it('leaves an active script alone', () => {
  const { media, stage, app } = setup(true);
  stage.script = {};
  readAtGate(stage, media)?.();
  expect(app.stop).not.toHaveBeenCalled();
  expect(app.ticker.maxFPS).toBe(0);
});

it('suspends a fully covered battlefield even if the illustrated memory moves', async () => {
  const { media, stage, app } = setup();
  const resume = readAtGate(stage, media, true);
  expect(app.ticker.started).toBe(false);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  await new Promise(requestAnimationFrame);
  expect(stage.tick).not.toHaveBeenCalled();
  expect(app.render).not.toHaveBeenCalled();
  resume();
  expect(app.start).toHaveBeenCalledOnce();
  expect(app.ticker.maxFPS).toEqual(0);
});

it('leaves the story clock running while the camera or the archer is moving', () => {
  const { media, stage, app } = setup(true);
  stage.storyClock = { active: { t: .3 } };
  expect(readAtGate(stage, media, true)).toBeUndefined();
  expect(app.stop).not.toHaveBeenCalled();
  expect(app.ticker.started).toBe(true);
});
