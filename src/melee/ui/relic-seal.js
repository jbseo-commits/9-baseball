// 규칙 유물 도장 (가안 2026-12-16): a 32px pixel seal with an engraved game-icons mark,
// drawn once per relic so it sits beside the 32px pixel relic sprites (icons.png) at the same density.
import { RELIC_GLYPH, glyphPaths } from './glyphs.js';

export const SEAL_SIZE = 32;
const C = (SEAL_SIZE - 1) / 2;
const RIM_OUT = 15.4;
const RIM_IN = 13.1;
const MARK = 20; // px the mark spans inside the field
const MARK_AT = (SEAL_SIZE - MARK) / 2;

// Outline, rim (lit/mid/shade), field (top/bottom), mark (light/body/shade) and the cut shadow.
export const SEAL_INK = Object.freeze({
  outline: [24, 15, 9],
  rimLit: [236, 205, 132], rim: [196, 152, 80], rimShade: [118, 82, 40],
  fieldTop: [58, 41, 27], fieldLow: [26, 18, 12],
  markLit: [250, 228, 166], mark: [222, 182, 102], markShade: [150, 108, 52],
  cut: [10, 6, 4],
});

/**
 * Pure: colours a seal from a glyph mask (Uint8Array, 1 where the mark covers a pixel).
 * The rim takes light from the upper left; the mark is cut into the field with a shadow below-right.
 */
export function sealPixels(mask, size = SEAL_SIZE) {
  const out = new Uint8ClampedArray(size * size * 4);
  const on = (x, y) => x >= 0 && y >= 0 && x < size && y < size && mask[y * size + x] === 1;
  const put = (i, [r, g, b], a = 255) => { out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = a; };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const dx = x - C;
      const dy = y - C;
      const r = Math.hypot(dx, dy);
      if (r > RIM_OUT) continue;
      if (r > RIM_OUT - 1) { put(i, SEAL_INK.outline); continue; }
      if (r > RIM_IN) {
        // Upper-left of the ring catches the light, lower-right falls into shade.
        const lit = -(dx + dy) / (r || 1);
        put(i, lit > 0.45 ? SEAL_INK.rimLit : lit < -0.45 ? SEAL_INK.rimShade : SEAL_INK.rim);
        continue;
      }
      if (r > RIM_IN - 1) { put(i, SEAL_INK.outline); continue; }
      if (on(x, y)) {
        const edgeLit = !on(x - 1, y) || !on(x, y - 1);
        const edgeShade = !on(x + 1, y) || !on(x, y + 1);
        put(i, edgeLit && !edgeShade ? SEAL_INK.markLit : edgeShade && !edgeLit ? SEAL_INK.markShade : SEAL_INK.mark);
        continue;
      }
      if (on(x - 1, y - 1)) { put(i, SEAL_INK.cut); continue; }
      const t = (y - (C - RIM_IN)) / (RIM_IN * 2);
      const [a, b] = [SEAL_INK.fieldTop, SEAL_INK.fieldLow];
      put(i, a.map((v, k) => Math.round(v + (b[k] - v) * Math.min(1, Math.max(0, t)))));
    }
  }
  return out;
}

const cache = new Map();

/** A data URL of the relic's seal, or null where there is no canvas (tests, very old browsers). */
export function relicSealUrl(id) {
  if (cache.has(id)) return cache.get(id);
  const paths = glyphPaths(RELIC_GLYPH[id]);
  let url = null;
  try {
    if (paths.length && typeof document !== 'undefined' && typeof Path2D !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = SEAL_SIZE;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.setTransform(MARK / 512, 0, 0, MARK / 512, MARK_AT, MARK_AT);
        for (const d of paths) ctx.fill(new Path2D(d));
        const alpha = ctx.getImageData(0, 0, SEAL_SIZE, SEAL_SIZE).data;
        const mask = new Uint8Array(SEAL_SIZE * SEAL_SIZE);
        for (let p = 0; p < mask.length; p++) mask[p] = alpha[p * 4 + 3] >= 112 ? 1 : 0;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.putImageData(new ImageData(sealPixels(mask), SEAL_SIZE, SEAL_SIZE), 0, 0);
        url = canvas.toDataURL('image/png');
      }
    }
  } catch {
    url = null;
  }
  cache.set(id, url);
  return url;
}
