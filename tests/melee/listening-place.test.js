import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import map from '../../assets/melee/prologue/listening-place.json';
import { recallLayout } from '../../src/melee/art/listening-place.js';

const sheet = decodePNG(readFileSync('assets/melee/prologue/listening-place.png'));
const rgba = Buffer.from(sheet.data);

describe('one continuous place for each answer', () => {
  it('keeps native artwork inside its own cell with a transparent gutter', () => {
    expect([sheet.width, sheet.height]).toEqual([map.width, map.height]);
    for (const [name, [x, y, w, h, count]] of Object.entries(map.frames)) {
      const seen = new Set();
      for (let frame = 0; frame < count; frame++) {
        const left = x + (w + 2) * frame;
        expect(left + w).toBeLessThan(sheet.width);
        expect(y + h).toBeLessThan(sheet.height);
        const colors = new Set();
        const rows = [];
        let gap = 0;
        for (let i = 0; i < h; i++) {
          const start = ((y + i) * sheet.width + left) * 4;
          const row = rgba.subarray(start, start + w * 4);
          rows.push(row);
          gap += rgba[start - 1] + rgba[start + w * 4 + 3];
          for (let j = 0; j < w; j++) if (row[j * 4 + 3]) colors.add(row.readUInt32BE(j * 4));
        }
        expect(gap).toBe(0);
        expect(colors.size).toBeLessThanOrEqual(48);
        expect([...colors].every(c => c !== 255 && (c & 255) === 255)).toBe(true);
        seen.add(Buffer.concat(rows).toString('hex'));
      }
      expect(seen.size).toBe(['jetty', 'wall', 'water'].includes(name) ? 1 : 6);
    }
  });

  it('keeps the eye on the same side, the oar in the water and the ring on its fastening', () => {
    for (const [width, height] of [[320, 280], [390, 530], [390, 626], [568, 154], [658, 176], [915, 249], [1280, 437]]) {
      const { w, h, listener, wall, ring, hand, water, empty } = recallLayout(width, height);
      expect(ring[0] + 37).toBe(wall[0] + 286);
      expect(hand[0] + 149).toBe(wall[0] + 232);
      expect(listener[0] + 128).toBeLessThan(empty[0] + 12);
      expect(empty[1] + 56).toBeGreaterThan(water[1] + 218);
      expect(empty[1] + 73).toBeLessThan(h);
      for (const [x, y] of [wall, water]) {
        expect(x).toBeLessThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(0);
        expect(x + 640).toBeGreaterThanOrEqual(w);
        expect(y + 420).toBeGreaterThanOrEqual(h);
      }
    }
  });
});
