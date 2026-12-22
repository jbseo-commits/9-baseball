import { describe, expect, it } from 'vitest';
import { easeShot, growPush, shotAt, SHOTS, shotWidth, wideView } from '../../src/melee/stage/wide-shot.js';
import { Actor } from '../../src/melee/stage/stage.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';

const plane = { z: 1.09, x: -21, y: -14 }, span = [58, 420];

describe('wide shot after the decision', () => {
  it('leaves the planning picture exactly as it was', () => {
    for (const shot of Object.values(SHOTS)) {
      const now = shotAt(shot, 0);
      expect(now).toEqual({ k: 1, grow: 1, u: 0 });
      expect(wideView(plane, now, span)).toEqual(plane);
      expect(growPush(-40, 1, now.grow)).toBe(0);
    }
  });

  it('at least doubles each named boss against the hero on wide screens', () => {
    const ids = Object.keys(SHOTS).filter(id => id !== 'opening');
    expect(ids).toEqual(['BELL-B01', 'KILN-B01', 'ASH-B01']);
    for (const id of ids) {
      expect(ENEMIES[id]).toBeTruthy();
      const { k, grow } = shotAt(SHOTS[id], 1, false, .83);
      expect(grow).toBeGreaterThanOrEqual(2);
      expect(k * grow).toBeGreaterThan(1); // 주인공만 작아지고 보스는 화면에서 줄지 않는다
    }
  });

  it('keeps the opening archer his own size', () => {
    for (const tall of [false, true]) expect(shotAt(SHOTS.opening, 1, tall, 1).grow).toBe(1);
  });

  it('grows a close boss less than a far one', () => {
    expect(shotAt(SHOTS['KILN-B01'], 1, false, 1).grow).toBeLessThan(shotAt(SHOTS['KILN-B01'], 1, false, .83).grow);
  });

  it('centres the pair, keeps the feet on the floor and holds both bodies inside the frame', () => {
    const now = shotAt(SHOTS['ASH-B01'], 1), v = wideView(plane, now, span);
    const [left, right] = span.map(x => v.x + x * v.z);
    expect((left + right) / 2).toBeCloseTo(240);
    expect(left).toBeGreaterThan(0);
    expect(right).toBeLessThan(480);
    expect(v.y + 236 * v.z).toBeGreaterThan(205);
    expect(v.y + 236 * v.z).toBeLessThan(250);
  });

  it('never swells the boss past its final size on the way out', () => {
    for (const [id, shot] of Object.entries(SHOTS)) for (const scale of [.83, 1]) for (const tall of [false, true]) {
      const seen = m => { const { k, grow } = shotAt(shot, m, tall, scale); return k * grow; };
      const top = Math.max(seen(0), seen(1)) + 1e-9;
      for (let m = 0; m <= 1; m += .05) expect(seen(m), id).toBeLessThanOrEqual(top);
    }
  });

  it('eases out faster than it returns', () => {
    expect(easeShot(0, true, .15)).toBeCloseTo(.5);
    expect(easeShot(1, false, .15)).toBeGreaterThan(.6);
    expect(easeShot(.9, true, 9)).toBe(1);
  });

  it('lets a cut land behind a grown body only where the frame is wide enough', () => {
    const now = shotAt(SHOTS['KILN-B01'], 1);
    expect(shotWidth(480, now)).toBeGreaterThan(640);
    expect(shotWidth(480, now, true)).toBe(480);
    expect(shotWidth(480, shotAt(SHOTS['KILN-B01'], 0))).toBe(480);
  });

  it('keeps the front edge of a grown body at its contact distance', () => {
    const front = -44, scale = 1.25;
    for (const grow of [1, 1.5, 2.15]) expect(300 + growPush(front, scale, grow) + front * scale * grow).toBeCloseTo(300 + front * scale);
    const actor = Object.assign(Object.create(Actor.prototype), { x: 300, scale: 1, grow: 2, push: 55 });
    expect(actor.laneX).toBe(355);
    expect(actor.k).toBe(2.5);
  });
});
