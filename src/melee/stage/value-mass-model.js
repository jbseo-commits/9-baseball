// Pure model of an arena's value masses (trial A of docs/melee/CHRONO-SEOUL-FRAME-ANALYSIS.ko.md §8): a dark frame
// (sky and ceiling, the near floor, the far sides) and a thin haze over the busy middle of the painted backdrop,
// cleared by light pools where the fighters stand and where the painting's own lights burn. The fighters, their
// marks and every light glow sit above it, so the scene reads as a few big lights and darks instead of an even field
// of detail. No Pixi here: every number is deterministic and testable. Coordinates are the 480x270 backdrop's own.
// The trial started on the foundry; every arena now has a preset (가안, 2026-12-15).

// The frame and haze ranges every arena shares (가안): the plan camera shows y >= 37, the fighters stand on y ~200,
// so the dark top ends above their heads, the haze lies behind their bodies and the near floor darkens toward the lens.
const LAYOUT = {
  top: { y0: 20, y1: 104, alpha: 0.88, ease: 0.8 },
  front: { y0: 214, y1: 262, alpha: 0.7 },
  sides: { from: 110, to: 210, alpha: 0.6 }, // distance from the centre line where the darkening starts / is full
  mid: { y0: 88, y1: 212, edge: 18, alpha: 0.44 },
  steps: 6,
};

/**
 * Trial presets (가안), one per arena. Each picks a frame black and a haze from its own painting (the haze is a
 * desaturated version of the air already painted there, never an enemy family's colour) and keeps light pools on
 * the painting's own lights: moons, fires, lamps, the lit gate. Arenas without a preset draw exactly as before.
 */
const ROAD = {
  ...LAYOUT,
  top: { ...LAYOUT.top, alpha: 0.66 },
  mid: { ...LAYOUT.mid, alpha: 0.29 },
  sides: { ...LAYOUT.sides, alpha: 0.46 },
};

export const VALUE_MASS = {
  cinder: {
    ...ROAD, frame: 0x10080a, haze: 0x58474a,
    pools: [
      { x: 404, y: 167, rx: 72, ry: 64, keep: 0.97 },
      { x: 50, y: 183, rx: 45, ry: 30, keep: 0.9 },
    ],
  },
  ashroad: {
    ...ROAD, frame: 0x0e0910, haze: 0x4d4554,
    pools: [
      { x: 90, y: 108, rx: 56, ry: 52, keep: 0.96 },
      { x: 408, y: 65, rx: 104, ry: 44, keep: 0.95 },
    ],
  },
  causeway: {
    ...ROAD, frame: 0x06081a, haze: 0x394259,
    pools: [
      { x: 412, y: 141, rx: 46, ry: 92, keep: 0.94 },
      { x: 90, y: 30, rx: 43, ry: 44, keep: 0.95 },
      { x: 91, y: 164, rx: 40, ry: 52, keep: 0.88 },
    ],
  },
  quarry: {
    ...ROAD, frame: 0x040f12, haze: 0x364f50,
    pools: [
      { x: 60, y: 94, rx: 62, ry: 88, keep: 0.95 },
      { x: 427, y: 125, rx: 64, ry: 96, keep: 0.95 },
    ],
  },
  flats: {
    ...ROAD, frame: 0x060c16, haze: 0x40515e,
    pools: [
      { x: 78, y: 64, rx: 64, ry: 64, keep: 0.97 },
      { x: 78, y: 187, rx: 34, ry: 52, keep: 0.9 },
    ],
  },
  ironmile: {
    ...ROAD, frame: 0x0f0814, haze: 0x57465c,
    pools: [
      { x: 380, y: 85, rx: 62, ry: 66, keep: 0.94 },
      { x: 76, y: 158, rx: 46, ry: 54, keep: 0.94 },
    ],
  },
  kiln: {
    ...LAYOUT,
    frame: 0x0c0806, // soot black for the top, the sides and the floor
    haze: 0x5a4a40, // grey smoke lit from behind: one lighter mass the dark hero reads against, not the clay brown of the kiln beasts
    pools: [
      { x: 420, y: 140, rx: 80, ry: 86, keep: 0.95 }, // the furnace mouth and its spill on the floor
      { x: 100, y: 40, rx: 42, ry: 36, keep: 0.85 }, // the moon
    ],
  },
  gate: {
    ...LAYOUT,
    frame: 0x06090e, // night blue-black
    haze: 0x3a4858, // the painted rain mist, greyed
    sides: { ...LAYOUT.sides, alpha: 0.5 },
    pools: [
      { x: 108, y: 38, rx: 40, ry: 34, keep: 0.85 }, // the moon
      { x: 378, y: 122, rx: 44, ry: 56, keep: 0.8 }, // the lit gate and its lightning
      { x: 280, y: 178, rx: 36, ry: 32, keep: 0.95 }, // brazier on the left of the stair
      { x: 401, y: 178, rx: 36, ry: 32, keep: 0.95 }, // brazier on the right of the stair
    ],
  },
  high: {
    ...LAYOUT,
    frame: 0x0b070d, // plum black under the red sky
    haze: 0x4a3c4e, // the dusk haze over the far castle, greyed
    // the red sky is this arena's big light mass: press it lightly and let the towers, sides and floor carry the dark
    top: { ...LAYOUT.top, alpha: 0.5 },
    sides: { ...LAYOUT.sides, alpha: 0.7 },
    front: { ...LAYOUT.front, alpha: 0.8 },
    pools: [
      { x: 135, y: 40, rx: 40, ry: 34, keep: 0.85 }, // the moon
      { x: 64, y: 178, rx: 50, ry: 48, keep: 0.95 }, // the left brazier and the tower it lights
      { x: 417, y: 178, rx: 50, ry: 48, keep: 0.95 }, // the right brazier and the tower it lights
    ],
  },
  grave: {
    ...LAYOUT,
    frame: 0x060709, // cold black
    haze: 0x444a50, // the graveyard ground fog
    // the moonlit cloud is the light mass here; the dead trees at both edges and the near floor carry the dark
    top: { ...LAYOUT.top, alpha: 0.5 },
    sides: { ...LAYOUT.sides, alpha: 0.75 },
    front: { ...LAYOUT.front, alpha: 0.8 },
    pools: [
      { x: 128, y: 48, rx: 40, ry: 34, keep: 0.85 }, // the moon
      { x: 342, y: 138, rx: 56, ry: 50, keep: 0.9 }, // the chapel door and its two lamps
    ],
  },
  ash: {
    ...LAYOUT,
    frame: 0x0c0504, // ember black
    haze: 0x4c3e3a, // ash smoke
    front: { ...LAYOUT.front, y0: 220 },
    pools: [
      { x: 290, y: 34, rx: 44, ry: 34, keep: 0.8 }, // the eclipse ring
      { x: 131, y: 159, rx: 30, ry: 34, keep: 0.9 }, // the four lanterns the stage lights
      { x: 208, y: 159, rx: 30, ry: 34, keep: 0.9 },
      { x: 305, y: 159, rx: 30, ry: 34, keep: 0.9 },
      { x: 380, y: 159, rx: 30, ry: 34, keep: 0.9 },
    ],
  },
  camp: {
    ...LAYOUT,
    frame: 0x080608, // night black
    haze: 0x3c3842, // smoke from the fire, greyed
    pools: [
      { x: 158, y: 178, rx: 96, ry: 70, keep: 0.95 }, // the campfire and its ring of light on the stones
      { x: 384, y: 178, rx: 40, ry: 36, keep: 0.85 }, // the forge
      { x: 296, y: 38, rx: 30, ry: 28, keep: 0.8 }, // the moon
    ],
  },
};

