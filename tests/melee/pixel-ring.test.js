import { expect, it } from 'vitest';
import { ringCells } from '../../src/melee/ui/pixel-ring.js';

it('패링 고리는 끊기지 않고 좌우 위아래가 같다', () => {
  for (const r of [11, 11.5, 20, 33.5, 37.4]) {
    const cells = ringCells(r, 2), has = new Set(cells.map(String));
    for (const [x, y] of cells) { expect(has.has(String([-x, y]))).toBe(true); expect(has.has(String([y, x]))).toBe(true); }
    for (let a = 0; a < 360; a++) { // 어느 방향으로 나가도 고리를 지난다
      const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
      expect([-1, -.5, 0, .5, 1].some(d => has.has(String([Math.round(c * (r + d)) || 0, Math.round(s * (r + d)) || 0])))).toBe(true);
    }
    expect(Math.max(...cells.map(([x]) => x))).toBeLessThanOrEqual(44);
  }
});
