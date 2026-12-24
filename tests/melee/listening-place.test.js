import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import map from '../../assets/melee/prologue/listening-door.json';
import { listeningDoorLayout } from '../../src/melee/art/listening-door.js';

const sheet = decodePNG(readFileSync('assets/melee/prologue/listening-door.png'));
const rgba = Buffer.from(sheet.data);

describe('the side gate she once answered', () => {
  it('keeps a solid door, five drawings of the ring and her cut-out on whole pixels', () => {
    expect([sheet.width, sheet.height]).toEqual([map.width, map.height]);
    const colors = new Set();
    for (const [name, [x, y, w, h, count]] of Object.entries(map.frames)) {
      const seen = new Set();
      for (let n = 0; n < count; n++) {
        const left = x + (w + 2) * n;
        expect(left + w).toBeLessThanOrEqual(sheet.width);
        const rows = [];
        for (let j = 0; j < h; j++) {
          const start = ((y + j) * sheet.width + left) * 4;
          const row = rgba.subarray(start, start + w * 4);
          rows.push(row);
          for (let i = 0; i < w; i++) {
            const alpha = row[i * 4 + 3];
            if (name === 'hero' ? alpha % 255 : alpha !== 255) throw Error(name + ' alpha ' + alpha);
            if (alpha) colors.add(row.readUInt32BE(i * 4));
          }
        }
        seen.add(Buffer.concat(rows).toString('hex'));
      }
      expect(seen.size).toBe(count);
    }
    expect(colors.size).toBeLessThanOrEqual(120);
  });

  it('puts the light at her face, the ring in view and no cut edge of her on screen', () => {
    for (const [width, height] of [[320, 280], [390, 530], [390, 626], [568, 154], [658, 176], [915, 249], [1280, 437]]) {
      const { w, h, scale, place: [x, y], seat: [sx, sy] } = listeningDoorLayout(width, height);
      const size = width + 'x' + height;
      expect(w * scale, size).toBeGreaterThanOrEqual(width - .01);
      expect(h * scale, size).toBeGreaterThanOrEqual(height - .01);
      expect(x <= 0 && y <= 0 && x + 640 >= w && y + 500 >= h, size).toBe(true);
      expect(sx, size).toBeLessThan(0);
      expect(sy + 249, size).toBeGreaterThanOrEqual(h);
      const [left, top, , , ] = [x + map.at.ring[0], y + map.at.ring[1]];
      const [, , rw, rh] = map.frames.ring;
      expect(left > 0 && left + rw < w && top > 0 && top + rh < h, size).toBe(true);
      // Her profile ends 206 columns in. The lit crack passes just in front of it.
      expect(x + 340 - (sx + 206), size).toBeGreaterThan(0);
      expect(x + 340 - (sx + 206), size).toBeLessThan(145);
    }
  });
});
