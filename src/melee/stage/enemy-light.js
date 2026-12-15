// Selective value corrections from the enemy art audit. Applied once on the
// stage's private texture. Alpha, sockets, preview art and atlas files stay intact.
const groups = {
  relief: ['BELL-B01', 'KILN-B01', 'KILN-E03', 'KILN-N01', 'TIDE-N04', 'GLASS-N04', 'NAIL-E01'],
  sail: ['KITE-B01', 'KITE-E01', 'KITE-E02', 'KITE-E03', 'KITE-N04', 'BELL-E01'],
  soot: ['ASH-N02', 'ASH-E01', 'ASH-E02'],
  glint: ['ROOT-N04', 'TIDE-E02', 'TIDE-N02', 'NAIL-N02', 'TIDE-B01'],
};
const profiles = new Map(Object.entries(groups).flatMap(([group, ids]) => ids.map(id => [id, group])));
export const enemyProfile = id => profiles.get(id);

// Preserve the light-facing sky edge. On the shaded side give thin contours
// an ink edge. On metal deepen the recesses bordering a highlight, not a wash
// over the whole boss. Suppress only isolated highlights inside busy materials.
export function gradeEnemy(pixels, width, height, cell, profile) {
  if (!profile) return;
  const lum = new Uint8Array(width * height);
  for (let i = 0; i < lum.length; i++) {
    const k = 4 * i;
    lum[i] = (54 * pixels[k] + 183 * pixels[k + 1] + 19 * pixels[k + 2]) >> 8;
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x, k = i * 4;
    if (!pixels[k + 3]) continue;
    const l = lum[i], b = i + width;
    const right = x % cell !== cell - 1 && x + 1 < width && pixels[k + 7];
    const left = x % cell && pixels[k - 1];
    const up = y % cell && pixels[k - width * 4 + 3];
    const down = y % cell !== cell - 1 && y + 1 < height && pixels[b * 4 + 3];
    const interior = left && right && up && down;
    let shift = 0;
    if (profile === 'sail') {
      if ((!right || !down) && up && left && l > 65) shift = -Math.min(54, (l - 55) * .52);
    } else if (profile === 'glint') {
      if (interior) {
        const neighbour = Math.max(lum[i-1], lum[i+1], lum[i-width], lum[b]);
        if (l > neighbour + 52) shift = -Math.min(31, (l - neighbour - 52) * .5);
      }
    } else if (profile === 'soot') {
      // Keep the lit wick orange, and expose the planes of the shield and coat.
      if (l > 24 && l < 188) shift = Math.max(-9, Math.min(17, (l - 65) * .28, (188 - l) * .65));
    } else if (interior && l > 24 && l < 192) {
      const a = Math.max(lum[i-1], lum[i+1], lum[i-width], lum[b]);
      const z = Math.min(lum[i-1], lum[i+1], lum[i-width], lum[b]);
      const cavity = Math.max(0, Math.min(19, (a - l - 12) * .43));
      const lip = Math.max(0, Math.min(12, (l - z - 15) * .28));
      shift = lip - cavity + Math.max(-6, Math.min(8, (l - 93) * .12));
    }
    if (Math.abs(shift) < .5) continue;
    const d = Math.round(shift);
    pixels[k] += d;
    pixels[k + 1] += d;
    pixels[k + 2] += d;
  }
}
