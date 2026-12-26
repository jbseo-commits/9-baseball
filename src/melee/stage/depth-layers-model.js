// Pure model of the depth layers (option C of docs/melee/CHRONO-SEOUL-FRAME-ANALYSIS.ko.md §8-3, 가안 2026-12-16):
// the air between the painted backdrop and the fighters, and a near plane of pixel silhouettes between the fighters and
// the lens. Behind the fighters: a horizon haze band in the arena's own air colour, soft light shafts from its sky
// light and smooth blooms on its fires. In front: dark, hard-edged silhouettes at the screen's edges and a few square
// motes. Only light and air are smooth: every object is pixel art (작가 확정 2026-12-26). No Pixi here; every number is deterministic and testable.
// Coordinates: the 480x270 frame (the same as the backdrop's and the combat plane's).

import { BACKDROP_LIGHTS } from './ambient-model.js';
import { VALUE_MASS } from './value-mass-model.js';

/** How much further the near plane moves than the combat plane when the camera pans or zooms (가안). */
export const NEAR_K = 1.6;

/** The near plane never covers more than this much of the frame from its sides and its lower edge (가안). */
export const NEAR_REACH = { side: 58, bottom: 34 };

/** The middle of the frame where the fighters, their marks and the blows live at the plan camera. */
export const FIGHT_FRAME = { x0: 96, x1: 384, y0: 48, y1: 236 };

const mix = (a, b, t) => {
  const ch = (c, s) => (c >> s) & 0xff;
  const m = (s) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t) << s;
  return m(16) | m(8) | m(0);
};

/**
 * One preset per arena (가안). Each light comes from the painting: shafts fall from its sky light (the moon, the
 * eclipse) or the furnace mouth; blooms sit on the painted fires (from BACKDROP_LIGHTS). Arenas whose layer plan
 * already lays moonlight shafts (gate, grave) get none of ours, so the two never stack.
 * - haze: { y: the horizon line where the floor meets the far painting, up, down: fade lengths, alpha }
 * - shafts: [{ x, y: source, angle: degrees from straight down (+ leans right), length, w0, w1: widths at the
 *   source and the far end, alpha }]
 * - near: silhouettes, { kind, edge: left|right|top|bottom, at: 0..1 along the edge, size }
 * - motes: { count, color, r: [min, max] radius, drift: [vx, vy] px/s, alpha }
 */
