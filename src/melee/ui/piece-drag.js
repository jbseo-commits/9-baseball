import { isOrthogonal, shapeCells } from '../engine/index.js';

// A placed card is a piece on the body's 3x3: the finger picks it up by any of its cells and slides it, the way a
// tile is moved on a board. These helpers are pure so the gesture can be tested without a screen.

const row = (z) => Math.floor(z / 3);
const col = (z) => z % 3;
const clamp = (v) => Math.max(0, Math.min(2, v));

/** The placed card whose footprint holds `zone` (the one placed last is on top), or null. */
export function pieceAt(covers, shapeOf, zone) {
  for (let i = covers.length - 1; i >= 0; i -= 1) {
    if (shapeCells(shapeOf(covers[i].source), covers[i].zone).includes(zone)) return covers[i];
  }
  return null;
}

/**
 * Where a card's centre goes when the finger that grabbed it at cell `grab` (centre then at `anchor`) is over
 * `finger`: the grabbed cell stays under the finger, and the centre stops at the body's edge.
 */
export function dragAnchor(anchor, grab, finger) {
  return clamp(row(finger) - (row(grab) - row(anchor))) * 3 + clamp(col(finger) - (col(grab) - col(anchor)));
}

/**
 * The covers with `source` moved to `zone` (null takes it off the body). A card already on the body keeps its place in
 * the order, so moving it, or putting it back where it was, never changes which cards CONNECT; a new card goes last.
 */
export function placeAt(covers, source, zone) {
  const i = covers.findIndex((c) => c.source === source);
  if (zone == null) return i < 0 ? covers : covers.filter((c) => c.source !== source);
  if (i < 0) return [...covers, { source, zone }];
  if (covers[i].zone === zone) return covers;
  return covers.map((c, j) => (j === i ? { source, zone } : c));
}

/** Neighbouring cells of a footprint, joined so a cross or a row reads as one piece on the body. */
export function footprintSpokes(shape, anchor) {
  const cells = shapeCells(shape, anchor);
  const spokes = [];
  cells.forEach((a, i) => cells.slice(i + 1).forEach((b) => { if (isOrthogonal(a, b)) spokes.push([a, b]); }));
  return spokes;
}
