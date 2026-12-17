// Pure model of the arena's living light & animated backdrop points: where each backdrop's lamps, smoke stacks,
// flames, mist drifts, and water spouts sit on the 480x270 painted canvas. No Pixi here, so every coordinate
// and step function is deterministic and testable.

/** Lamps measured on each painted backdrop (480x270 logical px). `floor` is where the wet stone starts under it. */
export const BACKDROP_LIGHTS = {
  cinder: [
    { x: 404, y: 167, color: 0xff8c38, r: 34, floor: 196 },
    { x: 50, y: 183, color: 0xff6534, r: 13, floor: 196 },
  ],
  ashroad: [
    { x: 84, y: 100, color: 0xff573f, r: 19, floor: 197 },
    { x: 105, y: 116, color: 0xff7040, r: 12, floor: 197 },
  ],
  causeway: [
    { x: 412, y: 141, color: 0xffbc51, r: 23, floor: 199 },
    { x: 91, y: 151, color: 0xa7c3ff, r: 14, floor: 199 },
  ],
  quarry: [
    { x: 57, y: 85, color: 0xd6fffa, r: 18, floor: 199 },
    { x: 427, y: 128, color: 0x4fffd0, r: 32, floor: 199 },
  ],
  flats: [
    { x: 78, y: 64, color: 0xffb664, r: 21, floor: 197 },
  ],
  ironmile: [
    { x: 380, y: 85, color: 0xffce57, r: 22, floor: 201 },
    { x: 76, y: 158, color: 0xff8735, r: 19, floor: 201 },
  ],
  gate: [
    { x: 132, y: 130, color: 0x9ef0ea, r: 22, floor: 186 },
    { x: 280, y: 173, color: 0xffb45c, r: 24, floor: 194 },
    { x: 356, y: 128, color: 0x9ef0ea, r: 28, floor: 184 },
    { x: 401, y: 174, color: 0xffb45c, r: 24, floor: 194 },
  ],
  high: [
    { x: 64, y: 173, color: 0xffb864, r: 26, floor: 196 },
    { x: 417, y: 172, color: 0xffb864, r: 26, floor: 196 },
  ],
  kiln: [
    { x: 180, y: 138, color: 0xaadce0, r: 20, floor: 186 },
    { x: 420, y: 126, color: 0xff923e, r: 42, floor: 184 },
  ],
  grave: [
    { x: 310, y: 133, color: 0xffcc78, r: 22, floor: 186 },
    { x: 373, y: 131, color: 0xffcc78, r: 22, floor: 186 },
  ],
  ash: [
    { x: 131, y: 159, color: 0xff5a3a, r: 20, floor: 214 },
    { x: 208, y: 159, color: 0xff5a3a, r: 20, floor: 214 },
    { x: 305, y: 159, color: 0xff5a3a, r: 20, floor: 214 },
    { x: 380, y: 159, color: 0xff5a3a, r: 20, floor: 214 },
  ],
  camp: [
    { x: 155, y: 182, color: 0xffa648, r: 40, floor: 200 },
  ],
};

/**
 * Animated pixel-art points on each 480x270 backdrop (smoke, steam, flames, mist drifts, rifts, water spouts).
 * Coordinates match the Lone Chef-style painted backdrops 1:1.
 */
