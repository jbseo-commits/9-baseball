import { Container, Graphics } from 'pixi.js';
import { expect, it, vi } from 'vitest';
import { placeLayer, WORLD_LAYER } from '../../src/melee/stage/stage-layers.js';
import { StoneResponse } from '../../src/melee/stage/stone-response.js';

function fixture(key = 'gate') {
  const stage = { world: new Container(), shadows: new Graphics(), script: {}, speed: 1,
    hero: { x: 124, y: 236 }, archer: { x: 317, y: 214 } };
  placeLayer(stage.world, stage.shadows, WORLD_LAYER.SHADOWS);
  const stone = new StoneResponse(stage, key);
  const rect = vi.spyOn(stone.g, 'rect');
  const frame = dt => {
    rect.mockClear();
    stone.render(stage, dt);
    return rect.mock.calls.slice();
  };
  return { stage, stone, frame };
}

const point = { x: 319.6, y: 152, feetY: 217 };

it('leaves the intent, misses and pierced guards silent and kicks dust back only on a catch', () => {
  const { stage, stone, frame } = fixture();
  stage.world.sortChildren();
  expect(stage.world.children).toEqual([stone.g, stage.shadows]);
  expect(stone.g.eventMode).toBe('none');
  for (const cue of [{ type: 'releaseTell' }, { type: 'bowFocus' }, { type: 'contact', kind: 'hit' },
    { type: 'contact', kind: 'parry', ground: true }, { type: 'contact', kind: 'guard', pierceGuard: true }])
    stone.cue(cue, point);
  stone.cue({ type: 'contact', kind: 'guard' }, null);
  expect(frame(.05)).toEqual([]);
  stone.cue({ type: 'contact', kind: 'guard' }, point);
  const dust = frame(.05);
  expect(dust.length).toBeGreaterThan(0);
  expect(dust.every(([x, y]) => x < stage.hero.x && y > 210)).toBe(true);
});

it.each(['counter', 'heavy', 'mastery', 'finisher'])('scatters on the floor and reserves lasting splits for strong blows (%s)', kind => {
  const { stone, frame } = fixture();
  stone.cue({ type: 'outline', kind }, point);
  const first = frame(.08);
  expect(first.length).toBeGreaterThan(0);
  expect(first.every(rect => rect.every(Number.isInteger) && rect[1] > 180)).toBe(true);
  const cracks = frame(.45);
  expect(cracks.length > 0).toBe(kind !== 'counter');
  if (cracks.length) expect(cracks[0].slice(0, 2)).toEqual([319, 220]);
  expect(frame(.2)).toEqual([]);
});

it('kicks off once per step, bounds repeated hits, clears on skip and survives Pixi teardown', () => {
  const { stage, stone, frame } = fixture('kiln');
  stage.move = { hero: [124, 152] };
  expect(frame(.04).length).toBeGreaterThan(0);
  expect(frame(.5)).toEqual([]);
  for (let i = 0; i < 10; i++) stone.cue({ type: 'outline', kind: 'heavy' }, point);
  expect(stone.bursts).toHaveLength(3);
  const a = frame(.08);
  expect(a.length).toBeLessThan(240);
  stage.marksHidden = true;
  expect(frame(.01)).toEqual([]);
  stage.marksHidden = false;
  stage.move = null;
  expect(frame(.01)).toEqual([]);
  for (let i = 0; i < 3; i++) stone.cue({ type: 'outline', kind: 'heavy' }, point);
  expect(frame(.08)).toEqual(a);
  stage.world.destroy({ children: true });
  stone.destroy();
});
