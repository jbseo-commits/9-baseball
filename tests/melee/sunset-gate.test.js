import { Container } from 'pixi.js';
import { expect, it, vi } from 'vitest';
import { gateAtDusk, gust, leafAt } from '../../src/melee/stage/sunset-model.js';
import { GateWind } from '../../src/melee/stage/gate-wind.js';

it('changes the expedition gate only and leaves a stormy night comparison available', () => {
  expect(gateAtDusk(false, 'gate')).toBeNull();
  expect(gateAtDusk(true, 'gate', false)).toBeNull();
  expect(gateAtDusk(true, 'high')).toBeNull();
  const dusk = gateAtDusk(true, 'gate');
  expect(dusk.weather).toEqual({ rain: false, thunder: false });
  expect(dusk.recipe).toMatchObject({ props: [], fg: [], fx: [], mid: [] });
  expect(dusk.life.birds).toBe(false);
  expect(dusk.recipe.groundY + dusk.offset).toBeLessThan(214);
  const fire = dusk.fx.flames[0];
  expect(dusk.lights.some(l => l.x === fire.x && Math.abs(l.y - fire.y) < fire.h)).toBe(true);
  expect(dusk.lights[0].reflectionX).toBe(217);
});

it('the painted layers advance on a 12 fps clock and never intercept placements', () => {
  const bands = { far: new Container(), atmos: new Container(), front: new Container() };
  const wind = new GateWind(bands, false, true);
  const clear = vi.spyOn(wind.air, 'clear');
  wind.update(.08);
  expect(clear).not.toHaveBeenCalled();
  wind.update(1 / 12);
  expect(clear).toHaveBeenCalledTimes(1);
  for (const c of Object.values(bands)) expect(c.children[0].eventMode).toBe('none');
  wind.destroy();
  for (const c of Object.values(bands)) expect(c.children.length).toBe(0);
});

it('respects reduced motion, disabled foreground and teardown by Pixi', () => {
  const bands = { far: new Container(), atmos: new Container(), front: new Container() };
  const wind = new GateWind(bands, true, false);
  const clear = vi.spyOn(wind.floor, 'clear');
  wind.update(130);
  expect(clear).not.toHaveBeenCalled();
  expect(bands.front.children).toHaveLength(0);
  for (const c of Object.values(bands)) c.destroy({ children: true });
  wind.destroy();
});

it('uses the same travelling gust without fractional leaves or game randomness', () => {
  expect(gust(0, 0)).toBeCloseTo(gust(1, 185));
  for (let n = 0; n < 40; n++) {
    const p = leafAt(n % 11, n / 3, n % 2 === 1);
    expect(p).toEqual(leafAt(n % 11, n / 3, n % 2 === 1));
    expect(Number.isInteger(p.x) && Number.isInteger(p.y)).toBe(true);
    expect(p.alpha).toBeGreaterThanOrEqual(0);
    expect(p.alpha).toBeLessThanOrEqual(1);
  }
});
