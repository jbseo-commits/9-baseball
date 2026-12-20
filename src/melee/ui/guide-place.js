// Where the gate lesson card sits in landscape: centred in the widest stretch of its band that is clear of both heads and of
// the enemy's intent bubble, so a lesson never hides the archer or the 3x3 it is teaching. null keeps the stylesheet's place
// (portrait, or no stretch wide enough).

export const GUIDE_MIN_WIDTH = 210;

/**
 * All values are px from the root's left edge: hero / enemy are the head centres, heroReach the right edge of the hero's
 * upper body zones (where the placed-card badges sit). Returns { left (centre), width } or null.
 */
export function placeGuide({ width, hero, heroReach = hero, enemy, bubble }) {
  const edge = 12;
  const head = Math.max(24, width * 0.04); // half a head, with a little air
  const max = Math.min(350, width * 0.35); // the stylesheet's own width
  const blocks = [[hero - head, Math.max(hero + head, heroReach + 14)], [enemy - head, enemy + head]];
  if (bubble) blocks.push([bubble.left - 10, bubble.right + 10]);
  blocks.sort((a, b) => a[0] - b[0]);
  let best = null;
  let from = edge;
  for (const [start, end] of [...blocks, [width - edge, Infinity]]) {
    if (!best || start - from > best.end - best.start) best = { start: from, end: start };
    from = Math.max(from, end);
  }
  // At point-blank range a CONNECT badge can leave a narrow strip on the
  // right. Use the compact panel there instead of covering the target grid.
  const minimum = width <= 700 ? 168 : GUIDE_MIN_WIDTH;
  if (best.end - best.start < minimum) return null;
  return { left: (best.start + best.end) / 2, width: Math.floor(Math.min(max, best.end - best.start)) };
}
