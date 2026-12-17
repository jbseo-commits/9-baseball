// All positions are in the arena's logical pixels. The sprite owns the leading
// edge; the light, fragments and marks behind it never decide a contact.
import { hex, mix, rgb } from '../../vendor/pixelfx/core/color.js';
import { shotMaterial } from './projectile-art.js';

const ramp = (...v) => v.map(hex);
const tones = {
  bell: ramp('#803f26', '#e88126', '#ffd466', '#fffad4'),
  glass: ramp('#286ea6', '#41dfdd', '#bbfff7', '#f2ffff'),
  forge: ramp('#862136', '#ff501e', '#ffc34b', '#fff7cc'),
  ash: ramp('#6d3e56', '#d67043', '#ffbf75', '#fff1c7'),
  kite: ramp('#54737c', '#86d2be', '#fff0b6', '#fffee9'),
  steel: ramp('#414c73', '#789aca', '#c8e5ff', '#f7feff'),
  reel: ramp('#7d3d29', '#ec8352', '#ffe391', '#fff6d6'),
  root: ramp('#66492c', '#76a53c', '#daee81', '#fffdc1'),
  ink: ramp('#321a54', '#8543bc', '#d487fd', '#fff3ff'),
  wax: ramp('#791432', '#dc314e', '#ff9681', '#ffe4b7'),
  brine: ramp('#155e91', '#149fcf', '#67ffed', '#e1ffff'),
};
const families = { BELL: 'bell', GLASS: 'glass', TIDE: 'brine', ASH: 'ash', KILN: 'forge',
  KITE: 'kite', NAIL: 'steel', REEL: 'reel', ROOT: 'root', SCRIPT: 'ink' };
const defaults = {
  shard: 'bell', disc: 'bell', spark: 'bell', hook: 'reel', magnet: 'reel', tetherHook: 'reel',
  hollowRing: 'reel', spool: 'reel', ballast: 'kite', dart: 'kite', ribbon: 'kite',
  water: 'brine', saltCrystal: 'brine', brineBubble: 'brine', shellSpine: 'brine',
  ink: 'ink', inkCloud: 'ink', wax: 'wax', ember: 'ash', ashPan: 'ash', ashRibbon: 'ash',
  emberCage: 'ash', ball: 'forge', clod: 'forge', woodenBall: 'root', seedPod: 'root',
  barb: 'root', spike: 'steel', scrapPlate: 'steel',
};

export function materialStyle(pattern, enemyId, cue) {
  const { kind, ink } = shotMaterial(pattern);
  if (kind === 'arrow') return null;
  const region = enemyId?.split('-')[0];
  const family = kind === 'wax' ? 'wax' : families[region] ?? defaults[kind] ?? 'steel';
  const [shade, base, shine, white] = tones[family];
  const pigment = rgb(ink >> 16, ink >> 8, ink);
  const hot = cue.red && !cue.back;
  // Retain the material on a critical or reflected shot. Only its edge
  // changes allegiance, so a returned shard still reads as broken glass.
  const edge = cue.back ? hex('#2bffda') : hot ? hex('#ff304c') : base;
  const core = mix(shine, pigment, .22);
  return { family, kind, shade, base, core, white, edge, hot, reflected: !!cue.back,
    crowded: !!(pattern.choreography || pattern.replayRelease || pattern.releases?.length > 1) };
}

const tau = 2 * Math.PI;
const line = (p, a, b, color, alpha = 1) => p.line(a.x, a.y, b.x, b.y, color, alpha);

function glint(p, x, y, size, light, white) {
  p.line(x - size, y, x + size, y, light);
  p.line(x, y - size * 1.45, x, y + size * 1.45, white);
  p.glow(x, y, size * 2.5, light, .75);
}

