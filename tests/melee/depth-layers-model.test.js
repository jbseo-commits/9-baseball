import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEPTH, FIGHT_FRAME, pixelSilhouette, NEAR_K, NEAR_REACH, SHAPES, SIDE_REACH, bloomsFor, breathe, depthPresetFor, hazeAt,
  moteAt, motesFor, nearInk, nearTransform, placeNear, shaftQuad,
} from '../../src/melee/stage/depth-layers-model.js';
import { BACKDROP_LIGHTS } from '../../src/melee/stage/ambient-model.js';
import { STAGE_IDS } from '../../src/melee/stage/parallax-model.js';
import { battleFrame } from '../../src/melee/stage/battle-frame.js';

// the visible rect (frame coordinates) on the screens the melee is checked on
const SCREENS = {
  'phone 667x375': battleFrame(667, 375, 78).screen,
  'phone 915x412': battleFrame(915, 412, 90).screen,
  'desktop 1280x720': battleFrame(1280, 720, 0, 480, 270, true).screen,
  'frame only': { x: 0, y: 0, w: 480, h: 270 },
};
const BLUR_PAD = 6; // the soft edge each baked silhouette adds around its drawn shape
const hits = (a, b) => a.x < b.x1 && a.x + a.w > b.x0 && a.y < b.y1 && a.y + a.h > b.y0;

