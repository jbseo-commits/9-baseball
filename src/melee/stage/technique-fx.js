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

const reapColours = ['#8a5a1c', '#ffc65a', '#fff2bf'].map(c => hex(c));
const edgeColours = Object.fromEntries(Object.entries(turnPalette).map(([id, tones]) => [id, tones.map(c => hex(c))]));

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
  pitchBlackPierce: ['hero', [-56, 0, -31, 0, -11, 0, 0, 0, 7]],
  vigilLockdown: ['hero', [-24, 42, 6, 33, 12, 7, 0, 0, 6]],
  bloodlessStep: ['hero', [-43, 15, -26, 17, -12, 9, 0, 0, 5]],
  unbreakableBrace: ['karna', [-10, -46, 6, -30, 8, -16, 0, 0, 6]],
  ashBraceOrbit: ['karna', [-69, -7, -44, -28, -5, -21, 0, 0, 8]],
  whiteGapBulwark: ['sera', [-3, -27, 8, -26, 9, -7, 0, 0, 5], [-5, 35, 9, 21, 8, 4, 0, 0, 5]],
  openGatePursuit: ['sera', [-23, -46, -2, -43, 9, -12, 0, 0, 8]],
  axisKnot: ['liv', [-29, 18, -23, -3, -10, -6, 0, 0, 6]],
  brokenLatch: ['liv', [11, 59, 22, 29, 13, 11, 0, 0, 7]],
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

// A step has two beats, a brief push on the loaded sole and a longer skid
// on the landing foot. Both stay in world space while the actor moves.
export const strideWake = {
  direction: { bloodlessStep: 1, openGatePursuit: 1, brokenLatch: -1 },
  meta: { duration: .245 },
  draw(p, time, { move, k, lead }) {
    const u = Math.min(1, time / (lead ? .085 : .245));
    if (u >= 1) return;
    const sign = strideWake.direction[move];
    const [shade, tone, hot] = edgeColours[sweeps[move][0]];
    const length = k * (lead ? 13 : move === 'openGatePursuit' ? 24 : 31);
    const fade = (1 - u) ** 1.15;
    const heel = -sign * length * (.38 + .62 * u);
    const toe = sign * k * (lead ? 0 : 5 + 12 * (1 - (1 - u) ** 3));
    p.line(heel, 2, toe, 1, shade, fade);
    p.line(heel * .78, 1, toe, 1, tone, fade);
    p.line(toe * .58, 0, toe, 0, hot, fade);
    p.glow(toe, 0, (lead ? 5 : 9) * k, tone, fade * .56);
    for (let i = 0; i < (lead ? 2 : 4); i++) {
      const x = heel * (.43 + .22 * i);
      const y = -(2 + i % 3 * 2) * k * 4 * u * (1 - u);
      p.line(x, y, x - sign * (i + 2) * k, y - 1, i === 2 ? hot : tone, fade);
    }
  },
};

// The original large impact star would read as damage in empty space.
// Use short strokes under the moving edge or two turns of a binding knot.
function drawUtilityEdge(p, time, move, k, palette) {
  const u = Math.min(1, time / .145);
  if (u >= 1) return;
  const fade = (1 - u) ** .82;
  const [shade, tone, hot] = palette;
  if (move === 'axisKnot') {
    const r = k * (8 - 3 * u);
    for (const sign of [-1, 1]) {
      let x = 0, y = 0;
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * (i * .051 + u * .85);
        const nx = sign * Math.cos(a) * r, ny = sign * Math.sin(a) * r * .84;
        if (i) p.line(x, y, nx, ny, i > 13 ? hot : tone, fade);
        x = nx; y = ny;
      }
    }
    p.glow(0, 0, 7 * k, tone, .18 * fade);
    return;
  }
  const sign = strideWake.direction[move];
  const shield = move === 'openGatePursuit';
  for (let i = 0; i < 3; i++) {
    const x = -sign * k * (i * 3 + u * 7);
    const y = k * i * (shield ? 6 : 3);
    const tail = x - sign * k * (15 - 4 * i) * (1 - u);
    p.line(x, y, tail, y + k, i === 2 ? shade : tone, fade);
  }
}

