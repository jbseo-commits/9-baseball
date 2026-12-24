// Physical debris at the point of injury. The projectile keeps its own
// material. What comes out of the target belongs to the target instead.
import { Rng, hex } from '../../vendor/pixelfx/core/index.js';

const ramp = (...colors) => colors.map(hex);
export const inks = {
  blood: ramp('#1a101b', '#480f22', '#981532', '#e62b3b', '#ff8970'),
  sap:   ramp('#181520', '#38251c', '#8a551c', '#c19d26', '#fff19b'),
  ink:   ramp('#110e1e', '#30103e', '#673077', '#c053a7', '#ffd4df'),
  brine: ramp('#111524', '#173544', '#147180', '#32cbbe', '#dffff5'),
  brass: ramp('#1a111b', '#53261e', '#a35226', '#ffab35', '#fff1ac'),
  iron:  ramp('#131522', '#30283b', '#55627b', '#8bbbd5', '#fff2ce'),
  glass: ramp('#101728', '#194569', '#3a8d96', '#5cf0dc', '#ecffff'),
  kiln:  ramp('#1c101d', '#6c2326', '#cc3f1f', '#ff8927', '#fff1ac'),
};
const families = { BELL: 'brass', KILN: 'kiln', ASH: 'kiln', GLASS: 'glass', NAIL: 'iron',
  ROOT: 'sap', SCRIPT: 'ink', TIDE: 'brine', KITE: 'blood', REEL: 'blood' };
const housings = { 'REEL-B01': 'iron', 'REEL-N03': 'iron', 'SCRIPT-N04': 'blood', 'KILN-N04': 'blood' };
const hard = new Set(['brass', 'iron', 'glass', 'kiln']);

export function impactMaterial(id) {
  return housings[id] ?? families[id?.split('-')[0]] ?? 'blood';
}

// Pixi floor marks use RGB while the combat canvas stores ImageData bytes.
export function stainColors(material) {
  return inks[material].map(c => ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255));
}

// Incoming damage has an actual shot contact. A counter can arrive well
// after the parry, or combine several returns into one damaging cut. Its
// damage receipt is common to regular attacks, volleys and the finisher.
export function injury(c, enemyId) {
  const player = c.type === 'contact' && c.kind === 'hit';
  const enemy = c.type === 'number' && c.actor === 'archer';
  const damage = player ? c.playerDamage : enemy ? c.value : 0;
  if (!(damage > 0)) return null;
  const material = player ? 'blood' : impactMaterial(enemyId);
  const finisher = c.tone === 'finisher';
  const lethal = !!c.lethal;
  const graze = !!c.pierceGuard && !lethal;
  const deep = !graze && (lethal || finisher || c.tone === 'crit' || !!c.red || !!c.weight && c.weight !== 'light' || damage >= 10);
  // 피의 양은 피해 숫자만이 아니라 공격의 세기를 따른다. 피해가 작은 내려찍기에도 무게가 남는다
  const floor = c.weight === 'slam' ? 1.12 : c.weight === 'strong' ? .7 : 0;
  const force = lethal ? 1.45 : graze ? .22 : finisher ? 1.25 : Math.max(floor, Math.min(1, .26 + damage / 30 + (c.red ? .22 : 0)));
  return { ...(c.weight === 'slam' && { slam: true }), material, solid: hard.has(material), force, graze, finisher, lethal, deep, dir: player ? -1 : 1 };
}

// Fragments are sampled from time since contact, never stepped via frame
// deltas. A skipped frame cannot send them through the floor. Drag damps
// lateral motion. Dense shards can skip once, liquid spreads where it lands.
function throwPiece(rng, i, { force, graze, solid, dir, ground, slope, floor, collapse }) {
  const chip = solid || (i === 1 && !graze);
  const spray = i % 5 !== 4;
  const power = collapse ? .8 : graze ? .52 : .78 + force * .44;
  const vx = dir * (collapse ? (i % 2 ? 1 : -1) * rng.range(170, 450)
    : ground ? rng.range(-250, 250) : spray ? rng.range(235, 495) : -rng.range(76, 185)) * power;
  const vy = collapse ? -rng.range(55, 210) : ground ? -rng.range(160, 330) * power : Math.max(-290,
    rng.range(-209, 45) * power + (spray ? Math.abs(vx) * slope : 0));
  const g = chip ? 740 : 660;
  const land = (Math.sqrt(vy * vy + 4 * g * floor) - vy) / (2 * g);
  const bounce = chip ? Math.min(.15, (vy + 2 * g * land) * .18 / g) : 0;
  const size = (i < 3 ? 3.3 : rng.range(.85, 2.45)) * power * (solid && i < 2 ? 1.45 : 1);
  return { vx, vy, g, land, bounce, chip, size, delay: i < 3 ? 0 : rng.range(.008, .074) };
}

