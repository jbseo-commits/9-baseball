import { hex, lerp } from '../../vendor/pixelfx/core/index.js';

// A short trace of the blade edge between two registered drawings. A guard uses the steel block effect.
const bladeRed = hex('#dc5267');
const bladeEdge = hex('#ffb5ae');
export const parryAfterglow = {
  meta: { duration: .14 },
  draw(p, time, { dx, dy, hook }) {
    const fade = Math.max(0, 1 - time / .14);
    if (Math.hypot(dx, dy) < 2) return;
    let x = 0, y = 0;
    for (let i = 1; i <= 7; i++) {
      const u = i / 7 * fade;
      const bend = .32 * u * (1 - u);
      const nextX = dx * u - dy * bend;
      const nextY = dy * u + dx * bend;
      p.line(x, y, nextX, nextY, hook ? moss[1] : bladeRed, fade * (1 - .52 * u));
      if (i < 4) p.line(x, y - 1, nextX, nextY - 1, hook ? moss[2] : bladeEdge, fade * (1 - u) * .75);
      x = nextX; y = nextY;
    }
  },
};

const steel = [hex('#39576d'), hex('#8ab3cc'), hex('#def5ed')];
const gold = [hex('#ac6639'), hex('#ffc878'), hex('#ffebaa')];
// The shaft and blade share the center pixel. The sparks travel outwards on the projectile side.
export const bladeContactSpark = {
  meta: { duration: .17 },
  draw(p, t, { parry, accent }) {
    const u = Math.min(1, t / .17), alpha = (1 - u) ** 1.25;
    const colors = parry ? gold : steel;
    const rays = parry ? [[10, -9], [13, -3], [9, 3]] : [[5, -7], [7, 4]];
    const span = (accent ? 1.15 : .85) * (.58 + .62 * u);
    for (const [dx, dy] of rays) {
      const x = dx * span, y = dy * span;
      p.line(x * (.26 + .74 * u), y * (.26 + .74 * u), x, y, colors[1], alpha);
      p.px(x + 1, y, colors[0], alpha);
    }
    if (u < .38) p.line(0, 0, 2, parry ? -1 : 1, colors[2], alpha);
  },
};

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

// An earned guard carries the last arrow's light along the shield rim until the seal closes.
export const sealCharge = {
  meta: { loop: true, duration: 5 },
  draw(p, t, { dur }) {
    const u = Math.min(1, t / dur);
    const a = Math.min(1, 0.28 + 0.72 * u);
    const length = 4 + 9 * u;
    p.line(-2, -length, 1, -3, steel[1], a);
    p.line(1, -3, 0, 4, steel[2], a);
    p.px(0, -Math.round(8 * (1 - u)), steel[2], a);
  },
};

// The off-hand skims the target below the first cut. Its glint carries no second damage event.
export const returnEdge = {
  meta: { duration: 0.105 },
  draw(p, t) {
    const u = t / 0.105, a = 1 - u;
    p.line(-13 + 9 * u, 2, 0, 0, amethyst[1], a);
    p.line(0, 0, 3 + 6 * u, -3 - 3 * u, amethyst[2], a);
    p.line(1, 1, 4 + 4 * u, 2 + u, amethyst[1], a);
  },
};