export const DEPTH = {
  cinder: {
    air: 0xb08482, key: 0xff9246,
    haze: { y: 196, up: 70, down: 22, alpha: 0.21 },
    shafts: [{ x: 404, y: 167, angle: -66, length: 176, w0: 22, w1: 68, alpha: 0.12 }],
    bloom: 0.95,
    near: [
      { kind: 'chain', edge: 'left', size: 0.8 },
      { kind: 'rubble', edge: 'bottom', at: 0.98, size: 0.85 },
    ],
    motes: { count: 8, color: 0xff964a, r: [2.2, 5], drift: [-6, -15], alpha: 0.35 },
  },
  ashroad: {
    air: 0x988ca0, key: 0xff8b72,
    haze: { y: 197, up: 94, down: 21, alpha: 0.23 },
    shafts: [{ x: 408, y: 65, angle: -57, length: 231, w0: 20, w1: 76, alpha: 0.065 }],
    bloom: 0.98,
    near: [
      { kind: 'cloth', edge: 'right', size: 0.85 },
      { kind: 'stake', edge: 'bottom', at: 0.02, size: 0.82 },
    ],
    motes: { count: 11, color: 0xdbc4c1, r: [2.5, 5], drift: [-12, 8], alpha: 0.29 },
  },
  causeway: {
    air: 0x758de5, key: 0xc3d6ff,
    haze: { y: 199, up: 67, down: 22, alpha: 0.18 },
    shafts: [{ x: 90, y: 29, angle: 15, length: 172, w0: 12, w1: 67, alpha: 0.12 }],
    bloom: 0.83,
    near: [
      { kind: 'stake', edge: 'bottom', at: 0.98, size: 0.78 },
      { kind: 'grass', edge: 'bottom', at: 0.02, size: 0.86 },
    ],
    motes: { count: 6, color: 0xbdd1ff, r: [2.5, 6], drift: [6, -3], alpha: 0.3 },
  },
  quarry: {
    air: 0x74a8a7, key: 0xa1ffe8,
    haze: { y: 199, up: 89, down: 22, alpha: 0.21 },
    shafts: [
      { x: 57, y: 85, angle: 43, length: 157, w0: 3, w1: 16, alpha: 0.105 },
      { x: 427, y: 128, angle: -53, length: 132, w0: 14, w1: 53, alpha: 0.08 },
    ],
    bloom: 0.72,
    near: [
      { kind: 'rubble', edge: 'bottom', at: 0.02, size: 0.95 },
      { kind: 'rubble', edge: 'bottom', at: 0.98, size: 0.8 },
    ],
    motes: { count: 7, color: 0x91ffdb, r: [2, 4.5], drift: [-4, 5], alpha: 0.29 },
  },
  flats: {
    air: 0x98aecf, key: 0xffcb86,
    haze: { y: 197, up: 71, down: 22, alpha: 0.23 },
    shafts: [{ x: 78, y: 64, angle: 70, length: 195, w0: 5, w1: 51, alpha: 0.085 }],
    bloom: 0.87,
    near: [
      { kind: 'stake', edge: 'bottom', at: 0.98, size: 0.75 },
      { kind: 'grass', edge: 'bottom', at: 0.02, size: 0.9 },
    ],
    motes: { count: 9, color: 0xc5e1ff, r: [2.3, 6], drift: [-18, 2], alpha: 0.31 },
  },
  ironmile: {
    air: 0xb187ac, key: 0xffc15a,
    haze: { y: 201, up: 86, down: 22, alpha: 0.2 },
    shafts: [{ x: 380, y: 85, angle: -27, length: 158, w0: 10, w1: 56, alpha: 0.095 }],
    bloom: 0.88,
    near: [
      { kind: 'rubble', edge: 'bottom', at: 0.02, size: 0.72 },
      { kind: 'chain', edge: 'right', size: 0.9, hook: true },
    ],
    motes: { count: 7, color: 0xffb062, r: [2, 5.5], drift: [9, -13], alpha: 0.33 },
  },
  gate: {
    air: 0x8aa6bf, key: 0xbfe2ff,
    haze: { y: 192, up: 84, down: 26, alpha: 0.3 },
    shafts: [
      { x: 108, y: 40, angle: 22, length: 230, w0: 16, w1: 64, alpha: 0.1 },
      { x: 108, y: 40, angle: 40, length: 250, w0: 12, w1: 54, alpha: 0.08 },
    ],
    bloom: 0.8,
    near: [
      { kind: 'column', edge: 'left', size: 1 },
      { kind: 'chain', edge: 'right', size: 1 },
      { kind: 'rubble', edge: 'bottom', at: 0.02, size: 1 },
      { kind: 'rubble', edge: 'bottom', at: 0.98, size: 0.8 },
    ],
    motes: { count: 8, color: 0xcfe8ff, r: [3, 8], drift: [-10, 26], alpha: 0.34 },
  },
  kiln: {
    air: 0x9a8058, key: 0xff9a4a,
    haze: { y: 196, up: 86, down: 24, alpha: 0.26 },
    shafts: [
      { x: 432, y: 128, angle: -72, length: 320, w0: 26, w1: 100, alpha: 0.16 },
      { x: 432, y: 140, angle: -82, length: 300, w0: 20, w1: 76, alpha: 0.12 },
      { x: 426, y: 120, angle: -60, length: 250, w0: 16, w1: 64, alpha: 0.1 },
    ],
    bloom: 1,
    near: [
      { kind: 'chain', edge: 'left', size: 1, hook: true },
      { kind: 'pipe', edge: 'right', size: 1 },
      { kind: 'rubble', edge: 'bottom', at: 0.02, size: 1 },
    ],
    motes: { count: 10, color: 0xffa050, r: [2.4, 7], drift: [-8, -14], alpha: 0.42 },
  },
  high: {
    air: 0xa47c9a, key: 0xffd2dc,
    haze: { y: 200, up: 90, down: 22, alpha: 0.28 },
    shafts: [
      { x: 135, y: 44, angle: 16, length: 240, w0: 18, w1: 76, alpha: 0.13 },
      { x: 135, y: 44, angle: 34, length: 250, w0: 14, w1: 60, alpha: 0.1 },
      { x: 135, y: 44, angle: -6, length: 210, w0: 12, w1: 48, alpha: 0.07 },
    ],
    bloom: 0.9,
    near: [
      { kind: 'column', edge: 'left', size: 0.95 },
      { kind: 'cloth', edge: 'right', size: 1 },
      { kind: 'rubble', edge: 'bottom', at: 0.02, size: 0.9 },
    ],
    motes: { count: 8, color: 0xffc89a, r: [2.6, 7], drift: [12, -6], alpha: 0.36 },
  },
  grave: {
    air: 0x8c969e, key: 0xdde8f0,
    haze: { y: 186, up: 84, down: 30, alpha: 0.3 },
    shafts: [
      { x: 128, y: 50, angle: 24, length: 220, w0: 14, w1: 60, alpha: 0.08 },
    ],
    bloom: 0.8,
    near: [
      { kind: 'branch', edge: 'left', size: 1 },
      { kind: 'branch', edge: 'right', size: 0.9 },
      { kind: 'grass', edge: 'bottom', at: 0.02, size: 1 },
      { kind: 'grass', edge: 'bottom', at: 0.98, size: 0.85 },
    ],
    motes: { count: 9, color: 0xdfe6ee, r: [2.6, 7], drift: [6, 4], alpha: 0.3 },
  },
  ash: {
    air: 0x9a6a5c, key: 0xff6a44,
    haze: { y: 208, up: 96, down: 22, alpha: 0.28 },
    shafts: [
      { x: 290, y: 34, angle: -24, length: 230, w0: 22, w1: 90, alpha: 0.12 },
      { x: 290, y: 34, angle: 4, length: 210, w0: 20, w1: 72, alpha: 0.1 },
      { x: 290, y: 34, angle: 30, length: 240, w0: 16, w1: 66, alpha: 0.09 },
    ],
    bloom: 0.9,
    near: [
      { kind: 'chain', edge: 'left', size: 1, lantern: true },
      { kind: 'spikes', edge: 'bottom', at: 0.02, size: 1 },
      { kind: 'spikes', edge: 'bottom', at: 0.98, size: 0.9 },
    ],
    motes: { count: 11, color: 0xff7848, r: [2.2, 6.4], drift: [-6, -18], alpha: 0.42 },
  },
  camp: {
    air: 0x7a7088, key: 0xd8d0ff,
    haze: { y: 202, up: 86, down: 24, alpha: 0.24 },
    shafts: [
      { x: 296, y: 40, angle: -18, length: 210, w0: 12, w1: 56, alpha: 0.09 },
      { x: 296, y: 40, angle: -38, length: 230, w0: 10, w1: 48, alpha: 0.07 },
    ],
    bloom: 1,
    near: [
      { kind: 'column', edge: 'left', size: 1.05 },
      { kind: 'grass', edge: 'bottom', at: 0.98, size: 1 },
      { kind: 'stake', edge: 'bottom', at: 0.93, size: 1 },
    ],
    motes: { count: 9, color: 0xffb860, r: [2.2, 6.4], drift: [4, -16], alpha: 0.42 },
  },
};

