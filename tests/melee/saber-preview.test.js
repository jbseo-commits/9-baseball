import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import watch from '../../assets/melee/black-saber/saber-watch.json';
import { drawRift } from '../../src/melee/ui/refusal-rift.js';

const size = name => {
  const png = readFileSync('assets/melee/black-saber/' + name + '.png');
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

describe('Saber artwork preview', () => {
  it('reads the entire idle sheet once per loop and holds the grip and ground', () => {
    expect(size('saber-watch')).toEqual([watch.width, watch.height]);
    expect(watch.anchor).toEqual([80, 144]);
    expect(watch.frames).toHaveLength(24);
    expect(watch.frames.reduce((t, f) => t + f.durationMs, 0)).toBe(watch.durationMs);
    watch.frames.forEach((frame, index) => {
      expect(frame.rect).toEqual([index * 160, 0, 160, 160]);
      expect(frame.bounds[3]).toBe(watch.anchor[1]);
      expect(frame.grip).toEqual([59, 103]);
    });
    expect(size('saber-defy')).toEqual([400, 198]);
  });
  it('uses different glint positions for the original and preview portraits', () => {
    for (const [face, x, y] of [['hero-saber', 236, 74], ['hero-scorn', 249, 67]]) {
      const calls = [];
      const ctx = { clearRect() {}, drawImage() {}, fillRect(...args) { calls.push(args); } };
      drawRift(ctx, { image: { naturalWidth: 400, complete: true }, face, first: true, reason: 'scorn' }, 2);
      expect(calls).toContainEqual([x - 8, y, 16, 1]);
    }
  });
});
