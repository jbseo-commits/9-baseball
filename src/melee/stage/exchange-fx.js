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

const tactics = {
  hero: { color: '#c23a34', core: '#f4b8a2', trails: [[[-3, 5], [4, 1], [10, -5], [20, -11]], [[2, 8], [11, 3], [17, -3]]] },
  karna: { color: '#e8702a', core: '#ffd084', trails: [[[4, 0], [9, -6], [12, -17]], [[5, 4], [15, 1], [26, -2]], [[7, 7], [15, 7], [21, 12]]] },
  sera: { color: '#e8e0cc', core: '#fff6dc', trails: [[[2, -15], [7, -10], [9, -2], [8, 7], [3, 15]], [[8, -13], [13, -8], [15, -2], [14, 6], [10, 12]]] },
  ines: { color: '#8a4a8c', core: '#e4a6cb', trails: [[[1, -9], [7, -2], [12, 2], [22, 6]], [[2, 8], [8, 3], [13, -1], [20, -9]]] },
  liv: { color: '#6a9a4a', core: '#c6da8b', trails: [[[-2, 5], [7, 2], [15, -4], [22, -4], [25, -9]], [[10, 0], [14, 5], [19, 6]], [[16, -4], [18, -11], [22, -13]]] },
};
for (const art of Object.values(tactics)) {
  art.color = hex(art.color);
  art.core = hex(art.core);
}

const tacticInk = hex('#1a1218');

export const draftContact = {
  meta: { duration: 0.24 },
  draw(p, t, { fighter }) {
    const art = tactics[fighter];
    if (!art) return;
    const u = t / 0.24;
    const spread = 0.7 + 0.45 * u;
    for (const trail of art.trails) {
      const pixels = trail.map(([x, y]) => [Math.round(x * spread), Math.round(y * spread)]);
      if (u < 0.67) {
        p.polyline(pixels.map(([x, y]) => [x + 1, y + 1]), tacticInk);
        p.polyline(pixels, art.color);
        if (u < 0.34) p.px(...pixels[0], art.core);
      } else {
        p.px(...pixels.at(-1), art.color);
      }
    }
  },
};

const sword = hex('#ff3c52'), hook = hex('#31f7b4'), flare = hex('#fff8cb');

// The hot edge is already crossing the tip on contact. A ribbon follows
// the hand from below or above, then breaks apart beyond the enemy.
function returnArc(p, t, ink, swing, strong) {
  const extent = strong ? 1 : .78;
  const u = Math.min(1, t / .26);
  const fade = 1 - u * u, open = 1 - (1 - Math.min(1, t / .135)) ** 3;
  const dir = swing === 'rise' ? -1 : 1;
  const reach = extent * (43 + 62 * open);
  p.glowLine(-reach * .67, 0, reach, 0, 5 * fade, ink, .84 * fade);
  p.tri(-reach * .7, 0, 3, -3 * fade, reach, 0, ink, fade);
  p.line(-reach * .55, 0, reach, 0, flare, fade);
  p.glow(0, 0, 17 * extent, flare, 1 - u);
  if (!swing) return;
  // A tapered crescent with the leading edge at (0,0) on its first frame.
  const head = .5 + .5 * open;
  const tail = .94 * u * u;
  let prev;
  for (let i = 0; i <= 18; i++) {
    const f = i / 18, a = (tail + (head - tail) * f - .5) * 2.54;
    const dx = Math.cos(a), dy = Math.sin(a);
    const x = (dx - 1) * 97 * extent + dy * 26;
    const y = dir * dy * 74 * extent;
    const width = Math.sin(f * Math.PI) * (ink === hook ? 8 : 11) * fade;
    const inner = x - dx * width, bottom = y - dir * dy * width;
    if (prev) {
      const [x0,y0,x1,y1] = prev;
      p.tri(x0,y0,x1,y1,x,y,ink,.79 * fade);
      p.tri(x1,y1,inner,bottom,x,y,ink,.79 * fade);
      p.line(x0,y0,x,y,flare,fade);
      if (ink === hook) p.line(x0+6,y0,x+6,y,ink,fade);
      if (i % 3 === 0) p.glow(x,y,6,ink,.7 * fade);
    }
    prev = [x,y,inner,bottom];
  }
}

export const exchangeEdge = {
  meta: { duration: 0.3 },
  draw(p, t, { style, fighter, intensity, heavy, last, rising, swing, precise }) {
    if (fighter === 'hero' || fighter === 'liv') {
      returnArc(p, t, fighter === 'liv' ? hook : sword, swing, last || precise || heavy);
      if (swing) return;
    }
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
