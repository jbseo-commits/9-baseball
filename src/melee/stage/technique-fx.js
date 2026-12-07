import { hex, lerp } from '../../vendor/pixelfx/core/index.js';

const steel = [hex('#39576d'), hex('#8ab3cc'), hex('#def5ed')];
const amethyst = [hex('#503767'), hex('#9c73b8'), hex('#f6d8fa')];
// The pixel painter places each effect at its world anchor. Draw in local pixels.
const shieldRim = [[-6, -21], [6, -23], [14, -16], [15, -3], [11, 10], [3, 20], [-5, 22]];

/** A steel rim blooms at the painted shield face and dissipates along the direction of the push. */
export const shieldGuard = {
  meta: { duration: 0.38 },
  draw(p, t, { drive }) {
    const u = Math.min(1, t / 0.38);
    const bright = (1 - u) ** 1.5;
    const size = (drive ? 0.88 : 0.7) + u * (drive ? 0.8 : 0.48);
    const lead = drive ? u * 16 : 0;
    for (let i = 1; i < shieldRim.length; i++) {
      const [ax, ay] = shieldRim[i - 1];
      const [bx, by] = shieldRim[i];
      p.line(ax * size + lead, ay * size, bx * size + lead, by * size, steel[2], bright);
      p.line((ax + 2) * size + lead, ay * size, (bx + 2) * size + lead, by * size, steel[1], bright * 0.7);
    }
    for (const [dx, dy] of [[7, -18], [13, -7], [15, 2], [8, 13], [0, 20]]) {
      const a = dx + lead + 14 * u;
      const b = dy * size;
      p.line(a, b, a + 5 + 6 * u, b - 2 + dy * 0.08, steel[1], bright * 0.8);
    }
  },
};

export const shieldFooting = {
  meta: { duration: 0.33 },
  draw(p, t) {
    const u = Math.min(1, t / 0.33);
    const a = (1 - u) ** 1.4;
    for (const side of [-1, 1]) {
      const edge = side * (10 + 29 * u);
      p.line(edge - 8, 1, edge + 8, 1, steel[1], a);
      p.line(edge - 5, 4, edge + 4, 3, steel[0], a);
    }
  },
};

const bladePath = [[-36, 17], [-26, 13], [-14, 7], [-1, -2], [12, -11], [26, -17]];

/** One edge of the cross. Wind-up and impact are driven by separate timeline cues. */
export const daggerEdge = {
  meta: { duration: 0.26 },
  draw(p, t, { direction, strong, anchored }) {
    const u = Math.min(1, t / 0.085);
    const a = Math.min(1, (0.26 - t) / 0.17);
    const size = anchored ? (strong ? 0.68 : 0.52) : strong ? 1.1 : 0.8;
    const [endX, endY] = anchored ? bladePath.at(-1) : [0, 0];
    for (let i = 1; i < bladePath.length; i++) {
      const step = Math.max(0, Math.min(1, u * (bladePath.length - 1) - i + 1));
      if (!step) break;
      const [ax, ay] = bladePath[i - 1];
      const [bx, by] = bladePath[i];
      const x0 = (ax - endX) * size;
      const y0 = (ay - endY) * direction * size;
      const x1 = (lerp(ax, bx, step) - endX) * size;
      const y1 = (lerp(ay, by, step) - endY) * direction * size;
      p.line(x0, y0 + 2, x1, y1 + 2, amethyst[0], a);
      p.line(x0, y0 + 1, x1, y1 + 1, amethyst[1], a);
      p.line(x0, y0, x1, y1, amethyst[2], a * (strong ? 1 : 0.82));
    }
  },
};

export const shadowSkid = {
  meta: { duration: 0.36 },
  draw(p, t) {
    const u = Math.min(1, t / 0.36);
    const a = (1 - u) ** 1.5;
    for (let i = 0; i < 6; i++) {
      const end = -i * 6 - u * (15 - i);
      const height = -1 - i % 3 * 4;
      p.line(end - 12 - u * 13, height, end, height + 2, amethyst[i % 3], a);
    }
  },
};
