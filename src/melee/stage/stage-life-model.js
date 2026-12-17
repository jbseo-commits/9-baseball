// Pure model of the arena's life between the depth bands: each stage's key light and haze, the particles it
// breathes in three depths, the birds over its sky, the marks a fight leaves on its floor and how far the camera
// leads a dash. No Pixi here: every number is deterministic and testable.

/**
 * key: the stage's light, laid over fighters and midground props at `keyMix` (screen-ish lift of the multiply).
 * haze: the air between the far painting and the midground. motes: the particle kind and colours, back to front.
 */
export const STAGE_LIFE = {
  cinder: { key: 0xff995a, keyMix: 0.32, haze: 0x512935, hazeAlpha: 0.16, motes: 'embers', colors: [0xad5941, 0xf18640, 0xffc378], birds: false },
  ashroad: { key: 0xe89c94, keyMix: 0.28, haze: 0x423749, hazeAlpha: 0.16, motes: 'ash', colors: [0x786470, 0xa48e95, 0xd4b9b2], birds: true },
  causeway: { key: 0x9caeff, keyMix: 0.28, haze: 0x1d285f, hazeAlpha: 0.16, motes: 'dust', colors: [0x6f7ca0, 0xb2bad7, 0xffce84], birds: false },
  quarry: { key: 0x80f0db, keyMix: 0.32, haze: 0x143638, hazeAlpha: 0.18, motes: 'dust', colors: [0x578e92, 0x8dd9ca, 0xc1ffe7], birds: false },
  flats: { key: 0xadd6ff, keyMix: 0.26, haze: 0x233754, hazeAlpha: 0.15, motes: 'dust', colors: [0x526f9a, 0x8eaccf, 0xe0eff8], birds: true },
  ironmile: { key: 0xffc673, keyMix: 0.3, haze: 0x4a2a46, hazeAlpha: 0.15, motes: 'embers', colors: [0xbc6a35, 0xfa9553, 0xffd87a], birds: false },
  gate: { key: 0x8fb8d8, keyMix: 0.3, haze: 0x2a4256, hazeAlpha: 0.2, motes: 'drizzle', colors: [0x5f7f92, 0x86a8b8, 0x9fc4d0], birds: true },
  kiln: { key: 0xffa560, keyMix: 0.35, haze: 0x4a2c18, hazeAlpha: 0.22, motes: 'embers', colors: [0xa8582a, 0xff8a3a, 0xffc46a], birds: false },
  high: { key: 0xe08aa8, keyMix: 0.3, haze: 0x4a2440, hazeAlpha: 0.2, motes: 'ash', colors: [0x6a5060, 0x9a7a88, 0xc8a8b0], birds: true },
  grave: { key: 0xbcc8cc, keyMix: 0.25, haze: 0x3c4448, hazeAlpha: 0.24, motes: 'dust', colors: [0x6c7478, 0x9aa4a8, 0xc8d0d2], birds: true },
  ash: { key: 0xff6a4a, keyMix: 0.375, haze: 0x3a1410, hazeAlpha: 0.22, motes: 'ash', colors: [0x6a3a30, 0xa86050, 0xffa070], birds: true },
  camp: { key: 0xffb070, keyMix: 0.325, haze: 0x2a2030, hazeAlpha: 0.18, motes: 'embers', colors: [0x9a5428, 0xff9a40, 0xffd27a], birds: false },
};
export const lifeFor = (key) => STAGE_LIFE[key] ?? STAGE_LIFE.gate;

/** Multiply tint that leans a colour `mix` of the way toward the key light, never darker than `floor` per channel. */
export function keyTint(base, key, mix, floor = 0x90) {
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const b = (base >> shift) & 255, k = Math.max(floor, (key >> shift) & 255);
    out |= Math.round(b * (1 - mix) + (b * k / 255) * mix) << shift;
  }
  return out;
}

