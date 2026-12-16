// Pixel silhouettes and flight paths shared by the playable arena and the art review.
import cels from '../../../assets/melee/ordnance/cels.json';

const n = Math.round;
const cap = (x) => Math.max(0, Math.min(1, x));
const shotAliases = { bell: 'shard', glass: 'shard', bead: 'ball', kite: 'dart', reel: 'hook' };
const shotPalette = { shard: 0xffcc9d, dart: 0xd7e6c8, ember: 0xeeac72, ball: 0xd3bfa3,
  hook: 0xf4dbb3, disc: 0xdac9aa, barb: 0xb7c791, spike: 0xffdfbc, spark: 0xffdeb7,
  ribbon: 0xebc9a9, water: 0xbce4db, ink: 0xcbbbd5 };

export function pathAt(source, target, u, travel) {
  const v = cap(u);
  const x = source.x + (target.x - source.x) * v;
  let y = source.y + (target.y - source.y) * v;
  if (travel === 'bead') {
    y -= (1 - v) * 16 * Math.abs(Math.sin(v * Math.PI * 3));
  } else if (travel === 'kite' || travel === 'arc') {
    y -= (travel === 'kite' ? 32 : 25) * Math.sin(Math.PI * v);
  } else if (travel === 'skip' || travel === 'slide') {
    y += 14 * Math.sin(Math.PI * v) - (travel === 'skip' ? 12 * Math.abs(Math.sin(Math.PI * 3 * v)) : 0);
  } else if (travel === 'beam') {
    y -= (v < .55 ? v/.55 : (1-v)/.45) * 23;
  }
  return { x: n(x), y: n(y) };
}

/** The gate archer uses the same projected curve during aim and in flight. */
export function arrowPathAt(source, target, u, profile) {
  const height = profile === 'drop' ? 34 : profile === 'sweep' ? 14 : 4;
  return {
    x: source.x + (target.x - source.x) * u,
    y: source.y + (target.y - source.y) * u - Math.sin(u * Math.PI) * height,
  };
}

const turnCount = 16;
const stamps = new Map();
const upright = new Set(['ball', 'ballast', 'brineBubble', 'clod', 'disc', 'emberCage', 'hollowRing',
  'magnet', 'scrapPlate', 'spool', 'woodenBall']);
const materialPalettes = new Map();

function mix(a, b, ratio) {
  let color = 0;
  for (const shift of [0, 8, 16]) {
    const ca = a >> shift & 255;
    const cb = b >> shift & 255;
    color |= n(ca + (cb - ca) * ratio) << shift;
  }
  return color;
}

function palette(ink) {
  if (!materialPalettes.has(ink)) {
    materialPalettes.set(ink, [0, 0x17141d, mix(0x241c2a, ink, 0.40), mix(0x211923, ink, 0.78),
      mix(ink, 0xffe9cc, 0.38), mix(ink, 0xfff5dc, 0.76), mix(0x383141, ink, 0.57)]);
  }
  return materialPalettes.get(ink);
}

export function shotMaterial(pattern) {
  const supplied = pattern.displayShot?.kind ?? pattern.shot ?? shotAliases[pattern.travel];
  const kind = Object.hasOwn(cels, supplied) ? supplied : 'shard';
  const hex = pattern.displayShot?.ink ?? pattern.ink;
  const ink = hex ? Number.parseInt(hex.slice(1), 16) : shotPalette[kind];
  return { kind, ink: Number.isFinite(ink) ? ink : 0xffcc9d };
}