// The curves are sampled anew every frame, including skips, the angle of
// a refracted beam, and the second leg of a hook. Never join two launches.
function trail(p, o) {
  const { along, u, style: s, tight } = o;
  const { family, kind, shade, base, core, white, edge, hot, crowded } = s;
  const span = Math.min(u, tight ? .27 : crowded ? .36 : family === 'bell' ? .68 : hot ? .59 : .49);
  const pts = Array.from({ length: 11 }, (_, i) => along(u - span * i / 10));
  const tip = pts[0];
  const dx = tip.x - pts[1].x, dy = tip.y - pts[1].y;
  const speed = Math.hypot(dx, dy) || 1;
  const nx = -dy / speed, ny = dx / speed;
  const head = pts[1];
  const scale = tight ? .42 : crowded ? .69 : hot ? 1.18 : 1;
  const length = Math.hypot(tip.x - pts[10].x, tip.y - pts[10].y);
  const k = Math.min(1, length / 38) * scale;
  const phase = u * tau;
  p.glow(head.x, head.y, (hot ? 21 : 14) * scale, edge, hot ? 1.28 : .83);
  if (length < 6) return;
  const offset = (i, v) => ({ x: pts[i].x + nx * k * v, y: pts[i].y + ny * k * v });
  // The material-specific stroke passes under the original indexed sprite.
  for (let i = 1; i < 10; i++) {
    const f = 1 - i / 11;
    const a = pts[i], b = pts[i + 1];
    p.glowLine(a.x, a.y, b.x, b.y, 2 + 6 * f * k, edge, f * .46);
    if (hot || s.reflected) {
      for (const side of [-1, 1]) line(p, offset(i, side * 5), offset(i + 1, side * 5), edge, f);
    }
    line(p, a, b, i < 4 ? core : base, f * .84);
  }
  if (tight || length < 16) return;

  if (family === 'bell') {
    // Sound ripples stay at progressively older points on the path.
    const power = Math.min(1, length / 21) * scale;
    const bronze = s.reflected ? edge : hex('#ff9b24');
    for (const i of [2, 5, 8]) {
      // A narrow crescent near the shell opens into a broad vibration.
      // Keep the amplitude readable even on a short mid-range release.
      const r = power * (6 + i * 1.36 + 2 * Math.sin(phase * 2 - i));
      for (const side of [-1, 1]) {
        let a = pts[i];
        for (let j = 1; j <= 7; j++) {
          const v = j / 7, h = side * r * v, d = r * v * v * .54;
          const b = { x: pts[i].x + nx * h + ny * d, y: pts[i].y + ny * h - nx * d };
          const fade = 1 - .044 * i - .16 * v;
          p.glowLine(a.x, a.y, b.x, b.y, 4, bronze, .83 * fade);
          p.beam(a.x, a.y, b.x, b.y, 2.6, bronze, fade);
          line(p, a, b, j < 5 ? white : core, fade);
          a = b;
        }
        if (i === 5) glint(p, a.x, a.y, 2, core, white);
      }
    }
    if (kind === 'disc') p.arc(head.x, head.y, 9, 1.5, phase, phase + 3.7, white);
    if (kind === 'spark') glint(p, head.x, head.y, 6, core, white);
  } else if (family === 'glass' || kind === 'saltCrystal') {
    // Prismatic split, alternating triangular facets and an occasional glint.
    for (const side of [-1, 1]) {
      const rim = family === 'glass' && side < 0 ? hex('#b794ff') : core;
      for (let i = 2; i < 10; i++) {
        line(p, offset(i, side * i * .86), offset(i + 1, side * (i + 1) * .86), rim, 1 - i * .066);
      }
      for (let i = 3; i <= 8; i += 5) {
        const b = offset(i, side * (5 + 3 * Math.sin(phase + i)));
        p.tri(b.x - 3, b.y, b.x + 1, b.y - side * 3, b.x + 5, b.y + side, rim, .87);
        p.line(b.x - 3, b.y, b.x + 1, b.y - side * 3, white);
      }
    }
    const a = offset(3, 6 * Math.sin(phase * 2));
    glint(p, a.x, a.y, kind === 'spark' ? 6 : 3, core, white);
  } else if (family === 'forge' || family === 'ash' && !['ashRibbon', 'ribbon', 'ashPan'].includes(kind)) {
    // Clinker drops down; cinders and tongues of fire lift upwards.
    const solid = kind === 'ball' || kind === 'clod';
    for (let i = 9; i >= 2; i--) {
      const a = pts[i], b = pts[i - 1], c = pts[Math.min(i + 2, 10)];
      const h = Math.sin(phase * 2 - i * 1.8);
      const r = k * (11 - i) * (kind === 'emberCage' ? .84 : .63);
      const y = a.y - i * .48 + h * k * 2.6;
      p.tri(a.x, y + r, a.x, y - r, c.x, c.y - (5 + 6 * h) * k, shade);
      p.beam(a.x, y, b.x, b.y, r * 1.7, i > 6 ? edge : base);
      p.glowLine(a.x, y, b.x, b.y, r * 1.7, hex('#ff5626'), .74);
      if (i < 7) {
        p.tri(b.x, b.y + r * .64, b.x, b.y - r * .8, c.x, c.y - (2 + 5 * h) * k, core);
        p.line(a.x, y, b.x, b.y, white);
      }
      const dy = (solid ? 1 : -1) * k * (4 + i * (1 + h * .65));
      p.line(a.x, y + dy, b.x, y + dy + h * 3, i % 2 ? core : base);
      p.dot(a.x, y + dy, white);
    }
    if (kind === 'emberCage') p.glowRing(head.x, head.y, 10, 3, core, .53);
  } else if (family === 'kite' || family === 'ash') {
    // Two cloth strips cross over and under one another.
    const ribbon = kind === 'ribbon' || kind === 'ashRibbon';
    for (const side of [-1, 1]) {
      const fold = i => side * (ribbon ? Math.sin(phase * 1.6 - .81 * i) * 6 : 2 + i * .8);
      for (let i = 1; i < 10; i++) {
        const a = offset(i, fold(i)), b = offset(i + 1, fold(i + 1));
        p.beam(a.x, a.y, b.x, b.y, ribbon ? 3 : 1.3, side > 0 ? base : core, 1 - i * .065);
        line(p, a, b, i % 4 ? white : core, .7);
        if (family === 'ash' || kind === 'barb') p.rect(b.x, b.y - side * i, 2, 2, i % 3 ? shade : core, .85);
      }
    }
  } else if (family === 'root') {
    // Unfurl from a single stem. Pods shed seeds; thorns sprout side shoots.
    const pod = kind === 'seedPod' || kind === 'woodenBall' || kind === 'ball';
    for (let i = 1; i < 10; i++) {
      const bend = j => Math.sin(phase + j * 1.06) * (1.5 + j * .64);
      const a = offset(i, bend(i)), b = offset(i + 1, bend(i + 1));
      p.beam(a.x, a.y, b.x, b.y, 4.2, shade);
      p.beam(a.x, a.y, b.x, b.y, 2.4, base);
      line(p, a, b, core);
      if (i % 2 === 0) {
        const side = i % 4 ? 1 : -1;
        const v = offset(i + 1, side * (9 + i * .78));
        line(p, b, v, base);
        if (pod) {
          const leaf = offset(i, side * 7);
          p.tri(b.x, b.y, leaf.x, leaf.y, v.x, v.y, base);
          line(p, leaf, v, core);
          p.ellipse(v.x, v.y, 2.5, 1.5, core);
          p.dot(v.x, v.y - 1, white);
          p.glow(v.x, v.y, 7, hex('#a0ff31'), .74);
        } else {
          p.tri(a.x, a.y, b.x, b.y, v.x, v.y, base);
          line(p, a, v, core);
        }
      }
    }
  } else if (family === 'brine') {
    // A moving crest folds back; the trailing drops rise separately.
    for (let i = 1; i < 10; i++) {
      const fold = j => Math.sin(phase * 2 - j * .8) * (2 + j * .6);
      const a = offset(i, fold(i)), b = offset(i + 1, fold(i + 1));
      p.beam(a.x, a.y, b.x, b.y, k * (8 - .64 * i), base, .83);
      line(p, a, b, core);
      line(p, offset(i, fold(i) + 2), offset(i + 1, fold(i + 1) + 2), white, .83);
      if (i % 3 === 0) {
        const x = b.x, y = b.y - 4 - 6 * Math.abs(Math.sin(phase + i));
        const r = kind === 'brineBubble' ? 4 : 2;
        p.ring(x, y, r, 1, core);
        p.dot(x + 1, y - r, white);
      }
    }
  } else if (family === 'ink' || family === 'wax') {
    // Pigment pools along a brush stroke, in contrast with the thin, wet
    // edge above. Droplets of wax fall below the stroke under their weight.
    for (let i = 9; i >= 1; i--) {
      const wax = family === 'wax';
      const stroke = j => offset(j, Math.sin(phase + j * .75) * 4);
      const a = stroke(i), b = stroke(i + 1);
      const r = (kind === 'inkCloud' ? 9 : 6) * k * (1 - .09 * i);
      p.beam(a.x, a.y, b.x, b.y, 2 * r + 2, wax ? shade : base);
      p.beam(a.x, a.y, b.x, b.y, 2 * r, wax ? base : shade);
      if (i < 7) p.line(a.x, a.y - r, b.x, b.y - r * .8, core);
      const h = wax ? i * 1.36 : (i % 2 ? 1 : -1) * (6 + Math.sin(phase - i) * 5);
      const y = a.y + (wax ? 1 : Math.sign(h)) * r + h;
      if (wax) p.line(a.x, a.y, a.x, y, base);
      else p.line(a.x, y, b.x, y - 1, base);
      p.circle(a.x, y, 1 + i % 2, i % 3 ? base : core);
    }
  } else if (family === 'reel') {
    // Copper windings travel with the mass. A cable is drawn by drawChain
    // only on real tether moves, never inferred from a hook-shaped sprite.
    for (const i of [1, 4, 7]) {
      const a = pts[i], r = (kind === 'hollowRing' ? 12 : kind === 'magnet' ? 10 : 8) * k;
      const angle = phase * (kind === 'magnet' ? -2 : 2) + i * .66;
      if (kind === 'magnet') {
        const pole = i === 4 ? hex('#75deff') : hex('#ff6957');
        p.glowRing(a.x, a.y, r, 3, pole, .72);
        p.arc(a.x, a.y, r, 2, angle + 1.35, angle + 3.12, pole);
      }
      p.arc(a.x, a.y, r, 1.8, angle, angle + 2.1, core);
      p.arc(a.x, a.y, r, 1.3, angle + Math.PI, angle + 4.8, base);
      p.dot(a.x + r * Math.cos(angle), a.y + r * Math.sin(angle), white);
    }
  } else {
    // Two diverging rails, with hot filings throwing off the underside.
    for (const side of [-1, 1]) {
      for (let i = 1; i < 10; i++) {
        const gap = j => side * (3 + j * .48);
        line(p, offset(i, gap(i)), offset(i + 1, gap(i + 1)), i < 6 ? white : base, 1 - .069 * i);
        if ((i + (side === 1 ? 1 : 0)) % 4 === 0) {
          line(p, offset(i, gap(i)), offset(i + 1, gap(i) + side * 5), hex('#ffb362'));
        }
      }
    }
    glint(p, head.x, head.y, kind === 'spike' ? 4 : 2, core, white);
  }
}