export const depthPresetFor = (backdropKey) => DEPTH[backdropKey] ?? null;

/** The near plane's ink: the arena's frame black lifted a touch toward its air, so it reads as a dark shape in the same air. */
export function nearInk(backdropKey) {
  const p = DEPTH[backdropKey];
  const frame = VALUE_MASS[backdropKey]?.frame ?? 0x050608;
  return p ? mix(frame, p.air, 0.14) : frame;
}

/**
 * Smooth blooms on the painted fires: a wide soft glow around each lamp of BACKDROP_LIGHTS, bigger and fainter
 * than the stepped pixel glow already on it, so the fire's light reaches into the air around it.
 */
export function bloomsFor(backdropKey) {
  const p = DEPTH[backdropKey];
  if (!p) return [];
  return (BACKDROP_LIGHTS[backdropKey] ?? []).map((l, i) => ({
    x: l.x, y: l.y, r: Math.round(l.r * 2.6), color: l.color, alpha: Math.min(0.34, 0.16 + l.r / 200) * p.bloom, seed: i,
  }));
}

/** A shaft's four corners: the narrow end at its source, the wide end `length` away along `angle`. */
export function shaftQuad({ x, y, angle, length, w0, w1 }) {
  const a = (angle * Math.PI) / 180;
  const dx = Math.sin(a), dy = Math.cos(a); // along the shaft
  const nx = dy, ny = -dx; // across it
  const ex = x + dx * length, ey = y + dy * length;
  return [
    [x - nx * w0 / 2, y - ny * w0 / 2], [x + nx * w0 / 2, y + ny * w0 / 2],
    [ex + nx * w1 / 2, ey + ny * w1 / 2], [ex - nx * w1 / 2, ey - ny * w1 / 2],
  ];
}