// Each shard is a narrow convex quad. Fill just its span on each row:
// on a diagonal the empty corners can dwarf the shard during a volley.
function shard(p, points, color, fade = 1) {
  let top = Infinity, bottom = -Infinity;
  for (const v of points) {
    const [x, y] = v;
    v[0] = p.toX(x, y);
    v[1] = p.toY(x, y);
    top = Math.min(top, v[1]);
    bottom = Math.max(bottom, v[1]);
  }
  for (let y = Math.ceil(top - .5); y + .5 < bottom; y++) {
    let left = Infinity, right = -Infinity;
    for (let i = 0; i < 4; i++) {
      const a = points[i], b = points[(i + 1) % 4];
      if ((a[1] > y + .5) === (b[1] > y + .5)) continue;
      const x = a[0] + (b[0] - a[0]) * (y + .5 - a[1]) / (b[1] - a[1]);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    for (let x = Math.ceil(left - .5); x + .5 < right; x++) p.put(x, y, color, fade);
  }
}

// Opaque drops need only the radius of a row, including at subpixel origins.
function bead(p, x, y, r, color) {
  const cx = p.toX(x, y), cy = p.toY(x, y);
  for (let row = Math.ceil(cy - r - .5); row + .5 <= cy + r; row++) {
    const width = Math.sqrt(r * r - (row + .5 - cy) ** 2);
    for (let col = Math.ceil(cx - width - .5); col + .5 <= cx + width; col++) p.put(col, row, color);
  }
}

function drawPiece(p, t, piece, floor, colors, fade) {
  const { vx, vy, g, land, bounce, chip, size, delay } = piece;
  const u = t - delay;
  if (u <= 0) return;
  const s = Math.min(u, land);
  const hop = Math.min(bounce, u - s);
  const x = vx * (s / (1 + 1.75 * s) + hop * .18);
  const y = Math.min(floor, s * (vy + g * s) - g * hop * (bounce - hop));
  if (u >= land + bounce) {
    const width = Math.ceil(size * (chip ? 1.2 : 2.4));
    p.rect(x - width, floor, 2 * width + 1, 1, colors[0], fade);
    p.rect(x - width + 1, floor - 1, width + 1, 1, colors[2], fade);
    if (u - land < .075) p.dot(x + width, floor - 2, colors[4], fade);
    return;
  }
  const a = chip ? (x * .18 + s * 9) : Math.atan2(vy + 2 * g * s, vx / (1 + 1.75 * s) ** 2);
  const length = size * (chip ? 1.7 : 1 + 5 * Math.max(0, 1 - 3.5 * s));
  const dx = Math.cos(a), dy = Math.sin(a);
  const shape = (k, color) => shard(p, [
    [x + dx * size * k, y + dy * size * k], [x - dy * size * k, y + dx * size * k],
    [x - dx * length * k, y - dy * length * k], [x + dy * size * k, y - dx * size * k],
  ], color, fade);
  if (size > 1.25) shape(1.32, colors[0]);
  shape(1, colors[2]);
  if (chip && size > 1.6) {
    p.line(x - dx * length, y - dy * length, x + dx * size, y + dy * size, colors[3], fade);
    if (size > 4) {
      shard(p, [[x, y], [x - dy * size, y + dx * size], [x - dx * length, y - dy * length],
        [x - dx * length * .55 + dy, y - dy * length * .55 - dx]], colors[1], fade);
      p.line(x - dy * size, y + dx * size, x + dx * size, y + dy * size, colors[4], fade);
    }
  }
  p.dot(x, y, colors[3], fade);
  if (size > 1.5 && s < .23) p.line(x, y - 1, x - dx * size, y - 1 - dy * size, colors[4], fade);
}

// The first three tapered jets carry the direction through the silhouette
// during hit-stop. They split into heavier drops as the body starts to fold.
function rupture(p, t, o, colors) {
  const { dir, ground, slope, force, solid } = o;
  const time = t / (solid ? .175 : o.deep ? .26 : .215);
  if (time >= 1) return;
  const extension = 1 - (1 - time) ** 3;
  const axis = ground ? -Math.PI / 2 : Math.atan2(slope, dir);
  for (const [offset, reach] of [[-.48, .63], [.33, .76], [0, 1]]) {
    const dx = Math.cos(axis + offset), dy = Math.sin(axis + offset);
    const end = (60 + 49 * force) * reach * (.48 + .52 * extension) * (ground ? .58 : 1);
    const start = end * time ** 1.35;
    const width = (4 + 3.9 * force) * (1 - time) * reach;
    const at = (d, h) => [dx * d - dy * h, Math.min(o.floor, dy * d + dx * h + (solid ? 0 : t * t * d * 3))];
    if (!solid) {
      // The stream necks and separates into beads. Leave gaps near the
      // tips, with a denser base and an upper-left glint on each bead.
      const count = Math.ceil((end - start) / 2), stream = [];
      for (let i = 0; i < count; i++) {
        const u = i / count;
        const pulse = Math.sin(25 * u + offset * 7 + o.seed);
        const r = width * (.68 + pulse * .29) * (1 - .68 * u);
        if (pulse < time - 1 && u > .33) continue;
        const [x, y] = at(start + (end - start) * u, pulse * .65 + Math.sin(u * 5) * width * offset);
        if (y > o.floor - r) continue;
        bead(p, x, y, r + .9, colors[0]);
        stream.push({ x, y, r, pulse });
      }
      for (const { x, y, r, pulse } of stream) {
        bead(p, x, y, Math.max(.8, r), colors[2]);
        if (pulse > -.6) bead(p, x - .5, y - r * .4, Math.max(.7, r * .37), colors[3]);
        if (pulse > .92) p.dot(x, y - r * .62, colors[4]);
      }
      continue;
    }
    const mid = start + (end - start) * .61;
    shard(p, [at(start, 0), at(mid, -width - 1), at(end + 2, 0), at(mid, width + 1)], colors[0]);
    shard(p, [at(start, 0), at(mid, -width), at(end, 0), at(mid, width)], colors[2]);
    shard(p, [at(start, 0), at(mid, -width * .8), at(end, 0), at(mid, width * .18)], colors[3]);
    if (time < .55) p.line(...at(mid, -1), ...at(end, 0), colors[4]);
  }
}

// Pressure falls after the first impact. The slower stream tears into
// strings, breaks up under gravity and slaps down across the paving.
function bleed(p, t, o, colors) {
  const u = t - .064;
  if (u < 0 || u > .56) return;
  const { floor, dir, force, ground, lethal } = o;
  for (let i = 0; i < (lethal ? 4 : o.deep ? 3 : 2); i++) {
    const back = i === 1;
    const vx = (back ? -1 : 1) * dir * (ground ? 115 : 186 + i * 27) * (.82 + force * .28);
    const vy = (ground ? -240 : -140 + 62 * i + o.slope * 90);
    const life = lethal ? .19 : o.deep ? .14 : .084;
    const count = Math.ceil(life * 220);
    const phase = i * 2.7 + o.seed, stream = [];
    for (let k = 0; k <= count; k++) {
      const q = k / count, s = u - q * life;
      if (s < 0) break;
      const wave = Math.sin(18 * q + phase);
      if (wave < s * 4 - 1.38) continue;
      const x = vx * (s + .044) / (1 + s) + s * wave * 7;
      const y = s * (vy + 810 * s) + Math.sin(q * 9 + phase) * (1 + s * 9);
      if (y > floor + 4) continue;
      const r = (.86 + .31 * wave) * (1 - .55 * q) * (1.8 + 2.6 * force) * (back ? .72 : 1);
      if (y + r >= floor) {
        p.rect(x - r * 2, floor - 1, 4 * r, 2, colors[1]);
        p.dot(x + dir * 3, floor - 3, colors[3]);
      } else {
        bead(p, x, y, r + .9, colors[0]);
        stream.push({ x, y, r, wave });
      }
    }
    for (const { x, y, r, wave } of stream) {
      bead(p, x, y, r, colors[1]);
      bead(p, x - .4, y - r * .36, r * .65, colors[2]);
      if (wave > .22) p.dot(x - 1, y - r * .73, colors[3]);
    }
  }
}

export const impactDebris = {
  meta: { duration: .82 },
  create(o) {
    const colors = inks[o.material];
    const rng = new Rng(o.seed);
    const n = o.collapse ? 17 : o.graze ? 4 : o.rapid ? 9 : Math.round(11 + o.force * 12);
    const pieces = Array.from({ length: n }, (_, i) => throwPiece(rng, i, o));
    return {
      draw(p, t) {
        if (!o.graze && !o.collapse) {
          rupture(p, t, o, colors);
          if (!o.solid && !o.rapid) bleed(p, t, o, colors);
        }
        const fade = Math.min(1, (.82 - t) * 6);
        for (const piece of pieces) {
          const palette = piece.chip && !o.solid ? inks.iron : colors;
          drawPiece(p, t, piece, o.floor, palette, fade);
        }
      },
    };
  },
};