export const BACKDROP_FX = {
  cinder: {
    smokes: [
      { x: 411, y: 34, rise: 34, sway: 9, width: 8, color: 0xba9397, speed: 0.18, count: 6, alpha: 0.2 },
      { x: 224, y: 64, rise: 32, sway: 6, width: 5, color: 0x997b82, speed: 0.13, count: 4, alpha: 0.15 },
    ],
    flames: [{ x: 404, y: 171, w: 10, h: 9, embers: 6 }],
    rifts: [], mists: [], spouts: [],
    ripples: { count: 0 },
  },
  ashroad: {
    smokes: [
      { x: 84, y: 92, rise: 17, sway: 3, width: 3, color: 0xbf7f78, speed: 0.19, count: 3, alpha: 0.2 },
    ],
    flames: [],
    mists: [
      { x0: 102, x1: 355, y: 151, w: 57, color: 0xb4a4b8, speed: 0.24, alpha: 0.13 },
      { x0: 172, x1: 428, y: 171, w: 43, color: 0xc1adbf, speed: 0.31, alpha: 0.12 },
    ],
    rifts: [], spouts: [],
    ripples: { count: 0 },
  },
  causeway: {
    smokes: [],
    flames: [{ x: 412, y: 145, w: 4, h: 8, embers: 1 }],
    mists: [{ x0: 106, x1: 355, y: 152, w: 48, color: 0x92acff, speed: 0.2, alpha: 0.16 }],
    rifts: [], spouts: [],
    ripples: { y0: 158, y1: 192, count: 6 },
  },
  quarry: {
    // Mineral dust rising from the exposed seam.
    smokes: [
      { x: 389, y: 172, rise: 25, sway: 7, width: 4, color: 0x7adbc8, speed: 0.14, count: 4, alpha: 0.19 },
    ],
    flames: [],
    mists: [{ x0: 128, x1: 328, y: 165, w: 35, color: 0x8abbc0, speed: 0.14, alpha: 0.1 }],
    rifts: [], spouts: [],
    ripples: { count: 0 },
  },
  flats: {
    smokes: [],
    flames: [{ x: 78, y: 66, w: 3, h: 6, embers: 0 }],
    mists: [
      { x0: 107, x1: 396, y: 160, w: 56, color: 0xbcd6ed, speed: 0.46, alpha: 0.13 },
    ],
    rifts: [], spouts: [],
    ripples: { y0: 170, y1: 192, count: 5 },
  },
  ironmile: {
    smokes: [
      { x: 76, y: 151, rise: 32, sway: 6, width: 4, color: 0x997890, speed: 0.24, count: 5, alpha: 0.26 },
    ],
    flames: [{ x: 76, y: 161, w: 7, h: 10, embers: 5 }],
    rifts: [], mists: [], spouts: [],
    ripples: { count: 0 },
  },
  gate: {
    smokes: [
      { x: 280, y: 165, rise: 26, sway: 4, width: 4, color: 0x7296a0, speed: 0.22, count: 5, alpha: 0.28 },
      { x: 401, y: 166, rise: 26, sway: 4, width: 4, color: 0x7296a0, speed: 0.22, count: 5, alpha: 0.28 },
    ],
    flames: [
      { x: 280, y: 173, w: 7, h: 11, embers: 4 },
      { x: 401, y: 174, w: 7, h: 11, embers: 4 },
    ],
    rifts: [
      { x: 132, y: 106, h: 38, color: 0xa8f8f0 },
      { x: 356, y: 98, h: 52, color: 0xa8f8f0 },
    ],
    mists: [
      { x0: 20, x1: 230, y: 176, w: 34, color: 0x7cc8cc, speed: 0.35, alpha: 0.16 },
      { x0: 60, x1: 245, y: 164, w: 28, color: 0x6ab4bc, speed: 0.25, alpha: 0.14 },
    ],
    spouts: [],
    ripples: { y0: 208, y1: 262, count: 5 },
  },
  high: {
    smokes: [
      { x: 64, y: 164, rise: 28, sway: 5, width: 5, color: 0x7ca2aa, speed: 0.24, count: 5, alpha: 0.28 },
      { x: 417, y: 163, rise: 28, sway: 5, width: 5, color: 0x7ca2aa, speed: 0.24, count: 5, alpha: 0.28 },
    ],
    flames: [
      { x: 64, y: 173, w: 8, h: 12, embers: 4 },
      { x: 417, y: 172, w: 8, h: 12, embers: 4 },
    ],
    rifts: [],
    mists: [
      { x0: 95, x1: 385, y: 162, w: 44, color: 0x7ec8cc, speed: 0.32, alpha: 0.18 },
      { x0: 120, x1: 360, y: 174, w: 38, color: 0x8cd6d8, speed: 0.45, alpha: 0.15 },
    ],
    spouts: [],
    ripples: { y0: 204, y1: 262, count: 5 },
  },
  kiln: {
    smokes: [
      // Tall foundry smokestacks (left & center)
      { x: 181, y: 42, rise: 42, sway: 8, width: 7, color: 0x9eb8be, speed: 0.20, count: 7, alpha: 0.38 },
      { x: 204, y: 32, rise: 36, sway: 7, width: 8, color: 0xa8c2c8, speed: 0.18, count: 7, alpha: 0.36 },
      // Steam exhaust pipes above canal
      { x: 136, y: 106, rise: 26, sway: 6, width: 6, color: 0xc2dce0, speed: 0.32, count: 5, alpha: 0.34 },
      { x: 338, y: 130, rise: 24, sway: 5, width: 5, color: 0xc2dce0, speed: 0.30, count: 5, alpha: 0.34 },
      // Blast furnace hood smoke & soot
      { x: 420, y: 98, rise: 34, sway: 4, width: 9, color: 0xc49c7e, speed: 0.25, count: 6, alpha: 0.30 },
    ],
    flames: [
      // Huge arched blast furnace roar
      { x: 420, y: 132, w: 18, h: 18, embers: 7 },
    ],
    rifts: [],
    mists: [
      { x0: 60, x1: 220, y: 146, w: 32, color: 0x88c8ce, speed: 0.28, alpha: 0.14 },
    ],
    spouts: [
      { x: 184, y: 162, h: 10, color: 0xaee8ec },
      { x: 382, y: 162, h: 10, color: 0xaee8ec },
    ],
    ripples: { y0: 206, y1: 256, count: 4 },
  },
  grave: {
    smokes: [
      { x: 310, y: 127, rise: 14, sway: 3, width: 3, color: 0x86acb4, speed: 0.18, count: 3, alpha: 0.20 },
      { x: 373, y: 125, rise: 14, sway: 3, width: 3, color: 0x86acb4, speed: 0.18, count: 3, alpha: 0.20 },
    ],
    flames: [
      { x: 310, y: 133, w: 4, h: 6, embers: 2 },
      { x: 373, y: 131, w: 4, h: 6, embers: 2 },
    ],
    rifts: [],
    mists: [
      { x0: 70, x1: 300, y: 166, w: 46, color: 0x8ad4d4, speed: 0.30, alpha: 0.20 },
      { x0: 140, x1: 420, y: 182, w: 42, color: 0x98e0de, speed: 0.22, alpha: 0.18 },
    ],
    spouts: [],
    ripples: { y0: 208, y1: 262, count: 5 },
  },
  ash: {
    smokes: [],
    flames: [
      { x: 131, y: 162, w: 2, h: 3, embers: 1 },
      { x: 208, y: 162, w: 2, h: 3, embers: 1 },
      { x: 305, y: 162, w: 2, h: 3, embers: 1 },
      { x: 380, y: 162, w: 2, h: 3, embers: 1 },
    ],
    rifts: [],
    mists: [
      { x0: 40, x1: 440, y: 196, w: 48, color: 0xb07a70, speed: 0.22, alpha: 0.16 },
    ],
    spouts: [],
    ripples: { y0: 214, y1: 262, count: 3 },
  },
  camp: {
    smokes: [
      { x: 155, y: 170, rise: 40, sway: 6, width: 5, color: 0x8a8090, speed: 0.2, count: 6, alpha: 0.26 },
    ],
    flames: [],
    rifts: [],
    mists: [],
    spouts: [],
    ripples: { y0: 220, y1: 262, count: 0 },
  },
};