/** A small deterministic PRNG (mulberry32) so a seed replays the same air. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Three depths: far motes are 1 px, few and slow; near ones are 2 px, fast and dark against the light.
export const MOTE_DEPTHS = [
  { band: 'far', count: 26, size: 1, speed: 0.45, alpha: 0.45 },
  { band: 'mid', count: 18, size: 1, speed: 1, alpha: 0.7 },
  { band: 'near', count: 7, size: 2, speed: 1.9, alpha: 0.55 },
];

const DRIFT = {
  // px/s: [vx, vy] before depth speed, and the sway
  drizzle: { vx: -14, vy: 48, sway: 0 },
  embers: { vx: 4, vy: -16, sway: 6 },
  ash: { vx: -6, vy: 9, sway: 5 },
  dust: { vx: 5, vy: 2, sway: 3 },
};

export function makeMotes(kind, seed = 1, W = 480, H = 270) {
  const r = rng(seed);
  return MOTE_DEPTHS.map((d, depth) => Array.from({ length: d.count }, () => ({
    depth, x: r() * W, y: r() * H, phase: r() * Math.PI * 2, jitter: 0.7 + r() * 0.6, kind,
  })));
}

/** Advance every mote; ones that leave the frame come back on the far side. */
export function stepMotes(layers, dt, t, W = 480, H = 270) {
  for (const list of layers) for (const m of list) {
    const d = MOTE_DEPTHS[m.depth], v = DRIFT[m.kind] ?? DRIFT.dust;
    m.x += (v.vx * d.speed * m.jitter + Math.sin(t * 1.3 + m.phase) * v.sway * 0.4) * dt;
    m.y += v.vy * d.speed * m.jitter * dt;
    m.x = ((m.x + 4) % (W + 8) + W + 8) % (W + 8) - 4;
    m.y = ((m.y + 4) % (H + 8) + H + 8) % (H + 8) - 4;
  }
  return layers;
}

// A crow in two 7x3 frames (wings up / wings down): '1' is a body pixel.
export const CROW = [
  ['1000001', '0110110', '0001000'],
  ['0001000', '0111110', '1100011'],
];

/** A flock crossing the far sky: n birds in a loose V, flying right to left, wingbeat 6 fps. */
export function flock(seed, t0, W = 480) {
  const r = rng(seed);
  const n = 3 + Math.floor(r() * 3);
  const y = 26 + r() * 40;
  const speed = 26 + r() * 10;
  const birds = Array.from({ length: n }, (_, i) => ({ dx: i * (9 + r() * 4), dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3 + r() * 2, beat: r() }));
  return { t0, y, speed, birds, until: t0 + (W + 120) / speed };
}

export function birdAt(f, b, t, W = 480) {
  const age = t - f.t0;
  return { x: Math.round(W + 20 + b.dx - age * f.speed), y: Math.round(f.y + b.dy + Math.sin(age * 2 + b.beat * 6) * 1.5), frame: Math.floor(age * 6 + b.beat * 2) % 2 };
}

/** Floor marks a fight leaves: kind by how hard the blow was, capped and oldest first out. */
export const DECAL_KINDS = ['scuff', 'crack', 'scorch'];
export const DECAL_CAP = 18;
export const DECAL_COLORS = Object.freeze({
  gate: 0x0b0f14, kiln: 0x160a06, high: 0x120a14,
  grave: 0x0c0e12, ash: 0x1a0906, camp: 0x16100a,
});
export const decalColorFor = (backdropKey) => DECAL_COLORS[backdropKey] ?? DECAL_COLORS.gate;
export const DECAL_TTL = Object.freeze({ scuff: 8, crack: 11, scorch: 14 });

export function addDecal(decals, { x, y, amp, seed, t = null, ttl = null }) {
  const kind = amp >= 6 ? 'scorch' : amp >= 3.5 ? 'crack' : 'scuff';
  const life = ttl ?? DECAL_TTL[kind];
  const entry = { x: Math.round(x), y: Math.round(y), kind, seed, ...(t != null ? { t, ttl: life } : {}) };
  const next = [...decals, entry];
  return next.length > DECAL_CAP ? next.slice(next.length - DECAL_CAP) : next;
}

/** Pixel runs of one decal, [dx, dy, w] rows around its centre, from its seed. */
export function decalPixels({ kind, seed }) {
  const r = rng(seed);
  const rows = [];
  if (kind === 'scorch') {
    for (let dy = -2; dy <= 2; dy++) { const w = 14 - Math.abs(dy) * 4 + Math.floor(r() * 3); rows.push([-Math.floor(w / 2) + Math.floor(r() * 2), dy, w]); }
  } else if (kind === 'crack') {
    let x = -6, y = 0;
    for (let i = 0; i < 6; i++) { const w = 1 + Math.floor(r() * 3); rows.push([x, y, w]); x += w; y = Math.max(-2, Math.min(2, y + (r() < 0.5 ? -1 : r() < 0.5 ? 1 : 0))); }
  } else {
    for (let i = 0; i < 3; i++) rows.push([-5 + Math.floor(r() * 4), i - 1, 3 + Math.floor(r() * 5)]);
  }
  return rows;
}

/** How far the camera leads a fighter's travel: a share of the velocity, eased and capped. */
export function lookAhead(prev, velocity, dt, { gain = 0.1, cap = 9, rate = 6 } = {}) {
  const target = Math.max(-cap, Math.min(cap, velocity * gain));
  return prev + (target - prev) * Math.min(1, dt * rate);
}