/** A light's slow breathing (0.78..1): two slow waves, never a flicker, so the air seems to move, not the lamp. */
export function breathe(t, seed = 0) {
  return 0.89 + 0.07 * Math.sin(t * 0.37 + seed * 2.3) + 0.04 * Math.sin(t * 0.83 + seed * 1.1);
}

/** The haze band's opacity at height y: rises from nothing `up` px above the horizon to `alpha` on it, then fades below. */
export function hazeAt({ y: h, up, down, alpha }, y) {
  if (y <= h - up || y >= h + down) return 0;
  const u = y < h ? (y - (h - up)) / up : 1 - (y - h) / down;
  return alpha * u * u * (3 - 2 * u);
}

/** 돌기둥 한 칸의 밝기: 장면 쪽으로 갈수록 밝아지는 네 단과, 엇갈려 쌓은 줄눈 */
export function stoneTone(x, y, w, flip, smooth = false) {
  const u = (flip ? w - 1 - x : x) / w, course = Math.floor(y / 17), row = y % 17;
  const step = u * 4 + ((x + y) % 2 ? .25 : -.25); // 단이 바뀌는 자리는 바둑무늬로 섞는다
  if (smooth) return Math.max(0, Math.floor(Math.min(3, step))) * .14; // 쇠기둥은 줄눈이 없다
  const joint = row === 0 || Math.abs((x + (course % 2 ? 11 : 0)) % 22) < 1;
  if (joint) return 0;
  return Math.max(0, Math.floor(Math.min(3, step))) * .1 + (row === 1 ? .1 : 0) + ((course * 7 + Math.floor((x + (course % 2 ? 11 : 0)) / 22) * 5) % 4 === 0 ? .06 : 0);
}

/**
 * 그려진 모양을 도트로 자른다: 절반 넘게 덮인 칸만 남기고, 오른쪽(장면 쪽)과 위의 가장자리에만 빛을 한 칸 얹는다.
 * 빛은 두 칸에 한 번 끊어 놓아 외곽선처럼 보이지 않게 한다. stone은 돌기둥의 너비: 쌓은 줄눈과 둥근 면의 명암을 넣는다.
 */
export function pixelSilhouette(px, w, h, { ink, lit, stone = 0, smooth = false, x0 = 0, flip = false }) {
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < solid.length; i++) solid[i] = px[i * 4 + 3] > 127 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = i * 4;
    if (!solid[i]) { px[k + 3] = 0; continue; }
    const right = x + 1 < w && solid[i + 1], up = y > 0 && solid[i - w];
    const edge = !right ? .62 : !up ? .4 : (x + 2 < w && !solid[i + 2] && (x + y) % 2) ? .24 : 0;
    const tone = stone ? Math.max(edge * .8, stoneTone(x - x0, y, stone, flip, smooth)) : edge;
    for (const [c, shift] of [[0, 16], [1, 8], [2, 0]]) {
      const a = (ink >> shift) & 255, b = (lit >> shift) & 255;
      px[k + c] = Math.round(a + (b - a) * tone * .55);
    }
    px[k + 3] = 255;
  }
}

/** Near-plane piece sizes before `size` scaling: w x h of the drawn shape. */
export const SHAPES = {
  column: { w: 60, h: 300 },
  pipe: { w: 44, h: 300 },
  cloth: { w: 40, h: 150 },
  branch: { w: 120, h: 120 },
  chain: { w: 26, h: 168 },
  rubble: { w: 110, h: 34 },
  grass: { w: 86, h: 46 },
  spikes: { w: 96, h: 60 },
  stake: { w: 30, h: 70 },
};

/** How far a side piece reaches into the frame from its edge (가안): the plan camera keeps the hero's cape past ~43. */
export const SIDE_REACH = 40;

/**
 * Where one near piece sits at the plan camera, in frame coordinates, for the visible rect `screen` (frame
 * coordinates too: wider than the frame on wide screens, where it covers the scenery border). Side pieces stand on
 * the frame's own edge, so every screen shape sees the same framing: tall ones (column, pipe) run the full height,
 * hangers (chain, cloth) drop from above the top into the side band under the HUD, branches reach in from the top
 * corner. Bottom pieces rest on the frame's lower edge under the fighters' feet. Returns { x, y, w, h }.
 */