export const masterySweep = {
  paths: sweeps,
  meta: { duration: .23 },
  draw(p, time, { move, k, traced, direction = 0, utility }) {
    const u = Math.min(1, time / .23);
    const [id, ...curves] = sweeps[move];
    const palette = edgeColours[id];
    if (utility) return drawUtilityEdge(p, time, move, k, palette);
    const [, edge, core] = palette;
    for (const [i, curve] of curves.entries()) {
      if (traced) break; // A live ribbon already connects the two visible drawings.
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
    // A shield's travel is often only a few pixels. Light its outward rim
    // at the front socket so even a stationary hold has a readable face.
    if (id === 'sera' && traced) {
      const hold = move === 'ossuarySeal' || move === 'whiteGapBulwark';
      const height = (hold ? 23 : 17) * k * (.62 + .38 * Math.min(1, u * 4));
      const lead = u * k * (hold ? 4 : 14);
      for (const sign of [-1, 1]) {
        let x = lead, y = 0;
        for (let i = 1; i <= 12; i++) {
          const f = i / 12;
          const nx = lead - f * f * 9 * k, ny = sign * f * height;
          p.line(x, y, nx, ny, i < 6 ? core : edge, fade * (1 - f * .6));
          p.line(x + 2, y, nx + 2, ny, edge, fade * .58);
          x = nx; y = ny;
        }
      }
    }
    p.glow(0, 0, 17 * k, edge, fade * .64);
    for (let i = 0; i < 9; i++) {
      const a = traced ? direction + (i % 2 ? 1 : -1) * (.12 + .28 * i) : i * 2.4;
      const dx = Math.cos(a) * (pierce ? 1.4 : 1), dy = Math.sin(a) * (pierce ? .57 : 1);
      const r = u * (18 + i * 2) * k, l = r + (i % 3 ? 5 : 13) * fade;
      p.line(r*dx, r*dy, l*dx, l*dy, i % 3 ? edge : core, 1 - u);
    }
  },
};

// A guard lights the part of the weapon that took the pressure. The
// glint stays on the painted edge through the stop. Only the chips escape.
export const guardGlint = {
  meta: { duration: .235 },
  draw(p, time, { ax, ay, bx, by, low, linked, hook, released }) {
    const u = Math.min(1, time / .235);
    const flash = (1 - u) ** 2;
    const color = hook ? hex('#73e7d9') : hex('#91d4ff');
    const core = hex('#f2ffff');
    if (!released) {
      const reach = Math.min(1, .44 + 3.5 * u);
      for (const [x, y] of [[ax, ay], [bx, by]]) {
        p.glowLine(0, 0, x * reach, y * reach, 5, color, .78 * flash);
        p.line(0, 0, x * reach, y * reach, core, 1 - u);
      }
      p.glow(0, 0, linked ? 21 : 16, color, flash);
    }
    for (let i = 0; i < (linked ? 6 : 4); ++i) {
      const spin = (.41 + i * 1.47) * (hook ? -1 : 1);
      const r = (i % 2 ? 35 : 23) * (1 - (1 - u) ** 2);
      const dx = Math.cos(spin), dy = low ? -Math.abs(Math.sin(spin)) : Math.sin(spin);
      const tip = r + (i % 2 ? 11 : 6) * (1 - u);
      p.line(dx * r, dy * r, dx * tip, dy * tip, i % 2 ? core : color, 1 - u);
      p.glowLine(dx * r, dy * r, dx * tip, dy * tip, 2, color, flash);
    }
  },
};

// A catch begins at the actual edge, not at the card centre. Direction
// follows the preceding catch. A card that guarded three hits draws three
// short marks, never three simultaneous copies of the same impact.
export const cardCatch = {
  meta: { duration: .245 },
  draw(p, time, { move }) {
    const { parry, precise, quick, shape, trained, linked, heavy, payoff, direction, change } = move;
    const u = Math.min(1, time / (quick && !payoff ? .115 : .245));
    if (u >= 1) return;
    const [dark, tone, light] = turnPalette[move.fighter].map(c => hex(c));
    const core = parry ? light : hex('#b0ddf1');
    const fade = (1 - u) ** 1.35;
    const double = move.payoffs?.length > 1;
    const length = (double ? 37 : payoff ? 30 : heavy ? 23 : trained ? 15 : 10) * (.72 + u);
    const grow = 1 - (1 - u) ** 3;
    const wide = shape === 'row', cross = shape === 'cross';
    const bend = direction * (wide ? .24 : .48);
    const phi = wide ? 0 : cross ? Math.PI / 2 : Math.atan2(change || -1, 1);
    for (let branch = 0; branch < (cross ? 4 : 2); branch++) {
      const angle = phi + branch * (cross ? Math.PI / 2 : Math.PI);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      let x = 0, y = 0;
      for (let j = 1; j <= 9; j++) {
        const k = j / 9;
        const r = k * length * (.6 + .4 * grow);
        const sweep = bend * (1 - k) * (parry ? 1 : .25);
        const nx = (dx - dy * sweep) * r, ny = (dy + dx * sweep) * r;
        const a = fade * (1 - .75 * k);
        if (trained || linked || payoff) p.line(x, y + 1, nx, ny + 1, dark, a);
        p.line(x, y, nx, ny, j < 4 ? core : tone, a);
        x = nx; y = ny;
      }
      if (linked || precise || payoff) p.line(x, y, x + dx * 3, y + dy * 3, light, fade);
    }
    if (double) {
      const r = 9 + grow * 12;
      for (const side of [-1, 1]) {
        p.line(side * r, 0, 0, r, light, fade);
        p.line(side * r, 0, 0, -r, light, fade);
      }
    }
    if (payoff || heavy) p.glow(0, 0, 18, tone, fade * .64);
  },
};

// A shallow ellipse on the ground breaks into class-coloured flecks as the
// fighter pushes off. Shield work holds the front rim, a retreat trails away.
export const footTurn = {
  meta: { duration: .37 },
  draw(p, time, { fighter, mode, charged }) {
    const u = Math.min(1, time / .37), fade = (1 - u) ** 1.2;
    const [shade, color, hot] = turnPalette[fighter].map(c => hex(c));
    const radius = (charged ? 28 : 19) + (fighter === 'karna' ? 23 : 16) * u;
    const sign = mode === 'retreat' ? -1 : 1;
    for (let band = 0; band < (fighter === 'ines' || charged ? 2 : 1); band++) {
      let prev;
      for (let i = 0; i <= 24; i++) {
        const theta = (u * 1.35 + band + .94 * i / 24) * Math.PI;
        const x = sign * Math.cos(theta) * radius, y = Math.sin(theta) * radius * .18;
        if (prev) {
          const a = fade * i / 24;
          p.line(prev.x, prev.y + 1, x, y + 1, shade, a);
          p.line(prev.x, prev.y, x, y, i > 20 ? hot : color, a);
        }
        prev = { x, y };
      }
    }
    for (let i = 0; i < 9; i++) {
      const dx = (i % 2 ? -1 : 1) * (13 + i * 2) * (.64 + u);
      const y = -u * (8 + i % 3 * 7) + u * u * 11;
      p.line(dx, y, dx + sign * 2, y - 1, i % 3 ? color : hot, fade * .75);
    }
  },
};

// Dust trails away from the newly planted foot in world space. Heavy
// landings dislodge more grit; light steps barely break the floor line.
export const supportStep = {
  meta: { duration: .24 },
  draw(p, time, { fighter, k, change }) {
    const weight = fighter === 'karna' || fighter === 'sera' ? 1.15 : fighter === 'ines' ? .64 : .88;
    const u = Math.min(1, time / .24);
    if (u >= 1) return;
    const a = (1 - u) ** 1.25;
    const reach = -Math.sign(change) * Math.min(24 * k, Math.abs(change) + 5) * weight;
    const [shade, tone, core] = edgeColours[fighter];
    const end = reach * (1 - (1 - u) ** 3);
    p.line(end * .25, 1, end, 1, shade, a);
    p.line(0, 0, end * .72, 0, tone, .76 * a);
    for (let i = 0; i < 5 * weight; i++) {
      const x = end * (.5 + i * .19);
      const y = -(3 + (i * 7 % 5)) * 4 * u * (1 - u) * weight;
      p.line(x, y, x + Math.sign(reach), y - 1, i === 1 ? core : tone, .72 * a);
    }
  },
};

// Native-pixel width, residual curvature and type of edge. The live
// positions, including the incoming tangent, supply the actual trajectory.
const cuts = {
  quickCut: [4, -.36, 'fan'],
  woundCut: [6, .47, 'split'],
  edgeBurst: [7, -.85, 'rim'],
  cleave: [10, .72, 'fan'],
  heroLunge: [6, .08, 'point'],
  heroMoon: [6, .08, 'point'],
  heroRelease: [7, .42, 'split'],
  heroOath: [9, -.8, 'fan'],
  livSweep: [9, -.77, 'hook'],
  livReap: [7, .65, 'hook'],
  livHarvest: [10, -.98, 'hook'],
  livStorm: [11, .9, 'hook'],
  'scarfBreak-breach':  [5.5, .03, 'point'],
  'scarfBreak-tempo':   [4, -.22, 'split'],
  'ironPoint-rip':      [6, .24, 'point'],
  'ironPoint-crush':    [8, -.59, 'fan'],
  'hookReap-crush':     [9, -.77, 'hook'],
  'hookReap-rip':       [10, .94, 'hook'],
  'hookBind-guard':     [5, -.57, 'split'],
  'hookBind-retreat':   [7, .82, 'hook'],
  'emberHew-crush':     [12, .76, 'ember'],
  'emberHew-rip':       [8, -.44, 'ember'],
  'haftBrace-guard':    [7, .16, 'fan'],
  'haftBrace-tempo':    [10, -.91, 'ember'],
  'shieldHold-guard':   [4, .08, 'rim'],
  'shieldHold-tempo':   [6, -.32, 'rim'],
  'shieldRush-breach':  [8, .12, 'rim'],
  'shieldRush-tempo':   [6, .54, 'rim'],
  'crossRiposte-rip':   [4, -.74, 'split'],
  'crossRiposte-retreat': [3.5, .48, 'split'],
  'shadowStep-breach':  [3, -.15, 'point'],
  'shadowStep-guard':   [3.5, .67, 'fan'],
};
const quietCut = [5, .48, 'fan'];

// A three-point tangent keeps a cut turning the same way as the
// preceding cel. Near a reversal the incoming direction is unreliable:
// blend back to the authored bias instead of tracing a loop or a spike.
function bendFor(dx, dy, reach, incoming, bias, type) {
  if (!incoming) return bias;
  const length = Math.hypot(incoming.x, incoming.y);
  if (length < 4) return bias;
  const cross = (dy * incoming.x - dx * incoming.y) / (reach * length);
  const dot = (dx * incoming.x + dy * incoming.y) / (reach * length);
  const influence = Math.min(1, (1 + dot) * 1.8) * (type === 'point' ? .15 : type === 'rim' ? .24 : .55);
  return bias * (1 - influence) + cross * influence;
}

// The bright bevel always runs between two rendered points. A second,
// dimmer seam separates the cutting edge from its receding body.
export const bladeRibbon = {
  meta: { duration: .21 },
  draw(p, time, { dx, dy, fighter, phase, release, edge, kind, incoming, first = 0, k = 1, leading = true, x: anchorX, y: anchorY, floor, lifted, splitX, front, crossing, shin }) {
    const strike = phase === 'strike', recover = phase === 'recover';
    const reach = Math.hypot(dx, dy);
    // Hold the entire edge for the first drawing. The FX clock advances before
    // drawing, so immediately eroding the tail opens a gap on slower displays.
    const hold = Math.max(.043, first);
    // Retire the tail when the limb changes planes. Otherwise two long
    // straight segments meet at a hard corner when the blade turns back.
    const carry = release && recover && leading && reach > 15;
    const trailOff = lifted == null || strike ? 0
      : carry ? .16 + Math.max(0, time - lifted) / .107 : .49 + Math.max(0, time - lifted) / .071;
    const u = Math.max(trailOff, Math.max(0, time - hold) / (strike || carry ? .167 : recover ? .065 : .106));
    if (time >= .21 || u >= 1 || reach < 5) return;
    const [low, mid, high] = fighter === 'liv' && (strike || recover) ? reapColours : edgeColours[fighter]; // 리브가 벨 때는 금빛
    const [weight, bias, type] = cuts[kind] ?? quietCut;
    const hand = (fighter === 'ines' && edge === 1) ? -1 : 1;
    const windup = !strike && !recover;
    const opening = windup && type === 'point';
    // A straight thrust can have a circular wind-up. Carry the point
    // around the wrist on the way up and flatten it only at extension.
    const turnBias = carry && fighter === 'hero' && dy > 20 ? -.87 : opening ? (dy > 10 ? -.94 : dy < -10 ? .82 : -.54) : hand * bias;
    // The returning sword crosses behind the back. Bend out to the
    // trailing side between the overhead point and the low rear guard.
    const behind = carry && kind === 'scarfBreak-breach' && dy < -72;
    // A foreshortened edge changes sides in one drawing. Sweep uphill
    // behind the shoulders and return in a flatter arc across the boots.
    const bow = crossing ? -Math.sign(dx) * (shin ? .33 : 1.18)
      : behind ? -1.13 : bendFor(dx, dy, reach, incoming, turnBias, opening ? 'fan' : type);
    const side = Math.sign(bow) || hand;
    const width = Math.min(weight * k * (strike ? 1.92 : carry ? 1.71 : phase === 'load' ? 1.22 : .88),
      reach * (type === 'point' && !opening ? .29 : .39)) * (leading ? 1 : .68);
    const intensity = (1 - u) ** .85 * (crossing ? .91 : behind ? .68 : carry ? .92 : recover ? .31 : strike ? 1 : phase === 'load' ? .83 : .66);
    const steps = Math.ceil(reach * 1.5);
    const ground = Number.isFinite(floor) && Number.isFinite(anchorY) ? Math.max(0, floor - anchorY, dy) : Infinity;
    let prev;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps, v = (1 - u * .79) * f, arc = bow * v * (1 - v);
      const x = dx * v - dy * arc, y = Math.min(ground, dy * v + dx * arc);
      if (splitX != null && (anchorX + x >= splitX) !== front) { prev = null; continue; }
      const vx = dx - dy * bow * (1 - 2 * v), vy = dy + dx * bow * (1 - 2 * v);
      const inv = side / Math.hypot(vx, vy);
      const nx = vy * inv, ny = -vx * inv;
      const taper = f === 1 ? 0 : Math.sin(Math.PI * f);
      const r = width * (type === 'point' ? taper * (1.34 - f) : taper ** .68) * (1 - u);
      const a = intensity * (1 - .78 * f * f);
      for (let j = Math.ceil(r); j >= 0; j--) {
        const band = j / Math.max(1, r);
        const ry = y + ny * j;
        if (ry > ground) continue;
        const core = j === 0 && (strike || carry || crossing || f < .48);
        const seam = (type === 'split' || type === 'rim') && band > .4 && band < .75;
        p.blend(x + nx * j, ry, core ? high : band < .29 ? mid : low,
          a * (seam ? .1 : Math.max(.1, 1 - .72 * band ** 2)));
      }
      if (i % 10 === 0) p.glow(x, y, r + 3, mid, a * (strike || crossing ? .18 : .065));
      const seam = type === 'hook' ? r * (1 + f) : r + (type === 'split' ? 4 : 2);
      const tail = { x: x + nx * seam, y: Math.min(ground, y + ny * seam) };
      if (prev && strike && f > .12 && f < .82) {
        if (type === 'ember') {
          if (i % 13 === 0) {
            const t = u * (4 + i % 7);
            p.line(tail.x, tail.y, tail.x - nx * t, tail.y - t, mid, a);
          }
        } else if (type !== 'point') {
          p.line(prev.x, prev.y, tail.x, tail.y, type === 'rim' ? high : mid, a * .86);
        }
      }
      prev = tail;
    }
  },
};

