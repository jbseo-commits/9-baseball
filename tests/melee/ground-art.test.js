import { describe, expect, it } from 'vitest';
import { drawGround } from '../../src/melee/stage/ground-art.js';

const families = ['BELL', 'KITE', 'REEL', 'KILN', 'SCRIPT', 'GLASS', 'ROOT', 'ASH', 'TIDE', 'NAIL'];
const stamp = { travel: 'stamp', zones: [7] };

function render({ family, strength = .75, active = false, covered = false, reduced = false, pattern = stamp } = {}) {
  const layers = [];
  let pixels = [];
  const graphics = {
    rect(...r) { pixels.push(r); },
    fill(style) { layers.push({ ...style, pixels }); pixels = []; },
  };
  drawGround(graphics, 120.1, 200.2, pattern, strength, active, covered, reduced, family && family + '-B01');
  return layers;
}

describe('expedition ground effects', () => {
  it('retains the original low warning at every column and a separate evade rim', () => {
    const pattern = { travel: 'ring', zones: [6, 8] };
    const rims = layers => layers.filter(l => l.color === 0xffcc72 || l.color === 0xa2ffe7);
    const before = rims(render({ family: 'BELL', pattern, strength: .4 }));
    const late = rims(render({ family: 'BELL', pattern, strength: .99 }));
    const safe = rims(render({ family: 'BELL', pattern, covered: true }));
    expect(before.map(r => r.color)).toEqual([0xffcc72, 0xffcc72]);
    expect(safe.map(r => r.color)).toEqual([0xa2ffe7, 0xa2ffe7]);
    for (const [index, center] of [106, 134].entries()) {
      expect(before[index].pixels[8]).toEqual([center, 208, 2, 1]);
      expect(late[index].pixels).toEqual(before[index].pixels);
      expect(safe[index].pixels).toEqual(before[index].pixels);
    }
  });

  it('distinguishes all four signs without requiring a campaign enemy or motion', () => {
    const shapes = ['stamp', 'cross', 'ridge', 'ring'].map(travel =>
      render({ pattern: { ...stamp, travel }, reduced: true })[0].pixels);
    expect(new Set(shapes.map(s => JSON.stringify(s))).size).toBe(4);
  });

  it('gives all ten regions different trajectories even on an identical pattern', () => {
    const patterns = families.map(family => {
      const shape = strength => render({ family, active: true, strength })[0].pixels;
      expect(shape(1)).not.toEqual(shape(.6));
      expect(shape(.6)).toEqual(shape(.6));
      return JSON.stringify(shape(.6));
    });
    expect(new Set(patterns).size).toBe(families.length);
  });

  it('keeps the seal on the floor but lifts only the active burst above a braced actor', () => {
    const collect = () => ({
      points: [], colors: [],
      rect(x, y) { this.points.push([x, y]); },
      fill({ color }) { this.colors.push(color); },
    });
    const floor = collect(), front = collect();
    const draw = (active, reduced) => drawGround(floor, 120, 200, stamp, .6, active, false, reduced, 'NAIL-E03', front);
    draw(false, false);
    draw(true, true);
    expect(front.points).toHaveLength(0);
    const previous = floor.colors.length;
    draw(true, false);
    expect(front.colors).toEqual([0x715774, 0xffd393]);
    expect(front.points.some(([, y]) => y <= 182)).toBe(true);
    expect(floor.colors.slice(previous)).not.toContain(0xffd393);
    expect(floor.colors.at(-1)).toBe(0xfffae3);
  });

  it('skips erupting particles under reduced motion and retires them at the end', () => {
    for (const family of families) {
      const reduced = render({ active: true, strength: .2, family, reduced: true });
      expect(reduced).toHaveLength(3);
      expect(reduced.at(-1).color).toBe(0xfffae3);
      expect(render({ active: true, family, strength: .2 })).toEqual(reduced);
      for (const strength of [1, .84, .6, .34]) {
        const layers = render({ active: true, family, strength });
        expect(layers.every(l => l.alpha >= 0 && l.alpha <= 1)).toBe(true);
        const boxes = layers.flatMap(l => l.pixels);
        expect(boxes.every(b => b.every(Number.isInteger))).toBe(true);
        expect(boxes.every(([x, y, w, h]) => x >= 92 && x + w <= 148 && y >= 172 && y + h <= 210)).toBe(true);
      }
    }
  });
});
