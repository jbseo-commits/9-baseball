import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { masteryPose } from '../../src/melee/stage/technique-motion.js';
import { LIV_FINAL_BUILDS, finalDeckLoadout } from '../../src/melee/campaign/final-decks.js';
import motion from '../../assets/melee/liv-motion/liv.json';

const { liv, hero } = FIGHTER_ART;

// The source packer emits unfiltered, straight RGBA tiles. Check the shipped
// pixels, not just the hand-authored registration points in the manifest.
function readSheet(sheet) {
  const png = readFileSync(new URL('../../assets/melee/liv-motion/liv-' + sheet + '.png', import.meta.url));
  const width = png.readUInt32BE(16);
  const parts = [];
  for (let start = 8; start < png.length;) {
    const n = png.readUInt32BE(start);
    if (png.toString('ascii', start + 4, start + 8) === 'IDAT') parts.push(png.subarray(start + 8, start + 8 + n));
    start += 12 + n;
  }
  const data = inflateSync(Buffer.concat(parts));
  const stride = width * 4 + 1;
  expect(width).toBe(640);
  expect(data.length).toBe(stride * png.readUInt32BE(20));
  for (let y = 0; y < data.length; y += stride) if (data[y] !== 0) throw Error('Expected source PNG filter 0');
  return (i, x, y) => data.readUInt32BE((Math.floor(i / 4) * 160 + y) * stride + 1 + ((i % 4) * 160 + x) * 4);
}

describe('Liv native animation', () => {
  const combat = readSheet('combat');
  it('keeps all nine markers, both hands and the contact on opaque pixels', () => {
    const palette = new Set();
    for (const [i, cel] of motion.cells.entries()) {
      expect(cel.sockets).toHaveLength(9);
      expect(new Set(cel.sockets.map(String)).size).toBe(9);
      const marks = cel.contact ? [...cel.sockets, ...cel.grips, cel.contact] : cel.sockets;
      for (const point of marks) expect(combat(i, ...point) & 255, cel.name).toBe(255);
      if (!cel.contact) continue;
      for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) palette.add(combat(i, x, y));
    }
    palette.delete(0);
    expect([...palette].every((rgba) => (rgba & 255) === 255)).toBe(true);
    expect(palette.size).toBeLessThanOrEqual(48);
  });

  it.each(['doctrine', 'mastery'])('ships exactly the registered %s drawings in card and stage order', (sheet) => {
    const read = readSheet(sheet);
    for (const [i, index] of motion[sheet].entries()) {
      for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
        if (read(i, x, y) !== combat(index, x, y)) throw Error([sheet, i, index, x, y].join('/'));
      }
    }
  });

  it('uses a different catch for each direction and a consistent actor before and after', () => {
    for (const art of [hero, liv]) {
      expect(new Set(art.liveDefense.map((move) => move.contact)).size).toBe(9);
      for (const [zone, move] of art.liveDefense.entries()) {
        for (const pose of [move.prepare, move.contact, move.recover]) expect(art.known(pose)).toBe(true);
        expect(art.contactMarks[move.contact]).toEqual(art.wards[zone].contact);
        expect(art.clip(move.contact)).toMatchObject({ row: 'wards', frames: [{ i: zone }] });
      }
    }
    expect(hero.clip('hero-idle-a').row).toBe('idle');
    expect(hero.clip('hero-hit-low').row).toBe('hurt_low');
    expect(liv.liveDefense).not.toEqual(hero.liveDefense);
    expect(liv.wards.map((w) => w.rear)).toEqual([true, false, false, true, false, false, true, false, false]);
  });

  it('enters all four paths low after the turn, tracks the nine zones and returns to the same idle', () => {
    const paths = LIV_FINAL_BUILDS.map((_, i) => finalDeckLoadout('liv', i).runMods.tech);
    expect(paths.map((t) => t.capstone.mode)).toEqual(['crush', 'rip', 'guard', 'retreat']);
    for (const { signature, capstone } of paths) {
      const key = signature + '-' + capstone.mode;
      const steps = liv.masteryMotion[key].beats.map(([j]) => masteryPose(key, j));
      expect(steps).toHaveLength(6);
      const indices = steps.map((pose) => {
        const { row, frames: [f] } = liv.clip(pose);
        const index = motion.mastery[(f.y * 4 + f.x) / 160];
        const points = liv.socketsAt(row, f.i);
        expect(points).toEqual(liv.socketsStart(pose));
        expect(points.map(({ x, y }) => [x, y])).toEqual(motion.cells[index].sockets);
        expect(liv.doctrineContacts[pose]).toEqual(motion.cells[index].contact);
        return index;
      });
      expect(indices[0]).toBe(({ crush: 33, rip: 39, guard: 28, retreat: 33 })[capstone.mode]);
      expect(indices.at(-1)).toBe(0);
      expect(new Set(indices).size).toBe(6);
    }
  });

  it.each(Object.values(FIGHTER_ART))('keeps $id technique sockets available on the rendered frame', (art) => {
    const positions = new Set();
    for (const { key } of art.frames.filter((f) => f.sheet)) {
      const [row, index] = key.split(':');
      const body = art.socketsAt(row, Number(index));
      expect(body).toHaveLength(9);
      positions.add(JSON.stringify(body));
    }
    if (art.id === 'hero' || art.id === 'liv') expect(positions.size).toBeGreaterThan(12);
  });
});