// Inverse nearest-neighbour rotation, then pack adjacent pixels of the same
// colour in one span. Registration is at the leading tip or the mass centre.
function stamp(kind, angle) {
  const turn = upright.has(kind) ? 0 : (n(angle / (2 * Math.PI) * turnCount) + turnCount) % turnCount;
  const key = `${kind}:${turn}`;
  if (stamps.has(key)) return stamps.get(key);
  const [ax, ay, rows] = cels[kind];
  const radius = Math.ceil(Math.hypot(Math.max(ax, rows[0].length - 1 - ax), Math.max(ay, rows.length - 1 - ay)));
  const rad = turn / turnCount * Math.PI * 2;
  const [c, s] = [Math.cos(rad), Math.sin(rad)];
  const groups = Array.from({ length: 7 }, () => []);
  for (let y = -radius; y <= radius; y++) {
    let color = 0;
    let start = -radius;
    for (let x = -radius; x <= radius + 1; x++) {
      const pixel = x <= radius ? Number(rows[n(y * c - x * s) + ay]?.[n(x * c + y * s) + ax] ?? 0) : 0;
      if (pixel === color) continue;
      if (color) groups[color].push([start, y, x - start]);
      color = pixel;
      start = x;
    }
  }
  stamps.set(key, groups);
  return groups;
}

export function drawShot(trace, at, behind, pattern, strong = false) {
  const { kind, ink } = shotMaterial(pattern);
  const colors = palette(ink);
  const angle = Math.atan2(at.y - behind.y, at.x - behind.x);
  const x = n(at.x), y = n(at.y);
  const groups = stamp(kind, angle);
  if (strong) {
    // Short hot pixels around an elite shot, preserving its material silhouette.
    for (const [dx, dy] of [[-8, -5], [6, -5], [-9, 4], [7, 5]]) {
      trace.rect(x + dx, y + dy, 2, 1).rect(x + dx, y + dy, 1, 2);
    }
    trace.fill(0xffffcf);
  }
  for (let i = 1; i < groups.length; i++) {
    if (!groups[i].length) continue;
    for (const [dx, dy, w] of groups[i]) trace.rect(x + dx, y + dy, w, 1);
    trace.fill(colors[i]);
  }
}

export const flightArrow = {
  meta: { duration: 1, loop: true },
  draw(painter, t, { colors, showWake, hostile }) {
    const [ax, ay, rows] = cels.arrow;
    if (showWake) {
      // The fletching crosses dark hair and pale metal in a few frames.
      // A narrow wake keeps its direction readable on both backgrounds.
      if (hostile) {
        const k = Math.min(1, t * 9);
        painter.glowLine(-34, 0, -5, 0, 3, colors[6], .55 * k);
        painter.line(-27, 0, -10, 0, colors[5], .74 * k);
        painter.glow(0, 0, 5, colors[5], .54 * k);
      }
      painter.line(-37, 0, -27, 0, colors[2], 0.62);
      painter.line(-30, -3, -21, -3, colors[4], 0.45);
      painter.dot(-16, 4, colors[3], 0.48);
      if (t < 0.08) painter.dot(0, -2, colors[5]);
    }
    painter.sprite(rows, colors, -ax, -ay);
  },
};

export function drawChain(trace, a, b, u) {
  const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count;
    const x = n(a.x + (b.x - a.x) * f);
    const y = n(a.y + (b.y - a.y) * f + 8 * Math.sin(Math.PI * f) * Math.sin(Math.PI * u));
    if (i % 2) {
      trace.rect(x - 2, y - 2, 4, 4).fill(0x211921);
      trace.rect(x - 1, y - 1, 2, 2).fill(0xb39b80);
    } else {
      trace.rect(x - 3, y - 1, 6, 3).fill(0x211921);
      trace.rect(x - 2, y - 1, 4, 1).rect(x - 2, y + 1, 4, 1).fill(0x91795f);
      trace.rect(x - 2, y - 1, 2, 1).fill(0xe5cca1);
    }
  }
}

export function drawReflectionGuide(trace, source, target, color) {
  const bend = pathAt(source, target, .55, 'beam');
  const ink = Number.parseInt(color.slice(1), 16);
  for (const [start, end] of [[source, bend], [bend, target]]) {
    const count = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 9));
    for (let index = 1; index < count; index++) {
      const x = n(start.x + (end.x - start.x) * index / count);
      const y = n(start.y + (end.y - start.y) * index / count);
      trace.rect(x, y, 2, 1).fill({ color: ink, alpha: .74 });
    }
  }
  trace.poly([bend.x-3,bend.y,bend.x,bend.y-3,bend.x+3,bend.y,bend.x,bend.y+3])
    .stroke({ color: ink, width: 1, alpha: .85 });
}
