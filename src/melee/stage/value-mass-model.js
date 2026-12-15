// Pure model of an arena's value masses (trial A of docs/melee/CHRONO-SEOUL-FRAME-ANALYSIS.ko.md §8): a dark frame
// (sky and ceiling, the near floor, the far sides) and a thin haze over the busy middle of the painted backdrop,
// cleared by light pools where the fighters stand and where the painting's own lights burn. The fighters, their
// marks and every light glow sit above it, so the scene reads as a few big lights and darks instead of an even field
// of detail. No Pixi here: every number is deterministic and testable. Coordinates are the 480x270 backdrop's own.

/** Trial presets (가안). Only the foundry has one; every other arena draws exactly as before. */
export const VALUE_MASS = {
  kiln: {
    frame: 0x0c0806, // soot black for the top, the sides and the floor
    haze: 0x5a4a40, // grey smoke lit from behind: one lighter mass the dark hero reads against, not the clay brown of the kiln beasts
    top: { y0: 20, y1: 104, alpha: 0.88, ease: 0.8 }, // above the fighters' heads (the plan camera shows y >= 37)
    front: { y0: 214, y1: 262, alpha: 0.7 }, // the floor plane, darkest nearest the camera
    sides: { from: 110, to: 210, alpha: 0.6 }, // distance from the centre line where the darkening starts / is full
    mid: { y0: 88, y1: 212, edge: 18, alpha: 0.44 },
    pools: [
      { x: 420, y: 140, rx: 80, ry: 86, keep: 0.95 }, // the furnace mouth and its spill on the floor
      { x: 100, y: 40, rx: 42, ry: 36, keep: 0.85 }, // the moon
    ],
    steps: 6,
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
