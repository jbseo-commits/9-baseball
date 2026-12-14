import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';

// The form exporter writes one unfiltered RGBA IDAT. Check what the runtime
// actually addresses, so renaming a shared clip cannot satisfy this test.
it.each(['hero', 'liv', 'karna', 'sera', 'ines'])('%s has seven painted weight transfers per technique', id => {
  const png = readFileSync('assets/melee/turns/forms/' + id + '.png');
  const stride = 1120 * 4 + 1;
  expect([png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]]).toEqual([1120, 640, 8, 6]);
  const data = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  expect(data.length).toBe(640 * stride);
  expect(Array.from({ length: 640 }, (_, i) => data[i * stride]).every(v => !v)).toBe(true);
  const art = FIGHTER_ART[id];
  const silhouettes = new Set(), feet = new Set(), palette = new Set();
  const motions = Object.entries(art.masteryMotion).filter(([, m]) => m.entry);
  expect(motions).toHaveLength(4);
  for (const [kind, motion] of motions) {
    expect(motion.entry).toHaveLength(7);
    for (const [i, { pose, seconds }] of motion.entry.entries()) {
      const { row, frames } = art.clip(pose);
      const { x, y, d } = frames[0];
      expect(d).toBe(seconds);
      expect(x).toBe(i * 160);
      expect(art.frames.find(f => f.key === row + ':' + i).sheet).toBe('form');
      const mark = art.posesByName[pose];
      expect(mark.kind).toBe(kind);
      expect(mark.sole[1]).toBeGreaterThanOrEqual(140);
      const body = art.socketsFor(pose).map(p => [p.x, p.y]);
      expect(body).toHaveLength(9);
      expect(new Set(body.map(p => p.join(','))).size).toBe(9);
      const pixel = (u, v) => data.readUInt32BE((y + v) * stride + 1 + (x + u) * 4);
      for (const [u, v] of [...body, ...mark.edges, mark.sole]) {
        expect(pixel(u, v) & 255, pose + ' ' + u + ',' + v).toBe(255);
      }
      const mask = Buffer.alloc(160 * 160);
      let area = 0;
      for (let j = 0; j < 160; j++) {
        for (let k = 0; k < 160; k++) {
          const c = pixel(k, j);
          if (c & 255) { mask[j * 160 + k] = 1; palette.add(c); area++; }
        }
      }
      expect(area).toBeGreaterThan(2000);
      const hash = bytes => createHash('sha256').update(bytes).digest('hex');
      silhouettes.add(hash(mask));
      feet.add(hash(mask.subarray(100 * 160)));
    }
  }
  expect(silhouettes.size).toBe(28);
  expect(feet.size).toBe(28);
  expect(palette.size).toBeLessThanOrEqual(48);
});
