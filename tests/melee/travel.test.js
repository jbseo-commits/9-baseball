import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
import { wakingArt } from '../../src/melee/stage/prologue/direction.js';
import travel from '../../assets/melee/travel/body.json';
import liv from '../../assets/melee/liv-motion/liv.json';
import marks from '../../assets/melee/turns/contacts.json';

function sheet(file) {
  const png = readFileSync('assets/melee/' + file + '.png');
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  const stride = 1 + width * 4;
  const data = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  expect(data.length).toBe(stride * height);
  expect(Array.from({ length: height }, (_, y) => data[y * stride]).every(v => v === 0)).toBe(true);
  return (n, x, y) => data.readUInt32BE((y + 160 * Math.floor(n * 160 / width)) * stride + 1 + 4 * (x + (160 * n) % width));
}

it.each(Object.keys(FIGHTER_ART))('%s carries 9 marks through takeoff, landing, salute and recovery', id => {
  const art = FIGHTER_ART[id], pixel = sheet('travel/' + id);
  expect(art.travelUrl).toBeTruthy();
  const colors = new Set();
  for (const [i, cel] of travel[id].entries()) {
    expect(art.frames.find(f => f.key === 'travel:' + i)).toMatchObject({
      sheet: 'travel', x: 160 * (i % 3), y: 160 * Math.floor(i / 3),
    });
    const points = art.socketsAt('travel', i);
    expect(new Set(points.map(({ x, y }) => x + ',' + y)).size).toBe(9);
    for (const { x, y } of points) expect(pixel(i, x, y) & 255).toBe(255);
    let floor = 0;
    for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
      const c = pixel(i, x, y);
      if (!c) continue;
      colors.add(c);
      floor = y;
    }
    expect(floor).toBe(i === 1 ? 138 : 143);
    expect(cel.bbox[3]).toBe(floor + 1);
  }
  expect(colors.size).toBeLessThanOrEqual(48);
  const clock = new ClipClock(art);
  expect(clock.set('hero-dash', 0)).toBe('travel:0');
  expect(clock.tick(.15)).toBe('travel:1');
  expect(clock.tick(.35)).toBe('travel:2');
  expect(art.clip('hero-dash').total).toBe(.38);
  clock.set('hero-land', .38);
  expect(clock.tick(.48)).toBe('travel:6');
  expect(art.socketsFor('hero-land')).toEqual(art.socketsStart('hero-ready'));
  clock.tick(.6);
  expect(clock.pose).toBe('hero-ready');
  clock.set('hero-victory', 1);
  expect(clock.tick(1.15)).toBe('travel:3');
  expect(clock.tick(1.35)).toBe('travel:4');
  expect(wakingArt(art).clip('hero-rise').frames[0].i).toBe(5);
  clock.set('hero-down', 2);
  expect(clock.settle(2)).toBe('travel:5');
});

it('Liv returns to the same grip, sole and visible drawing across the combat, doctrine and mastery atlases', () => {
  const first = liv.cells[0], ready = sheet('portraits/liv-ready');
  expect(first.sockets).toEqual(FIGHTER_ART.liv.socketsStart('hero-ready').map(({ x, y }) => [x, y]));
  const expected = Array.from({ length: 25600 }, (_, i) => ready(0, i % 160, Math.floor(i / 160)));
  for (const name of ['combat', 'doctrine', 'mastery']) {
    const at = sheet('liv-motion/liv-' + name);
    const mapping = name === 'combat' ? [0] : liv[name];
    mapping.forEach((cell, slot) => {
      if (cell !== 0) return;
      const mark = name === 'mastery' && marks.liv.mastery[slot];
      if (mark) expect(mark.edges[0]).toEqual(first.tip);
      for (const [x, y] of [...first.grips, first.contact, first.tip, ...(mark ? [mark.sole] : [])]) {
        expect(at(slot, x, y) & 255).toBe(255);
      }
      expect(expected.every((c, i) => c === at(slot, i % 160, Math.floor(i / 160)))).toBe(true);
    });
  }
});
