import { describe, expect, it } from 'vitest';
import { actionZoom, growPush, onScene, sceneCamera, shotFor, SHOTS, shotWidth, wideView } from '../../src/melee/stage/wide-shot.js';
import { Actor } from '../../src/melee/stage/stage.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';

const plane = ({ z, x, y }) => ({ z, x: 240 - x * z, y: 135 - y * z });
const seen = (view, p) => ({ x: view.x + p.x * view.z, y: view.y + p.y * view.z });
const all = Object.values(SHOTS).flatMap(shot => [shotFor(shot), shotFor(shot, true)]);

describe('one scene, one camera', () => {
  it('names only the approved fights and doubles no archer', () => {
    expect(Object.keys(SHOTS)).toEqual(['opening', 'BELL-B01', 'KILN-B01', 'ASH-B01']);
    for (const id of Object.keys(SHOTS).slice(1)) {
      expect(ENEMIES[id]).toBeTruthy();
      expect(SHOTS[id].grow).toBeGreaterThan(1.6);
    }
    expect(SHOTS.opening.grow).toBe(1);
  });

  it('nails the fighters to the scenery: no body shrinks unless the ground shrinks with it', () => {
    const foot = { x: 118, y: 236 }, head = { x: 118, y: 100 };
    for (const shot of all) for (const cam of [{ z: 1.25, x: 200, y: 160 }, { z: 1.1, x: 300, y: 120 }, { z: 1, x: 240, y: 135 }]) {
      const back = plane(cam), front = wideView(back, shot);
      expect(front.z / back.z).toBeCloseTo(shot.size);
      for (const p of [foot, head]) {
        const a = seen(front, p), b = seen(back, onScene(p, shot));
        expect(a.x).toBeCloseTo(b.x);
        expect(a.y).toBeCloseTo(b.y);
      }
    }
  });

  it('moves in for the plan and out for the exchange by a gentle amount', () => {
    for (const { plan } of all) for (const lane of ['far', 'mid', 'close']) {
      expect(plan / actionZoom(lane)).toBeGreaterThan(1.1);
      expect(plan / actionZoom(lane)).toBeLessThan(1.4);
    }
  });

  it('never shows past the painted scenery', () => {
    for (const shot of all) for (const field of [480, 250]) for (const x of [-200, 240, 900]) for (const z of [.8, 1, 1.3]) {
      const cam = sceneCamera({ z, x, y: x }, shot, field);
      expect(cam.z).toBeGreaterThanOrEqual(1);
      expect(cam.x - field / 2 / cam.z).toBeGreaterThanOrEqual(-1e-9);
      expect(cam.x + field / 2 / cam.z).toBeLessThanOrEqual(480 + 1e-9);
      expect(cam.y - 135 / cam.z).toBeGreaterThanOrEqual(-1e-9);
      expect(cam.y + 135 / cam.z).toBeLessThanOrEqual(270 + 1e-9);
    }
  });

  it('lets a cut land behind a large body only where the frame is wide enough', () => {
    const shot = shotFor(SHOTS['KILN-B01']);
    expect(shotWidth(shot)).toBeGreaterThan(560);
    expect(onScene({ x: shotWidth(shot), y: 0 }, shot).x).toBeCloseTo(480);
    expect(shotWidth(shot, true)).toBe(480);
  });

  it('keeps the front edge of a grown body at its contact distance', () => {
    const front = -44, scale = 1.25;
    for (const grow of [1, 1.5, 1.8]) expect(300 + growPush(front, scale, grow) + front * scale * grow).toBeCloseTo(300 + front * scale);
    const actor = Object.assign(Object.create(Actor.prototype), { x: 300, scale: 1, grow: 2, push: 55 });
    expect(actor.laneX).toBe(355);
    expect(actor.k).toBe(2.5);
  });
});