export function placeNear(piece, screen, W = 480, H = 270) {
  const base = SHAPES[piece.kind];
  const w = Math.round(base.w * piece.size), h = Math.round(base.h * piece.size);
  const left = screen.x, right = screen.x + screen.w;
  const hanger = piece.kind === 'chain' || piece.kind === 'cloth';
  let x, y;
  if (piece.edge === 'left' || piece.edge === 'right') {
    const reach = hanger ? SIDE_REACH - 4 : piece.kind === 'branch' ? Math.min(w, NEAR_REACH.side) : SIDE_REACH;
    x = piece.edge === 'left' ? reach - w : W - reach;
    y = piece.kind === 'branch' ? screen.y - h * 0.16 : screen.y - (hanger ? 16 : 12);
  } else {
    // bottom: rests on the frame's lower edge, under the fighters' feet; a stake stands taller, out at the side
    x = clampSide(left + (right - left) * piece.at - w / 2, w, W);
    y = H - Math.min(h, piece.kind === 'stake' ? h * 0.8 : NEAR_REACH.bottom);
  }
  return { x: Math.round(x), y: Math.round(y), w, h };
}

/** Keeps a top or bottom piece out of the frame's middle: it slides out to the nearer side band. */
function clampSide(x, w, W) {
  const mid = x + w / 2;
  if (x + w <= FIGHT_FRAME.x0 || x >= FIGHT_FRAME.x1) return x;
  return mid < W / 2 ? FIGHT_FRAME.x0 - w : FIGHT_FRAME.x1;
}

/**
 * The near plane's transform: it zooms and pans NEAR_K times as much as the combat plane does away from the plan
 * camera `rest`, about the frame's centre, and takes the shake the same way. The zoom is capped so a strong snap
 * never swings an edge piece onto the fighters.
 */
export function nearTransform(cam, rest, sx = 0, sy = 0, W = 480, H = 270, k = NEAR_K) {
  const zoom = Math.min(1.22, Math.max(0.9, 1 + (cam.z / rest.z - 1) * k));
  const dx = Math.max(-40, Math.min(40, (rest.x - cam.x) * cam.z * k));
  const dy = Math.max(-24, Math.min(24, (rest.y - cam.y) * cam.z * k));
  return { scale: zoom, x: W / 2 - (W / 2) * zoom + dx + sx * k, y: H / 2 - (H / 2) * zoom + dy + sy * k };
}

/** A small deterministic random stream (mulberry32) so every arena's motes and branches are the same each visit. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The arena's motes: soft out-of-focus specks drifting past the lens. They keep to the frame's outer thirds and
 * the air above the fighters, so a bright speck never sits on a face or a zone mark. Returns
 * [{ x, y, r, phase, speed }] at time 0; moteAt moves them.
 */
export function motesFor(backdropKey, screen) {
  const p = DEPTH[backdropKey];
  if (!p) return [];
  const rand = rng(backdropKey.length * 7919 + p.motes.count);
  return Array.from({ length: p.motes.count }, (_, i) => {
    const side = i % 3; // 0 left band, 1 right band, 2 the air above
    const x = side === 0 ? screen.x + rand() * (FIGHT_FRAME.x0 - screen.x)
      : side === 1 ? FIGHT_FRAME.x1 + rand() * (screen.x + screen.w - FIGHT_FRAME.x1)
        : FIGHT_FRAME.x0 + rand() * (FIGHT_FRAME.x1 - FIGHT_FRAME.x0);
    const y = side === 2 ? screen.y + 8 + rand() * (FIGHT_FRAME.y0 - screen.y - 8) : 20 + rand() * 200;
    const [r0, r1] = p.motes.r;
    return { x, y, r: r0 + (r1 - r0) * rand(), phase: rand() * Math.PI * 2, speed: 0.6 + rand() * 0.8, side };
  });
}

/**
 * A mote's place at time t: it drifts by the arena's wind, sways a little and wraps inside its own band, so the
 * field stays even and never drifts into the fighters' middle. Its brightness twinkles slowly (0.55..1).
 */
export function moteAt(m, t, drift, screen) {
  const [vx, vy] = drift;
  const band = m.side === 0 ? [screen.x - 8, FIGHT_FRAME.x0] : m.side === 1 ? [FIGHT_FRAME.x1, screen.x + screen.w + 8]
    : [FIGHT_FRAME.x0, FIGHT_FRAME.x1];
  const rows = m.side === 2 ? [screen.y - 8, FIGHT_FRAME.y0] : [screen.y - 8, 262];
  const wrap = (v, [a, b]) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const x = wrap(m.x + vx * m.speed * t + 3 * Math.sin(t * 0.7 + m.phase), band);
  const y = wrap(m.y + vy * m.speed * t + 2 * Math.cos(t * 0.53 + m.phase), rows);
  const glow = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.9 * m.speed + m.phase));
  return { x, y, glow };
}
