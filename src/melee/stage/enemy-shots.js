// Roster enemy projectiles and ground marks, drawn as code each frame. The shapes, travels and palette are lifted
// from GPT's enemy-roster review page (docs/melee/enemy-roster/review.js: pathAt, drawShot, drawChain, floorMark) so
// the game shows each enemy's shot the way its art pack was reviewed. Pure drawing: no rules here.

const n = Math.round;
const cap = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));

export const GROUND_TRAVELS = new Set(['ring', 'stamp', 'ridge', 'cross']);
export const TETHER_TRAVELS = new Set(['return', 'reel']);
const SHOT_ALIASES = { bell: 'shard', glass: 'shard', bead: 'ball', kite: 'dart', reel: 'hook' };
const SHOT_PALETTE = {
  shard: 0xffcc9d, dart: 0xd7e6c8, ember: 0xeeac72, ball: 0xd3bfa3, hook: 0xf4dbb3, disc: 0xdac9aa, barb: 0xb7c791,
  spike: 0xffdfbc, spark: 0xffdeb7, ribbon: 0xebc9a9, water: 0xbce4db, ink: 0xcbbbd5,
};

export const shotKind = (style) => style.shot ?? SHOT_ALIASES[style.travel] ?? 'dart';
export const inkOf = (style, kind = shotKind(style)) => (style.ink ? Number.parseInt(style.ink.slice(1), 16) : SHOT_PALETTE[kind] ?? 0xe8dcc8);

/** A point along a travel at u (0..1) from source to target. */
export function pathAt(source, target, u, travel) {
  const v = cap(u);
  const x = source.x + (target.x - source.x) * v;
  let y = source.y + (target.y - source.y) * v;
  if (travel === 'bead') y -= (1 - v) * 16 * Math.abs(Math.sin(v * Math.PI * 3));
  else if (travel === 'kite' || travel === 'arc' || travel === 'bell') y -= (travel === 'kite' ? 32 : 25) * Math.sin(Math.PI * v);
  else if (travel === 'skip' || travel === 'slide') y += 14 * Math.sin(Math.PI * v) - (travel === 'skip' ? 12 * Math.abs(Math.sin(Math.PI * 3 * v)) : 0);
  else if (travel === 'beam') y -= (v < 0.55 ? v / 0.55 : (1 - v) / 0.45) * 23;
  else if (travel === 'cone') y -= 6 * Math.sin(Math.PI * v);
  return { x: n(x), y: n(y) };
}