// One breaking flight, struck at the last real weapon socket. No projectile
// is invented for a cancelled shot. The broken halves follow opposite spins.
const oath = [hex('#923040'), bladeRed, hex('#ffd7a6')];
export const brokenFlight = {
  meta:{ duration:.37 },
  draw(p, time, { hook, low, cut }) {
    const u = Math.min(1, time / .37);
    const inks = hook ? moss : oath;
    const sign = low ? -1 : 1;
    const front = Math.min(1, u * 3.8);
    const tail = Math.max(0, (u - .10) * 1.62);
    const reach = 38 + Math.min(4, cut) * 4;
    const point = v => hook
      ? [reach * Math.sin(2.35 * v), sign * (1 - Math.cos(2.35 * v)) * 14]
      : [reach * v, sign * (v * 32 - v * v * 6)];
    for (let i = 1; i <= 19 && tail < front; i++) {
      const [x,y] = point(lerp(tail, front, (i - 1) / 19));
      const [a,b] = point(lerp(tail, front, i / 19));
      const width = Math.round(Math.sin(i / 19 * Math.PI) * 3 * (1 - u));
      for (let j = -width; j <= width; j++) {
        p.line(x, y + j, a, b + j, inks[j === 0 ? 2 : j === -width ? 0 : 1], 1 - u);
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = u * (12 + (i * 23) % 60);
      const y = u * ((i * 31) % 74 - 57) + u * u * 48;
      const spin = u * (i % 2 ? 9 : -7) + i;
      const len = (i < 2 ? 11 : 4) * (1 - u);
      const dx = len * Math.cos(spin), dy = len * Math.sin(spin);
      p.line(x, y, x + dx, y + dy, i < 2 ? steel[2] : inks[i % 3], 1 - u);
      if (i < 2) p.line(x, y + 1, x + dx, y + dy + 1, steel[0], 1 - u);
    }
  },
};
