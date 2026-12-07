import { hex, lerp } from '../../vendor/pixelfx/core/index.js';

const paths = {
  hero: { motion: [1, 0.045, 0.025], brace: [1, 1, 1], colors: ['#55899a', '#a5dce8', '#f5fdff'],
    edges: [[[-36, 18], [-15, 9], [8, -5], [28, -22]]] },
  karna: { motion: [1.07, 0.065, 0.06], brace: [0.84, 1.25, 1.32], colors: ['#a45a38', '#e9a763', '#ffeecc'],
    edges: [[[-41, -14], [-21, -24], [3, -21], [24, -7], [29, 9], [18, 20]]] },
  sera: { motion: [0.78, 0.075, 0.075], brace: [0.74, 0.78, 1.42], colors: ['#456b85', '#9cccdf', '#f2f7ef'],
    edges: [[[-20, -20], [-5, -17], [3, -8], [4, 7], [-4, 19], [-13, 24]]] },
  ines: { motion: [1.09, 0.062, 0.05], brace: [1.28, 1.29, 0.82], colors: ['#715289', '#c398d5', '#faeaff'],
    edges: [[[-26, 13], [-10, 6], [7, -3], [21, -17]], [[-20, -17], [-6, -7], [11, 6], [22, 12]]] },
  liv: { motion: [0.91, 0.024, 0.032], brace: [1.14, 0.79, 1.12], colors: ['#4c8d75', '#89c8a6', '#e0ffea'],
    edges: [[[-50, 6], [-28, 4], [-2, 0], [24, -6], [41, -14], [44, -20]]] },
};
for (const path of Object.values(paths)) path.colors = path.colors.map(hex);
export const exchangeStyle = (id) => paths[id] ?? paths.hero;

const steel = ['#47758b', '#b4d7e0', '#f5fbfb'].map(hex);
const gold = ['#a46835', '#ffd27b', '#fff6d8'].map(hex);

export const wardClash = {
  meta: { duration: 0.26 },
  draw(p, t, { intensity, precise, parry, linked, rhythm }) {
    const u = t / (rhythm === 'quick' ? 0.13 : 0.26);
    if (u >= 1) return;
    const heat = parry ? gold : steel;
    const span = 8 + intensity * 4 + (rhythm === 'quick' ? 7 : 14) * u;
    const alpha = (1 - u) ** 1.55;
    // Fan away from the contact point. The short strokes leave the weapon and projectile readable.
    const rays = precise ? 7 : 3 + intensity;
    for (let i = 0; i < rays; i++) {
      const angle = (i - (rays - 1) / 2) * 0.43;
      const x = Math.cos(angle) * span, y = Math.sin(angle) * span;
      p.line(x * u * 0.83, y * u * 0.83, x, y, heat[i % 3], alpha);
      if (linked) p.px(x + 4, y * 1.16, heat[2], alpha * 0.82);
    }
  },
};

export const exchangeEdge = {
  meta: { duration: 0.3 },
  draw(p, t, { style, intensity, heavy, last, rising }) {
    const reach = 0.7 + intensity * 0.09 + (last ? 0.14 : 0) + (heavy ? 0.13 : 0);
    const opacity = Math.min(1, (0.3 - t) / 0.21);
    const [outer, color, glint] = style.colors;
    const direction = rising ? 1 : -1;
    style.edges.forEach((edge, index) => {
      const span = edge.length - 1;
      const head = Math.min(span, Math.max(0, t - index * 0.025) * span / 0.095);
      for (let i = 0; i < head; i++) {
        const [x0, y0] = edge[i];
        const [x1, y1] = edge[i + 1];
        const x = x0 * reach, y = y0 * reach * direction;
        const endX = lerp(x0, x1, Math.min(1, head - i)) * reach;
        const endY = lerp(y0, y1, Math.min(1, head - i)) * reach * direction;
        p.line(x, y + 3, endX, endY + 3, outer, opacity);
        p.line(x, y + 1, endX, endY + 1, color, opacity);
        p.line(x, y, endX, endY, glint, opacity * 0.88);
      }
    });
  },
};