/** One projectile at `at`, its tail toward `behind`. */
export function drawShot(g, at, behind, kind, ink) {
  const angle = Math.atan2(behind.y - at.y, behind.x - at.x);
  const length = ['seedPod', 'ashRibbon', 'shellSpine'].includes(kind) ? 15 : ['dart', 'spike', 'barb'].includes(kind) ? 12 : 7;
  const tail = { x: n(at.x + Math.cos(angle) * length), y: n(at.y + Math.sin(angle) * length) };
  const side = { x: -Math.sin(angle) * 2, y: Math.cos(angle) * 2 };
  if (kind === 'ballast') {
    g.poly([at.x - 5, at.y - 2, at.x - 3, at.y - 5, at.x + 3, at.y - 5, at.x + 6, at.y - 1, at.x + 4, at.y + 5, at.x - 3, at.y + 6, at.x - 6, at.y + 2]).fill(0x342d2d).stroke({ color: 0x19191c, width: 1 });
    g.rect(at.x - 3, at.y - 3, 4, 2).fill(ink);
    g.rect(at.x - 4, at.y, 1, 2).fill(ink);
    g.rect(at.x + 1, at.y - 6, 3, 2).fill(0xa78560);
  } else if (kind === 'hollowRing') {
    const outline = [at.x - 5, at.y - 2, at.x - 2, at.y - 5, at.x + 2, at.y - 5, at.x + 5, at.y - 2, at.x + 5, at.y + 2, at.x + 2, at.y + 5, at.x - 2, at.y + 5, at.x - 5, at.y + 2];
    g.poly(outline).stroke({ color: 0x211b1e, width: 4 });
    g.poly(outline).stroke({ color: ink, width: 2 });
    g.moveTo(at.x - 4, at.y - 2).lineTo(at.x - 2, at.y - 4).lineTo(at.x + 1, at.y - 4).stroke({ color: 0xefddbc, width: 1 });
  } else if (kind === 'magnet' || kind === 'clod') {
    const sideInk = kind === 'clod' ? 0x734b39 : 0x3c3937;
    g.poly([at.x - 4, at.y - 4, at.x + 3, at.y - 5, at.x + 5, at.y - 2, at.x + 4, at.y + 4, at.x - 3, at.y + 5, at.x - 5, at.y + 2]).fill(sideInk).stroke({ color: 0x201d1e, width: 1 });
    g.poly([at.x - 3, at.y - 3, at.x + 2, at.y - 4, at.x + 3, at.y, at.x - 3, at.y + 1]).fill(ink);
    g.rect(at.x - 3, at.y - 2, 1, 2).fill(0xe3d8c4);
  } else if (kind === 'spool') {
    g.ellipse(at.x + 3, at.y + 1, 5, 4).fill(0x493728).stroke({ color: 0x231d1b, width: 1 });
    g.ellipse(at.x, at.y, 5, 4).fill(ink).stroke({ color: 0x271f1d, width: 1 });
    g.ellipse(at.x, at.y, 2, 1.6).fill(0x2b2324);
    g.rect(at.x - 3, at.y - 2, 3, 1).fill(0xd7b88d);
  } else if (kind === 'tetherHook') {
    const points = [[6, 1], [0, 1], [-3, 0], [-4, -2], [-2, -4], [1, -4]];
    const outline = points.flatMap(([along, across]) => [
      n(at.x + along * Math.cos(angle) - across * Math.sin(angle)),
      n(at.y + along * Math.sin(angle) + across * Math.cos(angle)),
    ]);
    g.poly(outline, false).stroke({ color: 0x211a1d, width: 4 });
    g.poly(outline, false).stroke({ color: ink, width: 2 });
  } else if (kind === 'ball' || kind === 'ember' || kind === 'water') {
    g.circle(at.x, at.y, kind === 'ball' ? 3 : 4).fill(0x282024);
    g.circle(at.x, at.y - 1, 2.4).fill(ink);
    g.rect(at.x - 1, at.y - 2, 2, 1).fill(0xffeed5);
    if (kind === 'ember') g.rect(tail.x, tail.y, 3, 2).fill({ color: ink, alpha: 0.65 });
  } else if (kind === 'hook') {
    g.moveTo(tail.x + side.x, tail.y + side.y).lineTo(at.x, at.y).lineTo(at.x - side.x, at.y - side.y).lineTo(tail.x - side.x, tail.y - side.y).stroke({ color: ink, width: 2 });
  } else if (kind === 'disc') {
    g.ellipse(at.x, at.y, 5, 2.3).stroke({ color: ink, width: 2 });
    g.rect(at.x - 2, at.y, 3, 1).fill(0x1f1921);
  } else if (kind === 'spark' || kind === 'ribbon' || kind === 'ink') {
    g.poly([at.x - 3, at.y, at.x, at.y - 3, tail.x + side.x * 2, tail.y + side.y * 2, tail.x, tail.y, tail.x - side.x * 2, tail.y - side.y * 2]).fill({ color: ink, alpha: 0.86 });
    g.rect(at.x - 1, at.y, 3, 2).fill(0xffead2);
  } else {
    g.poly([at.x, at.y, tail.x + side.x, tail.y + side.y, tail.x, tail.y, tail.x - side.x, tail.y - side.y]).fill(ink).stroke({ color: 0x252122, width: 0.9 });
  }
}

/** The cable behind a tethered shot (hooks and reels that come back). */
export function drawChain(g, a, b, u) {
  const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const x = n(a.x + (b.x - a.x) * f);
    const y = n(a.y + (b.y - a.y) * f + 10 * Math.sin(Math.PI * f) * Math.sin(Math.PI * u));
    g.rect(x, y, i % 2 ? 4 : 2, 2).fill(i % 2 ? 0x92765f : 0xc6ad86);
  }
}

/** A ground attack's mark under the target, then its burst (burst 0..1 after the release). */
export function floorMark(g, burstG, travel, x, y, burst, ink) {
  const width = travel === 'ring' ? 26 : 15;
  const color = ink ?? (burst > 0 ? 0xffbd7e : 0xe6c4a0);
  if (travel === 'cross') {
    g.moveTo(x - 21, y - 9).lineTo(x + 23, y + 8).moveTo(x - 23, y + 8).lineTo(x + 22, y - 9).stroke({ color, width: 2, alpha: 0.92 - burst * 0.5 });
  } else if (travel === 'ring') {
    for (const radius of [width - 8, width + burst * 7]) g.ellipse(x, y, radius, radius * 0.31).stroke({ color, width: 2, alpha: 0.85 - burst * 0.48 });
  } else {
    g.poly([x - width, y + 4, x - width + 5, y - 8, x + width, y - 8, x + width - 5, y + 4]).stroke({ color, width: 2, alpha: 1 - burst * 0.52 });
    g.moveTo(x - 8, y + 2).lineTo(x - 3, y - 6).moveTo(x + 2, y + 2).lineTo(x + 7, y - 6).stroke({ color, width: 1.5, alpha: 0.75 });
  }
  if (burst > 0 && burst < 1) {
    const rise = Math.sin(burst * Math.PI) * 19;
    for (const dx of [-9, 0, 9]) burstG.poly([x + dx - 2, y, x + dx, y - rise + Math.abs(dx) / 2, x + dx + 3, y]).fill({ color, alpha: 0.9 - burst * 0.5 });
  }
}
