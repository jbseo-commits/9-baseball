import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';

describe('native gate extensions', () => {
  it.each([
    ['canopy', 384, 332], ['stone', 384, 332], ['bell', 120, 100],
    ['west', 138, 270], ['east', 138, 270],
  ])('uses flat ink and full edge coverage for %s', (part, w, h) => {
    const pic = decodePNG(readFileSync('assets/melee/prologue/vault-' + part + '.png'));
    expect([pic.width, pic.height]).toEqual([w, h]);
    const rgba = Buffer.from(pic.data);
    const colours = new Set(), alphas = new Set();
    for (let i = 0; i < rgba.length; i += 4) {
      colours.add(rgba.readUInt32BE(i));
      alphas.add(rgba[i + 3]);
    }
    expect(colours.size).toBeLessThanOrEqual(32);
    expect(colours.size).toBeGreaterThan(15);
    expect(alphas).toEqual(part === 'bell' ? new Set([0, 255]) : new Set([255]));
  });
});
