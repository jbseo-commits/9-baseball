import { expect, it } from 'vitest';
import { drawGuidon, drawStandard, hangingLinks, silkPath, standardFold } from '../../src/melee/stage/court-cloth.js';
import { flock, poppies, relic } from '../../src/melee/stage/roadside.js';

it('pins both rails and leaves room for the moving hems and their shadows', () => {
  for (const [draw, x, y, w, h, cut] of [
    [drawStandard, 423, 10, 61, 126, 31], [drawGuidon, 0, 0, 40, 70, 8],
  ]) {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    const heads = new Set(), hems = new Set();
    for (let frame = 0; frame < 144; frame++) {
      const rail = [];
      let end = -Infinity;
      draw({
        fillRect(a, b, width, height) {
          if (b < cut) rail.push([a, b]);
          left = Math.min(left, a);
          right = Math.max(right, a + width);
          top = Math.min(top, b);
          bottom = Math.max(bottom, b + height);
          if (b > cut + 44) end = Math.max(end, a);
        },
      }, frame / 12);
      heads.add(JSON.stringify(rail));
      hems.add(end);
    }
    expect(heads.size).toBe(1);
    expect(hems.size).toBeGreaterThan(5);
    expect(left).toBeGreaterThanOrEqual(x);
    expect(right).toBeLessThanOrEqual(x + w);
    expect(top).toBeGreaterThanOrEqual(y);
    expect(bottom).toBeLessThanOrEqual(y + h);
  }
});

it('keeps chain pitch and both tie lengths fixed and gives metal a smaller swing than cloth', () => {
  let error = 0, shortest = Infinity, longest = -Infinity;
  const tips = [], edges = [];
  for (let i = 0; i < 144; i++) {
    const t = i / 12, chain = hangingLinks(t);
    expect(chain[0]).toEqual({ x: 73, y: -6 });
    tips.push(chain.at(-1).x);
    edges.push(standardFold(t, 95).x);
    const ribbons = [true, false].map(loose => silkPath(t, loose, chain[0]));
    for (const path of [chain, ...ribbons]) {
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1], b = path[j];
        const distance = Math.hypot(b.x - a.x, b.y - a.y);
        error = Math.max(error, Math.abs(distance - (path === chain ? 9.4 : 1)));
        shortest = Math.min(shortest, b.x);
        longest = Math.max(longest, b.x);
      }
    }
  }
  expect(error).toBeLessThan(1e-10);
  expect(shortest).toBeGreaterThan(0);
  expect(longest).toBeLessThan(91);
  const span = a => Math.max(...a) - Math.min(...a);
  expect(span(tips)).toBeGreaterThan(4);
  expect(span(tips)).toBeLessThan(span(edges));
});

it('carries the four red pixels at the bottom of the tall poppy with its head', () => {
  const cleared = [], moved = [];
  poppies({
    fillRect() {},
    clearRect(...args) { cleared.push(args); },
    drawImage(art, x, y, w, h, dx, dy) {
      if (w < 120 && (dx !== x - 360 || dy !== y - 177)) moved.push([x - 360, y - 177, w, h]);
    },
  }, 'art', 0);
  for (const x of [62, 63, 64, 65]) {
    const covers = ([a, b, w, h]) => a <= x && x < a + w && b <= 40 && 40 < b + h;
    expect(cleared.some(covers) && moved.some(covers)).toBe(true);
  }
});

it('animates the flowers, sword ties and flock independently of update order and leaves the base art in place', () => {
  const trace = (draw, t) => {
    const points = [];
    const record = (...args) => points.push(args);
    draw({ fillRect: record, clearRect: record, drawImage: record }, 'art', t);
    return points;
  };
  for (const draw of [poppies, relic, flock]) {
    const first = trace(draw, 0);
    const next = trace(draw, 1.3);
    expect(next[0]).toEqual(first[0]);
    expect(next).not.toEqual(first);
    expect(trace(draw, 0)).toEqual(first);
  }
});
