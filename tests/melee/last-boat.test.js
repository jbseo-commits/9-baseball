import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import map from '../../assets/melee/prologue/last-boat.json';
import { lastBoatLayout } from '../../src/melee/art/last-boat.js';

const sheet = decodePNG(readFileSync('assets/melee/prologue/last-boat.png'));
const rgba = Buffer.from(sheet.data);
const alphaAt = (x, y) => rgba[(y * sheet.width + x) * 4 + 3];

describe('the last boat', () => {
  it('holds every drawing whole, crisp and apart from its neighbour', () => {
    expect([sheet.width, sheet.height]).toEqual([map.width, map.height]);
    for (const [name, [x, y, w, h, count]] of Object.entries(map.frames)) {
      const seen = new Set();
      for (let n = 0; n < count; n++) {
        const left = name === 'tide' ? x : x + n * (w + 2);
        const top = name === 'tide' ? y + n * (h + 2) : y;
        expect(left + w).toBeLessThanOrEqual(sheet.width);
        expect(top + h).toBeLessThanOrEqual(sheet.height);
        const rows = [];
        for (let i = 0; i < h; i++) {
          const start = ((top + i) * sheet.width + left) * 4;
          rows.push(rgba.subarray(start, start + w * 4));
          expect(alphaAt(left - 1, top + i)).toBe(0);
          for (let j = 3; j < w * 4; j += 4) if (rows[i][j] !== 0 && rows[i][j] !== 255) throw new Error(name + ' is soft');
        }
        seen.add(Buffer.concat(rows).toString('hex'));
      }
      expect(seen.size, name).toBe(count);
    }
  });

  it('moves only the water, never the boat or the far shore', () => {
    const [x, y, w, h, count] = map.frames.tide;
    // The empty middle seat and the mooring post, in world coordinates.
    for (const [wx, wy] of [[345, 350], [440, 430]]) {
      for (let n = 0; n < count; n++) expect(alphaAt(x + wx, y + n * (h + 2) + wy - map.at.tide[1])).toBe(0);
    }
    expect(w).toBe(map.frames.place[2]);
  });

  it.each([[320, 280], [390, 530], [390, 626], [412, 510], [568, 154], [658, 176], [915, 249], [1280, 437], [1600, 520], [320, 700]])(
    'keeps her eyes, the empty seats, the lamp and the sun path in view at %i x %i', (width, height) => {
      const { scale, w, h, place: [x, y], seat } = lastBoatLayout(width, height);
      expect(scale).toBeGreaterThanOrEqual(1);
      expect(x).toBeLessThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(0);
      expect(x + 640).toBeGreaterThanOrEqual(w);
      expect(y + 500).toBeGreaterThanOrEqual(h);
      const sees = ([px, py], edge = 0) => {
        expect(px).toBeGreaterThanOrEqual(edge);
        expect(px).toBeLessThan(w - edge);
        expect(py).toBeGreaterThanOrEqual(edge);
        expect(py).toBeLessThan(h - edge);
      };
      sees([seat[0] + 146, seat[1] + 56]); // far lash
      sees([seat[0] + 205, seat[1] + 80]);
      sees([seat[0] + 185, seat[1] + 128]); // chin
      for (const [wx, wy] of [[345, 350], [405, 350], [445, 311], [343, 290]]) sees([x + wx, y + wy]);
      // Her hair may cross the bow, never the middle seat.
      expect(seat[0] + 249).toBeLessThan(x + 345);
    });
});
