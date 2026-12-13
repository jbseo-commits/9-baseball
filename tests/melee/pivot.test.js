import { aimHead, firstArrow } from '../../src/melee/stage/stage.js';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { previewFlights } from '../../src/melee/stage/body-marks.js';
import { turnArc, masterySweep } from '../../src/melee/stage/technique-fx.js';
import turns from '../../assets/melee/turns/pivot.json';

// Lossless, unfiltered RGBA. Read the shipped file rather than a second set of masks.
const png = readFileSync('assets/melee/turns/pivot.png');
const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
const pixel = (x, y) => raw.readUInt32BE(y * (640 * 4 + 1) + 1 + x * 4);

it.each(Object.keys(turns))('%s has four drawn pivots with all nine body marks on paint', id => {
  const art = FIGHTER_ART[id];
  expect(turns[id]).toHaveLength(4);
  const palette = new Set();
  const silhouettes = new Set();
  for (const [i, { at: [x, y], sockets, edges }] of turns[id].entries()) {
    const pose = 'hero-turn-' + i;
    const clip = art.clip(pose);
    expect(clip.frames[0]).toMatchObject({ x, y, i });
    expect(art.frames.find(frame => frame.key === clip.row + ':' + i).sheet).toBe('turn');
    expect(art.turnEdges[i]).toEqual(edges);
    const points = art.socketsAt(clip.row, i);
    expect(points).toHaveLength(9);
    expect(points.map(p => [p.x, p.y])).toEqual(sockets);
    expect(art.socketsStart(pose)).toEqual(points);
    expect(art.socketsFor(pose)).toEqual(points);
    for (const [a, b] of sockets) expect(pixel(x + a, y + b) & 255).toBe(255);
    let area = 0, foot = 0;
    for (let row = 0; row < 160; row++) {
      for (let col = 0; col < 160; col++) {
        const c = pixel(x + col, y + row);
        if (!c) continue;
        palette.add(c);
        area++;
        foot = row;
      }
    }
    expect(area).toBeGreaterThan(1500);
    expect(foot).toBe(143);
    silhouettes.add(area);
  }
  expect(silhouettes.size).toBe(4);
  expect(palette.size).toBeLessThanOrEqual(48);
  expect([...palette].every(c => (c & 255) === 255)).toBe(true);
});

it('follows outstanding shots beyond the first row without reordering the volley', () => {
  const intent = { shots: [1, 0, 2, 4, 3, 5, 7, 6, 8].map(zone => ({ weights: { [zone]: 1 } })) };
  const paths = previewFlights(intent, { covered: [1, 0, 2, 3] });
  expect(paths.map(p => p.zone)).toEqual([4, 5, 7]);
  expect(intent.shots).toHaveLength(9);
});

it('keeps every curve finite and registers the bright contact at the origin', () => {
  const lines = [], lights = [];
  const p = { line: (...a) => lines.push(a), glow: (...a) => lights.push(a) };
  for (const fighter of Object.keys(turns)) turnArc.draw(p, .04, { fighter, dx: -20, dy: 9, edge: 0 });
  for (const move of Object.keys(masterySweep.paths)) {
    masterySweep.draw(p, .03, { move, k: 1.2 });
    expect(lights.at(-1).slice(0, 2)).toEqual([0, 0]);
  }
  expect(lines.length).toBeGreaterThan(100);
  expect(lines.every(line => line.slice(0, 4).every(Number.isFinite))).toBe(true);
});

it('places the arrowhead by arc length even if the first shot slows on arrival', () => {
  const curve = [{ x: 90, y: 2 }, { x: 30, y: 2 }, { x: 30, y: 12 }, { x: 30, y: 12 }];
  expect(aimHead(curve, .5)).toEqual({ x: 55, y: 2, dx: -1, dy: 0 });
  expect(aimHead(curve.slice(-2), .5)).toBeNull();
});

it('marks the first shot even when it starts inside the clearance around the right leg', () => {
  const point = u => ({ x: 188.2 - 38.95 * u, y: 192.75 - 70.5 * u });
  const zones = [{ x: 178, y: 203.5 }, { x: 171.75, y: 169.75 }];
  const tip = firstArrow(point, zones, 1, .54);
  expect(tip.dx).toBeLessThan(0);
  expect(tip.dy).toBeLessThan(0);
  expect(tip.y).toBeGreaterThan(185);
  expect(firstArrow(point, zones, 2, .54)).toMatchObject(point(0));
});