export const massPresetFor = (backdropKey) => VALUE_MASS[backdropKey] ?? null;

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** How much of a light pool's clearing reaches (x, y): 1 at its centre, 0 past its rim. */
export function poolKeep(pools, x, y) {
  let keep = 0;
  for (const p of pools) {
    const d = ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2;
    if (d < 1) keep = Math.max(keep, p.keep * (1 - d) ** 0.7);
  }
  return keep;
}

/**
 * The two shades at one backdrop pixel before dithering (each 0..1): `haze`, the mid-value air laid first, and
 * `frame`, the dark mass laid over it. `alpha` is how much of the painting the pair covers together.
 */
export function massAt(preset, x, y, W = 480) {
  const { top, front, sides, mid, pools } = preset;
  const t = top.alpha * clamp01((top.y1 - y) / (top.y1 - top.y0)) ** (top.ease ?? 1);
  const f = front.alpha * clamp01((y - front.y0) / (front.y1 - front.y0));
  const s = sides.alpha * clamp01((Math.abs(x - W / 2) - sides.from) / (sides.to - sides.from));
  const inMid = Math.min(clamp01((y - mid.y0) / mid.edge), clamp01((mid.y1 - y) / mid.edge));
  const open = 1 - poolKeep(pools, x, y);
  const frame = (1 - (1 - t) * (1 - f) * (1 - s)) * open;
  const haze = mid.alpha * inMid * open;
  return { frame, haze, alpha: 1 - (1 - frame) * (1 - haze) };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * One shade (`'haze'` or `'frame'`) as RGBA bytes (W x H) in its own flat colour, its alpha in `steps` hard levels
 * with ordered-dither edges, so the layer reads as pixel shading, not a blur.
 */
export function massPixels(preset, layer, W = 480, H = 270) {
  const bytes = new Uint8ClampedArray(W * H * 4);
  const { steps } = preset;
  const color = layer === 'haze' ? preset.haze : preset.frame;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = massAt(preset, x, y, W)[layer];
      const level = a * steps;
      const step = Math.min(steps, Math.floor(level) + ((level % 1) * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0));
      if (!step) continue;
      const i = (y * W + x) * 4;
      bytes[i] = (color >> 16) & 255; bytes[i + 1] = (color >> 8) & 255; bytes[i + 2] = color & 255;
      bytes[i + 3] = Math.round((255 * step) / steps);
    }
  }
  return bytes;
}

const lum = (c) => (0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255)) / 255;

/**
 * The multiply tint for a scenery sprite centred at (x, y) on a band above the shades (midground props, foreground
 * framing): it darkens as much as the dark frame would darken the painting under it, so props do not glow in the
 * dark. The haze only flattens detail, so it does not tint.
 */
export function massTint(preset, x, y, W = 480) {
  const { frame } = massAt(preset, x, y, W);
  const g = Math.round(255 * (1 - frame * (1 - lum(preset.frame))));
  return (g << 16) | (g << 8) | g;
}

/** The opacity a midground prop keeps at (x, y): it sinks into the haze like the painting under it (가안 0.8). */
export function massFade(preset, x, y, W = 480) {
  return 1 - 0.8 * massAt(preset, x, y, W).haze;
}