export const lightsFor = (key) => BACKDROP_LIGHTS[key] ?? BACKDROP_LIGHTS.gate;
export const fxFor = (key) => BACKDROP_FX[key] ?? BACKDROP_FX.gate;

/**
 * A flame's strength at time t (0.62..1). Three incommensurate waves per lamp, held in 1/12 s steps so the
 * light breathes in pixel-art beats instead of shimmering every frame.
 */
export function flicker(t, seed = 0) {
  const s = Math.floor(t * 12) / 12;
  const v = 0.84 + 0.08 * Math.sin(s * 5.3 + seed * 1.7) + 0.05 * Math.sin(s * 11.9 + seed * 3.1) + 0.03 * Math.sin(s * 23.7 + seed * 0.7);
  return Math.max(0.62, Math.min(1, v));
}

/**
 * How much of each lamp lights a body standing at (x, y), and from which side. Lamps stand behind the fighters on
 * the horizon, so they read as a rim: the side the light comes from and a warm or cold tint.
 * Returns { amount 0..1, side -1|0|1, color } of the strongest lamp.
 */
export function lampOnBody(lights, x, y, t = 0) {
  let best = { amount: 0, side: 0, color: 0xffffff };
  lights.forEach((l, i) => {
    const d = Math.hypot((x - l.x) / 2.4, (y - l.y) / 1.6);
    const amount = Math.max(0, 1 - d / (l.r * 4.2)) * flicker(t, i);
    if (amount > best.amount) best = { amount, side: Math.sign(l.x - x), color: l.color };
  });
  return best;
}

/** Per-row shimmer of a lamp's streak on wet stone: whether row r is lit at step n (deterministic). */
export function streakRow(r, n, seed = 0) {
  const h = Math.sin(r * 12.9898 + n * 78.233 + seed * 37.719) * 43758.5453;
  return h - Math.floor(h) > 0.35 + r * 0.006;
}

/**
 * Deterministic pixel-smoke puff state for emitter `cfg`, puff index `i`, at 12fps `step`.
 * Returns whole-pixel position `{ x, y, r, alpha }` inside the 480x270 stage.
 */
export function smokePuff(cfg, i, step) {
  const phase = ((step * cfg.speed * 0.08) + i / cfg.count) % 1;
  const x = Math.round(cfg.x + Math.sin(phase * Math.PI * 2 + i * 1.3) * cfg.sway + phase * 3);
  const y = Math.round(cfg.y - phase * cfg.rise);
  const r = Math.max(1, Math.round(cfg.width * (0.45 + phase * 0.65)));
  const alpha = cfg.alpha * Math.sin(phase * Math.PI);
  return { x, y, r, alpha };
}