// A short trail behind Liv follows three painted hook-tip sockets, dipping towards the floor before impact.
const moss = [hex('#617d42'), hex('#b3c66b'), hex('#e7edaa')];
export const reapTrail = {
  meta: { duration: 1 },
  draw(p, t, { pts, via, dur }) {
    const point = (time) => {
      const first = time < via;
      const a = pts[first ? 0 : 1], b = pts[first ? 1 : 2];
      const u = Math.max(0, Math.min(1, first ? time / via : (time - via) / (dur - via)));
      return [lerp(a.x, b.x, u), lerp(a.y, b.y, u) + (b.x - a.x) * 0.45 * u * (1 - u)];
    };
    const end = Math.min(t, dur), fade = Math.min(1, (dur + 0.075 - t) / 0.075);
    let last = point(end - 0.07);
    for (let i = 1; i <= 8; i++) {
      const next = point(end - 0.07 + 0.07 * i / 8);
      p.line(...last, ...next, moss[i < 4 ? 0 : 1], (0.16 + i * 0.065) * fade);
      if (i > 5) p.line(last[0], last[1] + 1, next[0], next[1] + 1, moss[2], 0.42 * fade);
      last = next;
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

const motionTraces = {
  ironPoint: { path: [[-45, 1], [-32, 0], [-16, 0], [4, 0]], shades: ['#5c312b', '#efad80', '#fff1d2'] },
  scarfBreak: { path: [[-7, 29], [-4, 21], [-2, 12], [0, 0]], shades: ['#54232f', '#d67263', '#ffd9bd'] },
  emberHew: { path: [[-25, -49], [-15, -34], [-8, -21], [0, 0]], shades: ['#67342d', '#e78959', '#ffe4aa'] },
  haftBrace: { path: [[-16, 9], [-9, 4], [0, 0], [12, -8]], shades: ['#583d33', '#d39d69', '#f7eecc'] },
  hookReap: { path: [[-44, -6], [-34, -2], [-19, 2], [0, 0]], shades: ['#45472a', '#b1ba73', '#f1ebc1'] },
  hookBind: { path: [[-13, 17], [-8, 8], [0, 0], [10, -5]], shades: ['#3e543b', '#9cb785', '#eff4d4'] },
};

export const doctrineEdge = {
  meta: { duration: 0.25 },
  draw(p, t, { kind }) {
    const { path, shades } = motionTraces[kind];
    const reveal = t / 0.055;
    const alpha = 1 - Math.min(1, t / 0.23);
    for (let i = 1; i < path.length; i++) {
      const amount = Math.max(0, Math.min(1, reveal * (path.length - 1) - i + 1));
      if (!amount) continue;
      const [[x0, y0], [x1, y1]] = [path[i - 1], path[i]];
      const endX = lerp(x0, x1, amount), endY = lerp(y0, y1, amount);
      shades.forEach((tone, layer) => p.line(x0, y0 + 2 - layer, endX, endY + 2 - layer, hex(tone), alpha));
    }
  },
};

const hotIron = ['#6e422b', '#e2a46b', '#ffe1ac'].map(hex);
const fractures = [
  [[0, 0], [-5, 1], [-11, 5], [-23, 4]],
  [[0, 0], [8, 2], [16, -1], [26, 2]],
  [[0, 0], [4, 7], [14, 10]],
];
const rakingSparks = [[8, -9], [16, -17], [22, -31], [29, -15]];

/** Shape the axe's contact by how its follow-through uses the edge. */
export const forgeContact = {
  meta: { duration: 0.24 },
  draw(p, t, { mode }) {
    const u = Math.min(1, t / .14);
    const alpha = (1 - Math.min(1, t / .24)) ** 1.35;
    if (mode === 'crush') {
      for (const path of fractures) {
        for (let i = 1; i < path.length; i++) {
          const [x0, y0] = path[i - 1];
          const [x1, y1] = path[i];
          p.line(x0 * u, y0 * u + 1, x1 * u, y1 * u + 1, hotIron[0], alpha);
          p.line(x0 * u, y0 * u, x1 * u, y1 * u, hotIron[1], alpha);
        }
      }
      p.line(-5, 0, 5, 0, hotIron[2], alpha);
    } else {
      p.line(0, 0, 23 * u, -22 * u, hotIron[1], alpha * .76);
      for (const [x, y] of rakingSparks) {
        const tail = Math.max(0, u - .3);
        p.line(x * tail, y * tail, x * u, y * u, hotIron[2], alpha);
      }
    }
  },
};

const turnPalette = {
  hero: ['#ba3052', '#ff9376', '#ffeac0'],
  karna: ['#b74025', '#fe9838', '#fff3b5'],
  sera: ['#656e99', '#a9ceeb', '#fff9dc'],
  ines: ['#783d76', '#df88b7', '#ffd5dc'],
  liv: ['#43796f', '#8cd3a0', '#fff2bf'],
};

// Short, receding ribbons in the rear layer. Each starts on the new edge and curls
// back to the previous drawing, never through the foreground face or nine markers.
export const turnArc = {
  meta: { duration: .125 },
  draw(p, time, { dx, dy, fighter, edge }) {
    if (Math.hypot(dx, dy) < 5) return;
    const [shadow, tone, light] = turnPalette[fighter].map(c => hex(c));
    const fade = Math.max(0, 1 - time / .125);
    const bend = edge ? -.84 : .84;
    const weight = fighter === 'karna' ? 4 : fighter === 'ines' ? 1 : 2;
    let x = 0, y = 0;
    for (let i = 1; i <= 16; i++) {
      const u = i / 16 * fade;
      const bow = u * (1 - u) * bend;
      const nx = dx * u - dy * bow, ny = dy * u + dx * bow;
      const a = fade * (1 - u);
      const width = Math.ceil(weight * a);
      for (let j = 1; j <= width; j++) p.line(x, y + j, nx, ny + j, shadow, a * .78);
      p.line(x, y, nx, ny, tone, a);
      if (i < 9) p.line(x, y - 1, nx, ny - 1, light, a);
      x = nx;
      y = ny;
    }
  },
};

// Cubic paths in native cell pixels relative to the impact, drawn from the
// trailing tip to (0,0). The second line on a cut is its inner bevel.
const sweeps = {
  redWedge: ['hero', [-48, 0, -29, 0, -9, 0, 0, 0, 6]],
  thornfieldSweep: ['liv', [-103, 19, -33, 31, 15, 19, 0, 0, 9]],
  spinningEdge: ['liv', [-94, -12, -38, -39, -14, -28, 0, 0, 9]],
  tornVeil: ['ines', [-31, 71, -1, 58, 4, 23, 0, 0, 6], [-42, 23, -14, 28, -2, 46, 4, 63, 4]],
  twinScars: ['ines', [-32, -36, -9, -25, -3, -12, 0, 0, 6], [-33, 31, -9, 20, -2, 11, 0, 0, 5]],
  hearthShatter: ['karna', [-57, -105, -1, -102, 28, -55, 0, 0, 12]],
  emberSkewer: ['karna', [-46, 28, -7, 19, -1, 12, 0, 0, 7]],
  ossuarySeal: ['sera', [-1, -73, 18, -52, 17, -25, 0, 0, 6]],
  ironGate: ['sera', [-12, -34, -3, -24, 1, -10, 0, 0, 6]],
};

function traceCut(p, curve, palette, u, scale) {
  const [ax, ay, bx, by, cx, cy, dx, dy, width] = curve;
  const [body, edge, core] = palette;
  let prev;
  const fade = (1 - u) ** .8;
  for (let i = 0; i <= 48; i++) {
    const f = i / 48, t = f + u * (1 - f) * .86, q = 1 - t;
    const sample = (a, b, c, d) => scale * (q*q*q*a + 3*q*q*t*b + 3*q*t*t*c + t*t*t*d);
    const x = sample(ax, bx, cx, dx), y = sample(ay, by, cy, dy);
    if (prev) {
      const vx = x - prev.x, vy = y - prev.y;
      const len = Math.hypot(vx, vy) || 1;
      const nx = vy / len, ny = -vx / len;
      const span = Math.ceil(width * Math.sin(f * Math.PI) * fade * scale);
      const a = Math.min(1, f * 3) * fade;
      for (let j = 0; j <= span; j++) {
        const d = j / (span || 1);
        p.line(prev.x + nx*j, prev.y + ny*j, x + nx*j, y + ny*j,
          j === 0 ? core : d < .28 ? edge : body, a * (1 - .89 * d));
      }
      if (f > .2 && f < .87) p.line(prev.x - nx*3, prev.y - ny*3, x - nx*3, y - ny*3, edge, a * .44);
    }
    prev = { x, y };
  }
}

export const masterySweep = {
  paths: sweeps,
  meta: { duration: .23 },
  draw(p, time, { move, k }) {
    const u = Math.min(1, time / .23);
    const [id, ...curves] = sweeps[move];
    const palette = turnPalette[id].map(color => hex(color));
    const [, edge, core] = palette;
    for (const [i, curve] of curves.entries()) {
      // The rear knife crosses only after the forward blade clears the first cut.
      const delay = i * .08;
      if (time >= delay) traceCut(p, curve, palette, (time - delay) / (.23 - delay), k);
    }
    const fade = (1 - u) ** 2;
    const pierce = move === 'redWedge';
    if (pierce) {
      const front = (18 + 18 * u) * k;
      for (let i = -3; i <= 3; i++) {
        p.line(-8, i, front, 0, i === 0 ? core : edge, fade * (1 - Math.abs(i) / 4));
      }
    }
    p.glow(0, 0, 19 * k, edge, fade * .82);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const dx = Math.cos(a) * (pierce ? 1.4 : 1), dy = Math.sin(a) * (pierce ? .57 : 1);
      const r = u * (18 + i * 2) * k, l = r + (i % 3 ? 5 : 13) * fade;
      p.line(r*dx, r*dy, l*dx, l*dy, i % 3 ? edge : core, 1 - u);
    }
  },
};
