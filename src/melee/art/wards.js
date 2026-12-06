// Presentation only. The engine uses the same row-major nine zones for coverage and damage.
export const wardPose = (zone) => `hero-ward-${zone}`;

/** Cross a shared middle ward before a long change of height or side. */
export function wardRoute(from, to) {
  if (from == null || from === to) return [to];
  const r0 = Math.floor(from / 3), r1 = Math.floor(to / 3);
  const c0 = from % 3, c1 = to % 3;
  if (Math.max(Math.abs(r0 - r1), Math.abs(c0 - c1)) < 2) return [to];
  const middle = Math.round((r0 + r1) / 2) * 3 + Math.round((c0 + c1) / 2);
  return [middle, to];
}

// An ordinary block sends the arrow wide of the archer. High cuts carry it up and low cuts skip it down.
export const WARD_DEFLECT = [
  [18, -54], [33, -62], [61, -52],
  [14, -36], [31, -41], [62, -32],
  [16, 30], [28, 38], [58, 35],
];