describe('depth layers (option C, 가안)', () => {
  it('has a preset for every arena and none for an unknown key', () => {
    expect(Object.keys(DEPTH).sort()).toEqual(Object.keys(STAGE_IDS).sort());
    for (const key of Object.keys(STAGE_IDS)) expect(depthPresetFor(key)).toBe(DEPTH[key]);
    expect(depthPresetFor('nowhere')).toBeNull();
    expect(bloomsFor('nowhere')).toEqual([]);
  });

  for (const [key, preset] of Object.entries(DEPTH)) {
    for (const [screenName, screen] of Object.entries(SCREENS)) {
      it(`${key} on ${screenName}: no near silhouette reaches the fighters' middle of the frame`, () => {
        for (const piece of preset.near) {
          const box = placeNear(piece, screen);
          const soft = { x: box.x - BLUR_PAD, y: box.y - BLUR_PAD, w: box.w + 2 * BLUR_PAD, h: box.h + 2 * BLUR_PAD };
          expect(hits(soft, FIGHT_FRAME), `${piece.kind} ${JSON.stringify(box)}`).toBe(false);
          if (piece.edge === 'left') expect(box.x + box.w).toBeLessThanOrEqual(NEAR_REACH.side);
          if (piece.edge === 'right') expect(box.x).toBeGreaterThanOrEqual(480 - NEAR_REACH.side);
          if (piece.edge === 'bottom' && piece.kind !== 'stake') expect(box.y).toBeGreaterThanOrEqual(270 - NEAR_REACH.bottom);
        }
      });

      it(`${key} on ${screenName}: motes drift without ever crossing the fighters' middle`, () => {
        const motes = motesFor(key, screen);
        expect(motes).toHaveLength(preset.motes.count);
        for (const m of motes) {
          for (let t = 0; t < 120; t += 0.7) {
            const p = moteAt(m, t, preset.motes.drift, screen);
            const inside = p.x > FIGHT_FRAME.x0 && p.x < FIGHT_FRAME.x1 && p.y > FIGHT_FRAME.y0 && p.y < FIGHT_FRAME.y1;
            expect(inside, `${t}s ${JSON.stringify(p)}`).toBe(false);
            expect(p.glow).toBeGreaterThanOrEqual(0.55);
            expect(p.glow).toBeLessThanOrEqual(1);
          }
        }
      });
    }

    it(`${key}: haze peaks on the horizon and is gone above and below its band`, () => {
      const { haze } = preset;
      expect(hazeAt(haze, haze.y)).toBeCloseTo(haze.alpha);
      expect(hazeAt(haze, haze.y - haze.up)).toBe(0);
      expect(hazeAt(haze, haze.y + haze.down)).toBe(0);
      expect(hazeAt(haze, haze.y - haze.up / 2)).toBeLessThan(haze.alpha);
      expect(haze.alpha).toBeLessThanOrEqual(0.32);
    });

    it(`${key}: light comes from the painting's own lamps, soft and faint`, () => {
      const blooms = bloomsFor(key);
      expect(blooms.map(({ x, y, color }) => ({ x, y, color })))
        .toEqual(BACKDROP_LIGHTS[key].map(({ x, y, color }) => ({ x, y, color })));
      for (const b of blooms) expect(b.alpha).toBeLessThanOrEqual(0.34);
      for (const s of preset.shafts) {
        expect(s.alpha).toBeLessThanOrEqual(0.16);
        const q = shaftQuad(s);
        const far = Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]);
        const near = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]);
        expect(near).toBeCloseTo(s.w0);
        expect(far).toBeCloseTo(s.w1);
      }
      expect(nearInk(key)).toBeLessThan(0x303030);
    });
  }

  it('sizes every near shape it lays', () => {
    for (const preset of Object.values(DEPTH)) for (const piece of preset.near) expect(SHAPES[piece.kind]).toBeTruthy();
    expect(SIDE_REACH).toBeLessThan(FIGHT_FRAME.x0 / 2);
  });

  it('moves the near plane further than the fighters, within caps', () => {
    const rest = { z: 1.16, x: 250, y: 153 };
    expect(nearTransform(rest, rest)).toEqual({ scale: 1, x: 0, y: 0 });
    const zoomed = nearTransform({ ...rest, z: 1.3 }, rest);
    expect(zoomed.scale).toBeCloseTo(1 + (1.3 / 1.16 - 1) * NEAR_K);
    expect(nearTransform({ ...rest, z: 2 }, rest).scale).toBe(1.22);
    const panned = nearTransform({ ...rest, x: rest.x + 10 }, rest);
    expect(panned.x).toBeCloseTo(-10 * rest.z * NEAR_K);
    expect(nearTransform({ ...rest, x: rest.x + 200 }, rest).x).toBe(-40);
    const shaken = nearTransform(rest, rest, 3, -2);
    expect(shaken.x).toBeCloseTo(3 * NEAR_K);
    expect(shaken.y).toBeCloseTo(-2 * NEAR_K);
  });

  it('breathes slowly, never flickers', () => {
    for (let t = 0; t < 60; t += 0.25) {
      expect(breathe(t)).toBeGreaterThanOrEqual(0.78);
      expect(breathe(t)).toBeLessThanOrEqual(1);
      expect(Math.abs(breathe(t + 1 / 60) - breathe(t))).toBeLessThan(0.01);
    }
  });

  it('wires the stage and the ?depth=0 QA hook', () => {
    const app = readFileSync('src/melee/ui/App.jsx', 'utf8');
    expect(app).toMatch(/depthLayers: params\.get\('depth'\) !== '0'/);
    const stage = readFileSync('src/melee/stage/stage.js', 'utf8');
    expect(stage).toMatch(/depthLayers = true/);
    expect(stage).toMatch(/DepthLayers\.for\(backdropKey, \{[^}]*enabled: this\.depthOn/);
    // the near plane sits over the foreground framing and under the screen layers (dim, vignette, impact frame)
    expect(stage).toMatch(/addChildAt\(this\.depth\.near, this\.root\.getChildIndex\(this\.parallax\.front\) \+ 1\)/);
    expect(stage.indexOf('this.depth.near')).toBeLessThan(stage.indexOf('this.root.addChild(this.screen)'));
  });
});

it('앞 소품은 반투명한 칸 없이 도트로 잘리고 장면 쪽만 밝다', () => {
  const w = 5, h = 3, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (const [x, a] of [[0, 90], [1, 255], [2, 255], [3, 160]]) px[(y * w + x) * 4 + 3] = a;
  pixelSilhouette(px, w, h, { ink: 0x101010, lit: 0xffffff });
  const at = (x, y) => [...px.slice((y * w + x) * 4, (y * w + x) * 4 + 4)];
  for (let i = 3; i < px.length; i += 4) expect([0, 255]).toContain(px[i]);
  expect(at(0, 1)[3]).toBe(0);
  expect(at(3, 1)[0]).toBeGreaterThan(at(1, 1)[0]);
});