export const materialFlight = {
  // PixelLayer retires this item at the projectile's exact contact time.
  meta: { loop: true },
  draw(p, t, options) {
    trail(p, options);
  },
};

export const materialBreak = {
  meta: { duration: .215 },
  draw(p, t, { style, kind, tight }) {
    const { family, shade, base, core, edge, white, crowded } = style;
    const f = t / .215, fade = 1 - f, spread = 1 - fade ** 2;
    const size = tight ? .54 : crowded ? .72 : 1;
    const tone = kind === 'parry' ? hex('#92ffe3') : edge;
    p.glow(0, 0, 16 * size, tone, fade * .82);
    // Keep the existing block spark, HP number and parry cross in the centre.
    // Fragments fan out on the attacker's side of the actual collision.
    if (family === 'bell' || family === 'reel') {
      for (const r of [10, 19]) {
        const radius = (5 + r * spread) * size;
        p.arc(0, 0, radius, 1.45, -1.24, 1.24, r === 10 ? white : core, fade);
        p.glowRing(0, 0, radius, 2, tone, fade * .28);
      }
    }
    const count = crowded || tight ? 4 : 7;
    for (let i = 0; i < count; i++) {
      const angle = -1.34 + 2.52 * i / (count - 1);
      const r = (5 + (13 + i * 7 % 17) * spread) * size;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r + size * (family === 'ash' ? -11 * f : 12 * f * f);
      const c = i % 2 ? core : tone;
      if (family === 'glass' || style.kind === 'saltCrystal') {
        p.tri(x - 3, y, x, y - 3, x + 3, y + 2, c, fade);
        p.line(x, y - 3, x + 3, y + 2, white, fade);
      } else if (family === 'brine' || family === 'ink' || family === 'wax') {
        p.circle(x, y, 1.5 + (i % 3) * fade, family === 'ink' ? shade : base, fade);
        p.dot(x, y - 1, core, fade);
      } else if (family === 'root' || family === 'kite') {
        p.tri(x - 3, y, x + 3, y - 2, x, y + 2, c, fade);
      } else {
        p.line(x * .72, y * .72, x, y, c, fade);
        p.dot(x, y, white, fade);
      }
    }
  },
};
