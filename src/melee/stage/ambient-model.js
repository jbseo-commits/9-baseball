// Pure model of the arena's living light: where each backdrop's lamps stand, how a flame breathes and how much of a
// lamp reaches a body. No Pixi here, so the numbers are testable and every stage reads the same ones.

/** Lamps measured on each painted backdrop (480x270 logical px). `floor` is where the wet stone starts under it. */
export const BACKDROP_LIGHTS = {
  gate: [
    { x: 48, y: 128, color: 0xbfeee6, r: 26, floor: 150 },
    { x: 267, y: 127, color: 0xbfeee6, r: 30, floor: 152 },
    { x: 385, y: 125, color: 0xbfeee6, r: 30, floor: 152 },
  ],
  high: [
    { x: 35, y: 120, color: 0xffc078, r: 26, floor: 146 },
    { x: 447, y: 120, color: 0xffc078, r: 26, floor: 146 },
  ],
  kiln: [
    { x: 190, y: 87, color: 0xffb060, r: 18, floor: 140 },
    { x: 322, y: 85, color: 0xffb060, r: 16, floor: 140 },
    { x: 437, y: 110, color: 0xff8c3c, r: 40, floor: 142 },
    { x: 465, y: 105, color: 0xffb060, r: 18, floor: 142 },
  ],
  grave: [
    { x: 35, y: 103, color: 0xffd090, r: 20, floor: 146 },
    { x: 80, y: 116, color: 0xffd090, r: 16, floor: 146 },
    { x: 387, y: 116, color: 0xffd090, r: 16, floor: 146 },
    { x: 442, y: 116, color: 0xffd090, r: 18, floor: 146 },
  ],
};

export const lightsFor = (key) => BACKDROP_LIGHTS[key] ?? BACKDROP_LIGHTS.gate;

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
