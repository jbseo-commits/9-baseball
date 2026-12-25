import { hex } from '../../vendor/pixelfx/core/index.js';

// World-space accents. The registered blade ribbon owns the incoming path.
// The accents below start at the point of contact and outlive the moving edge.
const colors = Object.fromEntries(Object.entries({
  hero: ['#811332', '#fa294c', '#ffbf8a'],
  liv: ['#11605c', '#4dd499', '#eeff9a'],
  karna: ['#9d2819', '#ff6d1e', '#ffe184'],
  ines: ['#612277', '#e44ca9', '#ffc1ed'],
  sera: ['#2b4280', '#51b5ff', '#cefdff'],
}).map(([id, ramp]) => [id, ramp.map(c => hex(c))]));
// 리브의 공격은 금빛, 막기는 청록 (작가 확정 2026-12-25: 키 컬러)
const amber = ['#7a4310', '#ffb52e', '#fff3b0'].map(c => hex(c));
const strikeRamp = fighter => fighter === 'liv' ? amber : colors[fighter] ?? colors.hero;
const white = hex('#fffced');
const gold = hex('#ffcd64');
const sat = n => Math.min(1, Math.max(0, n));
const ease = u => 1 - (1 - sat(u)) ** 3;
const pulse = (t, at, span) => sat(1 - Math.abs(t - at) / span);

// Two asymmetric facets and a thin specular edge, with the near point fixed.
function lance(p, x, y, theta, r, width, ramp, alpha) {
  if (r < 1 || alpha < .014) return;
  const c = Math.cos(theta), s = Math.sin(theta);
  for (let d = 0; d < r; d += .7) {
    const f = d / r, w = width * (1 - f) ** 1.5 * Math.min(1, f * 6 + .21);
    const a = alpha * (1 - f ** 3);
    const ax = x + c * d, ay = y + s * d;
    for (let i = -Math.floor(w); i <= w; i++) {
      const band = i / Math.max(1, w);
      const color = i === 0 ? white : band < -.5 ? ramp[0] : band < .21 ? ramp[2] : ramp[1];
      p.blend(ax - i * s, ay + i * c, color, a * (1 - .43 * Math.abs(band)));
    }
    if (d % 3 < .7) p.glow(ax, ay, 3 + w * .85, ramp[1], .33 * a);
  }
}

// A moving sector, clipped to a changing angular interval. Tail and head
// have zero width so there is no solid ring left over the combatants.
function crescent(p, x, y, rx, ry, start, sweep, width, ramp, alpha, tilt = 0) {
  if (alpha < .015 || width <= 0) return;
  const count = Math.max(16, Math.ceil(Math.abs(sweep) * (Math.max(rx, ry) + Math.abs(tilt)) * 1.35));
  for (let i = 0; i <= count; i++) {
    const f = i / count, a = start + sweep * f;
    const w = Math.sin(Math.PI * f) * width;
    const c = Math.cos(a), s = Math.sin(a);
    const ax = x + rx * c, ay = y + ry * s + tilt * c;
    const k = alpha * Math.min(1, f * 5, (1 - f) * 13);
    for (let j = 0; j <= w; j++) {
      const band = j / Math.max(1, w);
      const tone = j === 0 ? white : band < .23 ? ramp[2] : band < .71 ? ramp[1] : ramp[0];
      p.blend(ax - j * c, ay - j * s, tone, k * (1 - .72 * band));
    }
    if (i % 4 === 0) p.glow(ax, ay, 3 + w * .47, ramp[1], .4 * k);
  }
}

// Small chips spread on ballistic paths. No random state, including on skip.
function chips(p, u, ramp, size, count, bias = 0) {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + bias;
    const v = size * (.45 + ((i * 17) % 29) / 40);
    const vx = (Math.cos(a) + .38) * v, vy = (Math.sin(a) - .56) * v;
    const x = vx * u, y = vy * u + size * .56 * u * u;
    const tail = .08 * (1 - u);
    p.line(x, y, x - vx * tail, y - (vy + size * 1.12 * u) * tail, ramp[1], (1 - u) * .85);
    p.dot(x, y, i % 3 ? ramp[2] : white, 1 - u * u);
    if (!(i % 4)) p.glow(x, y, 4, ramp[1], .47 * (1 - u));
  }
}

// A narrow glint follows the incoming shaft. The second return cuts
// across it, and only the last one opens the full shape of the weapon.
export const reflectedEdge = {
  meta: { duration: .43 },
  draw(p, t, { fighter, rising, intensity, last }) {
    const hook = fighter === 'liv';
    const ramp = strikeRamp(fighter);
    const u = sat(t / (last ? .43 : .214));
    if (u >= 1) return;
    const a = 1 - u * u;
    const axis = rising ? -.31 : intensity === 2 ? .24 : -.07;
    const flash = sat(1 - t / .145);
    if (flash) {
      const radius = (last ? 112 : 82) * (.75 + .25 * ease(t / .085));
      p.glow(0, 0, last ? 29 : 19, ramp[1], .95 * flash);
      lance(p, 0, 0, axis, radius, last ? 7 : 4, ramp, flash);
      lance(p, 0, 0, axis + Math.PI, radius * 1.22, 4, ramp, flash);
      lance(p, 0, 0, axis - 1.5, 35, 3, ramp, flash);
      lance(p, 0, 0, axis + 1.5, 39, 3, ramp, flash);
    }
    if (last || intensity > 1) {
      const turn = ease(t / (last ? .19 : .105));
      const reach = (last ? 73 : 50) * (.7 + .3 * turn + .12 * u);
      // Face and damage numbers stay in the opening above the arc.
      const sweep = (hook ? 3.83 : 2.47) * (.15 + .85 * turn);
      const start = (hook ? 3.55 : 2.99) - u * .87;
      const lift = hook ? -12 : last ? -31 : 15;
      crescent(p, 0, 0, reach, hook ? 28 : 15, start, -sweep,
        (last ? 11 : 6) * a, ramp, a, lift);
      if (last) {
        crescent(p, 0, 1, reach + 6, hook ? 34 : 21, start + .09, -sweep * .81, 1.6, ramp, a * .77, lift);
        if (hook) for (let i = 0; i < 3; i++) {
          const x = 25 + i * 15, y = 19 - i * 6;
          lance(p, x, y, -1.34 + i * .24, turn * (25 + 7 * i), 3, ramp, a);
        }
      }
    }
    chips(p, u, ramp, last ? 66 : 34, last ? 13 : 6, axis);
  },
};

export const wardPulse = {
  meta: { duration: .28 },
  draw(p, time, { move }) {
    const { strength, variant, order, last, complete } = move.flow;
    const ramp = colors[move.fighter] ?? colors.hero;
    const u = sat(time / (last ? .272 : .145)), a = 1 - u ** 1.25;
    if (u >= 1) return;
    // cardMotion already alternates the wrist for repeated catches.
    const dir = move.direction;
    const up = move.change ? Math.sign(move.change) : dir;
    // Leave room for the next shaft. A quick inner contact is a point and
    // one inward curl. The final release instead draws out towards the reply.
    if (!last && order > 1) {
      p.glow(0, 0, 8, ramp[2], a * .85);
      lance(p, 0, 0, up * .52, 13 + u * 5, 1.3, ramp, a);
      crescent(p, 0, 0, 12 - 5 * u, 8, up * (1 - u), -up * 2, 1.5, ramp, a);
      return;
    }
    if (last && order > 1) {
      lance(p, 0, 0, move.zone < 3 ? .38 : move.zone > 5 ? -.43 : -.09, 22 + 37 * ease(u), 2.1, ramp, a);
    }
    const k = 1 + .29 * strength + (last && order > 1 ? .32 : 0) + (complete ? .36 : 0);
    const r = (6 + 13 * ease(u)) * k;
    const tone = move.parry ? gold : ramp[2];
    p.glow(0, 0, 11 * k, tone, a * .56);
    lance(p, 0, 0, up * (.32 + .23 * u), r * (move.parry ? 1.5 : .7), k * 2.4, ramp, a);
    if (strength || order > 1) {
      const w = variant === 'guard' ? 3.8 : 2.35;
      const phi = variant === 'tempo' ? .55 : .18;
      crescent(p, -2, 0, r * .69, r, up * (-1.94 + u * phi), up * 2.95, w, ramp, a);
      if (move.parry && (strength > 1 || last)) {
        lance(p, 0, 0, -up * 1.04, r * .95, 2, [ramp[0], gold, white], a);
        chips(p, u, ramp, 23 * k, last ? 10 : 5, dir);
      }
    }
  },
};

// Spawn in the floor plane once, so the reflected light cannot follow a
// recoiling actor back to its starting position.
export const groundResponse = {
  meta: { duration: .54 },
  draw(p, time, { surface, fighter, weight = 1 }) {
    const u = sat(time / .54), a = (1 - u) ** 1.6;
    const ramp = colors[fighter] ?? colors.hero;
    const tide = surface === 'water', fire = surface === 'ember';
    const tint = tide ? hex('#91e8f3') : fire ? gold : hex('#dbb68b');
    const radius = (6 + 54 * ease(u)) * weight;
    for (let i = 0; i < 11; i++) {
      const dx = Math.sin(i * 7.67) * radius * .9;
      p.glow(dx, 1 + i % 4, 4 + 7 * weight, ramp[1], a * (.073 + .16 * ease(u)));
      if (tide) {
        const w = Math.round((1 - u) * (5 + i % 5));
        for (let x = -w; x <= w; x++) p.blend(dx + x, (i % 5) * 2, tint, a * .75);
      } else {
        const y = fire ? -u * (27 + i % 4 * 11) : -Math.max(0, u * (1 - u * 1.28) * (33 + i % 4 * 24));
        const x = dx + (fire ? 8 * Math.sin(u * 7 + i) : 0);
        p.blend(x, y, tint, a);
        if (fire) p.glow(x, y, 4, ramp[1], (.13 + .46 * ease(u)) * a);
        else p.blend(x - 1, y + 1, ramp[0], a);
      }
    }
    if (tide) for (const s of [1, .62]) crescent(p, 0, 0, radius * s, 8 * s * ease(u), -.6, 5.9, 1.2, ramp, a);
  },
};

// Ground seals stay low. The mouth of the bell and the furnace slit have
// different silhouettes even on a dim display or in a red piercing attack.
const umber = hex('#261123');
export const releaseTell = {
  meta: { duration: .26 },
  draw(p, t, { bearing: angle, bell, kiln, fire, ground, red, span }) {
    const u = sat(t / span), a = Math.sin(u * Math.PI);
    if (u >= 1) return;
    const ramp = red ? colors.hero : fire ? colors.karna : bell ? [gold, gold, white] : colors.sera;
    const r = 17 - 8 * u;
    const pull = Math.sin(u * Math.PI) * .2;
    const w = kiln ? 7 + Math.round(u * 6) : ground ? 7 : 3;
    for (let x = -w; x <= w; x++) {
      const height = kiln ? 2 : Math.floor(3 * (1 - Math.abs(x) / w));
      for (let y = -height - 1; y <= height + 1; y++) {
        const tone = Math.abs(y) > height ? umber : y === 0 ? white : ramp[1];
        p.blend(Math.round(x), y, tone, a);
      }
    }
    p.glow(0, 0, 12 + u * 5, ramp[1], a * .64);
    if (ground) {
      for (let j = 0; j < 2; j++) {
        const wave = (u + j * .5) % 1;
        crescent(p, 0, 1, 9 + 26 * wave, 2 + 4 * wave, 0, -Math.PI, 2, ramp, a * (1 - wave));
      }
      return;
    }
    for (const sign of [-1, 1]) {
      if (kiln) {
        lance(p, sign * w, 0, -Math.PI / 2 + sign * .16, 5 + 10 * u, 2, ramp, a);
      } else {
        crescent(p, 0, 0, r, bell ? r * .63 : r, angle + sign * (.42 + pull), sign * 1.14, 1.6, ramp, a);
        if (bell) crescent(p, 0, 0, r + 6, r * .63 + 5, angle + sign * .4, sign * 1.2, 1.2, ramp, .8 * a);
      }
    }
    lance(p, 0, 0, angle, 8 + u * 21, 1.5, ramp, a);
    if (fire) chips(p, u, ramp, 19, 5, -1);
  },
};

// A lethal technique sheds fragments from its registered edge onto the
// ground. Keep the centre open and avoid a second damage beat.
export const fallingEmbers = {
  meta: { duration: .54 },
  draw(p, t, { fighter, move, theta, floor }) {
    const ramp = colors[fighter] ?? colors.hero;
    const low = move === 'thornfieldSweep';
    const sweep = fighter === 'liv' || fighter === 'ines';
    const axis = fighter === 'karna' ? -.99 : fighter === 'sera' ? -.56 :
      low ? -.15 : sweep ? -.62 : Math.max(-.52, Math.min(.18, theta));
    // Carry the outer edge through the first fall pose, before the
    // individual embers separate. This is already fading at frame zero.
    const fade = sat(1 - t / .26);
    if (fade > 0) {
      const drift = ease(1 - fade), a = .87 * fade ** 1.4;
      if (fighter === 'liv') {
        const y = Math.min(floor - 15, low ? -2 : 4);
        crescent(p, 1, y + 8 * drift, 62 + 25 * drift, low ? 13 : 24,
          -.95 + 1.28 * drift, (1.94 - drift) * fade, 4, ramp, a, low ? -3 : -18);
      } else {
        const chop = fighter === 'karna';
        const r = 39 + 16 * drift;
        crescent(p, 5, Math.min(-7, floor - 36) + 6 * drift, r, r * .86,
          -.97 + axis + drift * .96, 1.82 * fade, 3.5, ramp, a, chop ? 6 : -7);
      }
      // Small separated streaks follow the cut, leaving the hand clear.
      for (const side of [-1, 1]) {
        const angle = axis + side * (fighter === 'ines' ? .65 : .24);
        const d = 33 + 35 * drift + side * 4;
        lance(p, d * Math.cos(angle), Math.min(floor - 10, d * Math.sin(angle)),
          angle, (25 - 6 * side) * fade, 1.8, ramp, a * .92);
      }
    }
    if (fighter === 'liv') {
      const v = sat(t / .38), a = Math.sin(v * Math.PI);
      crescent(p, 18, floor - 8, 41 + 29 * ease(v), 5 + 3 * v,
        .14 + v * .88, 1.16 * (1 - v), 2.5, ramp, .76 * a, low ? -2 : -7);
      p.glowLine(28, floor, 78, floor - 1, 7, ramp[1], a * .38);
    }
    for (let i = 0; i < 15; i++) {
      const u = (t - (i % 4) * .019) / .45;
      if (u <= 0 || u >= 1) continue;
      const angle = axis + ((i * 7 % 15) - 7) * (sweep ? .168 : .106);
      const dist = 14 + ((i * 23 % 54) + 23) * (1 - (1 - u) ** 2);
      const x = Math.cos(angle) * dist;
      const drop = Math.max(23, floor + 25);
      const y = Math.sin(angle) * dist + drop * u * u;
      if (x < 4) continue;
      const a = pulse(u, .22, .72) * sat(u * 8);
      if (y > floor) {
        if (y - floor < 7) p.glow(x, floor - 1, 4, ramp[1], .7 * a);
        continue;
      }
      const direction = Math.atan2(Math.sin(angle) * (1 - u) + u * drop / 61, Math.cos(angle) * (1 - u));
      const size = (i % 4 === 0 ? 12 : 6) * (1 - u);
      for (let j = 0; j < size; j++) {
        p.blend(x - Math.cos(direction) * j, y - Math.sin(direction) * j, j < 2 ? ramp[2] : ramp[1], a * (1 - j / size));
      }
      p.glow(x, y, 5, ramp[1], .62 * a);
    }
  },
};

export const gather = {
  meta: { duration: .24 },
  draw(p, t, { fighter, strength, wind, variant, attack }) {
    const u = sat(t / wind);
    if (u === 1) return;
    const ramp = colors[fighter] ?? colors.hero;
    const a = Math.sin(u * Math.PI);
    const sign = variant === 'guard' ? -1 : 1;
    const r = 6 + (1 - u) ** 1.6 * (17 + 11 * strength);
    for (const side of [-1, 1]) {
      crescent(p, 0, 0, r, r * .38, side * 1.57 + sign * u, sign * 2.3, 1.5, ramp, a * .62, sign * 6);
    }
    if (attack) p.glow(0, 0, 6 + strength * 2, ramp[1], .48 * a);
  },
};

// The second edge of the sweep peels off the live blade at the lift.
// The sword passes behind the head. The hook curls outside the hand,
// in front of the shield it caught.
export const risingWake = {
  meta: { duration: .53 },
  draw(p, t, { fighter, scale = 1, lift = 0, reach = 0 }) {
    if (lift < 8) return;
    const sword = fighter === 'hero';
    const ramp = strikeRamp(fighter);
    const k = Math.min(1.25, scale);
    const fade = sat((.53 - t) / .19);
    const alpha = sat(lift / 40) * fade;
    const u = sat((t - .14) / .34);
    // Keep the bright edge under the lifting point. Only the dim broken
    // filaments are allowed to peel away in front of it.
    const radius = (sword ? 70 : 34) * k;
    const turn = sword ? Math.atan2(lift, radius - reach) : Math.acos(1 - sat(lift / (radius * 2)) * 2);
    const head = Math.min(sword ? 3.28 : 2.9, turn + u * .32);
    const tail = Math.max(0, head - 2.31, head * (1 - fade ** 2));
    const rx = sword ? radius : radius * .67;
    const ry = sword ? radius * 1.03 : radius;
    const cx = sword ? -rx : 0, cy = sword ? 0 : -ry;
    const start = (sword ? 0 : Math.PI * .5) - tail;
    const arc = tail - head;
    const width = Math.min(1, head * 1.36) * (sword ? 15 : 8) * k;
    crescent(p, cx, cy, rx, ry, start, arc, width, ramp, alpha);
    crescent(p, cx, cy, rx + 4, ry + 4, start - .12, arc * .79, 1.4, ramp, alpha * .66);
    if (!sword) {
      // The hook pulls upward, leaving barbs on the outside of the curve.
      for (let i = 1; i <= 5; i++) {
        const a = start + arc * i / 6;
        lance(p, cx + rx * Math.cos(a), cy + ry * Math.sin(a), a - .81,
          Math.min(21, -arc * 13) * k, 3.3 * k, ramp, alpha * .86);
      }
    }
    for (let i = 0; i < 15; i++) {
      const a = start + arc * (i + .5) / 15;
      const d = (4 + i * 23 % 19) * u;
      const x = cx + Math.cos(a) * (rx + d), y = cy + Math.sin(a) * (ry + d);
      p.line(x, y, x + Math.sin(a) * (i % 5 + 1), y - Math.cos(a) * (i % 5 + 1), ramp[2], alpha * .8);
    }
  },
};

// Break the outgoing rim into travelling fragments as the hero recovers.
// The origin stays at the first contact. Keep the centre empty so this
// cannot read as a fresh hit when the target is already on its way down.
export const fracture = {
  meta: { duration: .62 },
  draw(p, t, { fighter, move, height, theta, scale = 1 }) {
    if (t < .18 || t >= .62) return;
    const ramp = strikeRamp(fighter);
    const k = Math.min(1.25, scale), low = move === 'thornfieldSweep';
    const chop = move === 'hearthShatter' || move === 'vigilLockdown';
    const cross = fighter === 'ines', curl = fighter === 'liv';
    const axis = chop ? -1.34 : curl ? (low ? -.16 : -.91) : cross ? -.32 : Math.min(.08, theta);
    const v = sat((t - .18) / .44);
    const swell = pulse(t, cross ? .294 : .344, .16) * (move === 'redWedge' ? .4 : low ? .33 : 1);
    const radius = (31 + 38 * ease(v)) * k;
    const y = Math.min(-6, height - radius * (low ? .26 : .68));
    const sweep = cross ? 1.45 : curl ? 3.24 : 2.18;
    // Only the far side catches light. The blade and hand are clear.
    if (low || move === 'redWedge') {
      // The aftershock breaks off the target as the live tip clears it.
      // Leave the centre hollow. There is still just one damage cue.
      const accent = pulse(t, .311, .089) + .67 * pulse(t, .469, .087);
      const lift = low ? -.92 : -.35;
      for (let i = -2; i <= 2; i++) {
        const angle = lift + .48 * i;
        const r = (8 + Math.abs(i) * 3 + (1 - accent) * 34) * k;
        const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
        const len = (i % 2 ? 19 : 32) * accent * k;
        if (y + Math.max(0, Math.sin(angle) * len) > height - 4) continue;
        lance(p, x, y, angle, len, (i === 0 ? 6 : 4) * k, ramp, accent);
        p.glow(x, y, 11 * k, ramp[2], .73 * accent);
      }
    } else if (curl) {
      const spin = -1;
      crescent(p, 3, y, radius * 1.27, radius * .51, -spin * (1.6 + v * 3),
        sweep * spin, 6 * k, ramp, swell * .9, -radius * .42);
    } else if (!cross) {
      crescent(p, 0, y, radius * (chop ? .77 : .62), radius * .74,
        axis - 1.66 + v * 1.48, sweep, 4 * k, ramp, swell * .9, -radius * .23);
    }
    for (let i = 0; i < 13; i++) {
      const late = i % 3 === 1;
      const t0 = (late ? .324 : .198) + (i * 7 % 5) * .014;
      const u = (t - t0) / .24;
      if (u <= 0 || u >= 1) continue;
      const tilt = (i * 5 % 13 - 6) / 6;
      const angle = cross ? (i % 2 === 0 ? -.79 : .69) + tilt * .4
        : axis + tilt * (chop ? 1.13 : low ? .54 : curl ? 1.24 : .98);
      const r = (14 + (26 + i % 5 * 10) * ease(u) + u * 23) * k;
      const px = r * Math.cos(angle), py = r * Math.sin(angle) + (chop ? u * u * 33 : 0);
      const a = Math.sin(Math.PI * Math.sqrt(u)) * (late ? .76 : 1);
      const tail = k * (14 + 22 * a) * (late ? .56 : 1);
      if (py > height - 4) continue;
      lance(p, px, py, angle + Math.PI + (curl ? .32 : 0), Math.min(r - 9, tail),
        (late ? 2.6 : 4.1) * k, ramp, a);
      p.glow(px, py, 6, ramp[2], a * .57);
    }
  },
};

// Lit air and floor are drawn behind both silhouettes. Keep the impact fixed
// in world space when the target is thrown clear of it.
export const pressureWave = {
  meta: { duration: .57 },
  draw(p, t, { fighter, move, height, slope }) {
    const ramp = strikeRamp(fighter);
    const axe = fighter === 'karna', wheel = fighter === 'liv', twin = fighter === 'ines';
    const u = sat(t / .42), v = ease((t - .048) / .36);
    const b = pulse(t, axe ? .202 : twin ? .127 : wheel ? .185 : .161, .139);
    const floor = Math.max(0, height);
    // A single, brief horizon at contact. Both arms are behind the
    // silhouettes. No extra hit marker or broad white overlay.
    const split = sat(1 - t / .133);
    const span = 164 + 46 * ease(t / .042);
    if (split > 0) {
      const axis = wheel ? -.053 : axe ? -.16 : slope * .21;
      for (const side of [-1, 1]) {
        const y = Math.min(floor - 2, Math.sin(axis) * span * side);
        const x = side * span;
        const tilt = Math.atan2(y, x);
        lance(p, 0, 0, tilt, span, 3.7 * split, ramp, .94 * split);
        p.glowLine(0, 0, x * .76, y * .76, 7, ramp[1], .72 * split);
      }
    }
    // The sword rises out of the thrust. A rear wake opens through
    // the attacker's shoulder line and dissipates over the trailing leg.
    if (fighter === 'hero' && move === 'redWedge' && t > .091) {
      const swing = sat((t - .091) / .397);
      const open = ease(swing);
      const fade = Math.sin(swing * Math.PI) ** 1.2;
      const radius = 51 + 53 * open;
      const lift = Math.min(-5, floor - 76);
      const turn = -.03 - 3.88 * swing;
      crescent(p, -84, lift, radius, radius * .72, turn, Math.min(2.38, 3.54 * swing), 14 * fade, ramp, .82 * fade, 10);
      crescent(p, -84, lift, radius + 5, radius * .72 + 4, turn - .16, Math.min(2, 2.9 * swing), 2, ramp, .72 * fade, 10);
      for (let i = 0; i < 12; i++) {
        const theta = -.5 - i * .265 - swing * .56;
        const r = radius + 8 + i % 3 * 7 * swing;
        const y = lift + Math.sin(theta) * r * .74;
        if (y < floor - 8) lance(p, -84 + Math.cos(theta) * r, y, theta + 1.18, 4 + i % 4 * 3, 1.8, ramp, fade);
      }
    }
    if (t >= .42) return;
    p.glow(0, -10, 102, ramp[1], .72 * b);
    // A radial fan opens into longer streaks in the direction of travel.
    for (let i = 0; i < 17; i++) {
      const phi = i * 2.39996;
      const theta = axe ? -1.57 + Math.sin(phi) * 1.48 : slope + Math.sin(phi) * (wheel ? .58 : twin ? 1.07 : .81);
      const r = 12 + ((i * 23) % 87 + 83) * v;
      const len = (24 + i % 4 * 12) * (1 - u);
      const x = Math.cos(theta) * r, y = Math.sin(theta) * r;
      if (y > floor - 3) continue;
      lance(p, x, y, theta + Math.PI, len, i % 4 ? 1.1 : 3.7, ramp, b * (i % 3 ? .65 : .94));
    }
    const w = v * (axe ? 128 : 99);
    p.glowLine(-w * .5, floor, w, floor, 11, ramp[1], b * .54);
    for (const side of [-1, 1]) {
      crescent(p, 0, floor, w, w * .115, side * 1.57 + u, 2.71, 3 * b, ramp, .8 * b);
    }
  },
};

// 20 authored finishes. Each stroke keeps its native hue, edge and ground plane.
// A second, wider release expands while the fighter is already recovering.
// A block keeps the shock on the outward edge, away from the face.
// The broader floor light lives behind the sprite, on a separate layer.
export const braceLight = {
  meta: { duration: .265 },
  draw(p, t, { fighter, scale = 1, mode, lifted, detached }) {
    if (detached) return;
    const ramp = colors[fighter] ?? colors.hero;
    const shield = fighter === 'sera', twin = fighter === 'ines', staff = fighter === 'karna';
    // The contact point stops glowing as the hand leaves it. Ground and
    // travelling trails have their own lifetimes.
    const release = lifted == null ? 1 : sat(1 - (t - lifted) / .05);
    if (!release) return;
    const u = sat(t / .265), a = (1 - u) ** .67 * release;
    const k = Math.min(scale, 1.28);
    const wind = ease(u * 1.7);
    const rise = .4 + .6 * pulse(t, .065, .08);
    if (shield) {
      const r = (18 + 9 * wind) * k;
      crescent(p, -r, 0, r + 4 * wind, 39 * k, -1.24, 2.48, 4 + 3 * rise, ramp, a);
      crescent(p, -r, 0, r + 12 * wind, 33 * k, -1, 2.14, 2, ramp, a * .78);
    } else {
      const angle = staff ? -.19 : twin ? -.73 : .52;
      const span = k * (9 + 26 * wind);
      lance(p, 0, 0, angle, span, 4.6 * k, ramp, a);
      lance(p, 0, 0, angle - 1.57, span * .75, 3.1 * k, ramp, a);
      if (twin || mode === 'retreat') lance(p, 0, 2, -angle, span * .9, 3, ramp, a);
      if (staff) crescent(p, 2, 0, span * .67, span * .7, -1.4, 2.6, 3, ramp, a);
    }
    p.glow(0, 0, 16 * k * rise, ramp[1], .74 * a);
    p.glow(0, 0, 7 * k * rise, white, a);
  },
};

// The final caught card leaves a directional wake. Keep it behind the
// actors and away from the instant of damage so the contact pixel reads first.
export const chainWake = {
  meta: { duration: .54 },
  draw(p, t, { fighter, chain, mode, scale, ground }) {
    const start = { draw: .042, drive: .096, flow: .061, finish: .11 }[chain.style];
    if (t < start) return;
    const ramp = colors[fighter] ?? colors.hero;
    const u = sat((t - start) / (.54 - start)), v = ease(u);
    const alpha = sat(u * 11) * (1 - u) ** .87;
    const k = Math.min(1.34, scale) * (chain.linked ? 1.1 : .94);
    const side = mode === 'retreat' ? -1 : chain.direction;
    const pitch = (chain.transfer - 1) * .26;
    const width = chain.style === 'drive' || chain.style === 'finish' ? 5 : 3;
    const rays = Math.min(5, chain.depth + 1);
    if (fighter === 'karna') {
      // A travelling seam in the floor. The fragments rise in its wake.
      for (const dir of [-1, 1]) {
        let x = 0, y = ground;
        for (let j = 1; j <= 9; j++) {
          const end = dir * j * 9 * k, lift = j % 2 * 3;
          if (j > 10 * v) break;
          p.line(x, y, end, ground - lift, ramp[j % 2 + 1], alpha);
          x = end; y = ground - lift;
          const hop = Math.max(0, Math.sin((u - j * .026) * 4.1));
          lance(p, x + dir * 7 * u, y - hop * (8 + j * 3), -1.2 * dir, 6 + lift, 2, ramp, alpha);
        }
      }
    } else if (fighter === 'sera') {
      for (let j = -2; j <= 2; j++) {
        const x = (j * 17 + 14 * v * side) * k, y = ground - (85 - 11 * Math.abs(j)) * v * k;
        const a = alpha * (1 - .16 * Math.abs(j));
        p.line(x - 8 * k, y + 9, x, y, ramp[2], a);
        p.line(x, y, x + 8 * k, y + 9, ramp[2], a);
        lance(p, x + 8 * k, y + 9, 1.57, Math.max(0, ground - y - 9), width, ramp, a);
      }
    } else if (fighter === 'liv') {
      if (mode === 'crush') {
        // The heavy hook plants at ankle height. The only moving crescent
        // is the registered blade. The chain stays in the kicked-up dust.
        for (let i = 0; i < rays + 6; i++) {
          const offset = i / (rays + 5);
          const x = (offset - .66) * (53 + 67 * v) * k;
          const y = ground - 3 - (5 + i % 4 * 4) * Math.sin(Math.PI * u);
          lance(p, x, y, -2.53 + offset * 1.9, (5 + i % 4 * 2) * (1 - u), 2, ramp, alpha);
        }
        return;
      }
      const theta = side > 0 ? -2.68 : .44;
      // Fit the entire tilted ellipse to the ground (the low hook is
      // only a few pixels above it), reserving space for the loose tips.
      const ry = 41 * k, tilt = 22 * side;
      const y = Math.min(0, ground - Math.hypot(ry, tilt) - 8);
      crescent(p, -10, y, 79 * k, ry, theta + 1.65 * u, v * 3.18, width, ramp, alpha * .54, tilt);
      for (let i = 0; i < rays + 3; i++) {
        const a = theta + v * i * .73 + u;
        const tip = y + Math.sin(a) * ry + Math.cos(a) * tilt;
        const length = Math.min(9 + 9 * v, ground - tip - 2);
        lance(p, Math.cos(a) * 82 * k, tip, a + .94, length, 2.6, ramp, alpha);
      }
    } else if (fighter === 'ines') {
      for (const dir of [-1, 1]) {
        const q = sat((u - (dir === side ? 0 : .115)) * 1.16);
        if (!q) continue;
        const x = dir * (18 + q * 50) * k;
        lance(p, x, -22 + q * 39, dir > 0 ? -2.57 : -.57, 86 * k * ease(q), width, ramp, alpha);
      }
    } else {
      const axis = pitch - .19 * side;
      for (let i = 0; i < rays; i++) {
        const d = (i % 2 ? 1 : -1) * (9 + 11 * i * v);
        lance(p, -35 * k + 40 * u, d, axis, (146 - i * 13) * v * k,
          i === 0 ? width : 1.7, ramp, alpha * (1 - i * .12));
      }
    }
  },
};

export const releaseLight = {
  meta: { duration: .46 },
  draw(p, t, { fighter, move, mode, attack, theta, height, scale = 1, strength = 3, cut }) {
    const ramp = attack ? strikeRamp(fighter) : colors[fighter] ?? colors.hero;
    const k = Math.min(1.25, scale) * (.43 + strength * .19);
    const u = sat(t / .46), fade = (1 - u) ** .76;
    const crest = fighter === 'karna' ? .202 : fighter === 'ines' ? .127 : fighter === 'liv' ? .185 : .161;
    const bloom = pulse(t, crest, crest * .72);
    const rise = ease((t - .048) / .24);
    const a = sat(.8 * (1 - sat(t / .092)) + bloom);
    if (!attack) {
      const step = mode === 'breach' || mode === 'retreat' ||
        ['bloodlessStep', 'openGatePursuit', 'shadowStep', 'shieldRush', 'scarfBreak'].includes(move);
      const dir = mode === 'retreat' ? -1 : 1;
      const radius = (10 + rise * (step ? 61 : 40)) * k;
      for (const side of [-1, 1]) {
        crescent(p, -dir * (step ? 24 * u : 0), 0, radius, radius * .19, side * 1.57 + dir * u,
          dir * 2.82, 1 + 3 * a, ramp, fade);
        if (step) {
          lance(p, 0, side * 3, dir < 0 ? 0 : Math.PI, radius * 1.48, 3.5, ramp, fade);
          if (fighter !== 'sera') lance(p, -dir * 21, -22 + side * 10, dir < 0 ? -.13 : Math.PI + .13, radius, 4, ramp, fade * .68);
        } else {
          const tilt = fighter === 'liv' ? side * 20 : side * 6;
          crescent(p, side * 4, -41 * k, radius, radius * .94, side * 1.57 - u, 2.7, 4 + 7 * a, ramp, fade, tilt);
          if (fighter === 'karna') lance(p, side * 22, 0, -1.57 + side * .31, radius * .81, 5, ramp, a);
          if (fighter === 'ines') lance(p, side * radius, -3, -1.57 - side * .58, radius, 3, ramp, a);
        }
      }
      if (step && fighter === 'sera') {
        const drive = move === 'ironGate';
        crescent(p, -11, -39 * k, radius * .71, 53 * k, -1.55, 3.1, drive ? 13 : 8, ramp, .94 * fade);
        if (drive) lance(p, 0, -4, -.04, radius * 1.1, 5, ramp, bloom);
      }
      if (mode === 'tempo') crescent(p, 0, -6, radius * .85, 12, -u * 4, 4.6, 4, ramp, bloom);
      p.glow(0, -3, 24 * k, ramp[1], .5 * a);
      chips(p, u, ramp, 47 * k, 12);
      return;
    }
    const power = k * (.59 + .41 * ease(t / .045));
    const reach = (30 + 44 * a) * power;
    p.glow(0, 0, (24 + a * 31) * k, ramp[1], .16 * fade + a * .57);
    p.glow(0, 0, 20 * k, ramp[2], a);
    // One white core at contact. The delayed accent widens in the attack's
    // own direction rather than generating a second hit marker.
    const spike = sat(1 - t / .113);
    // The contact line opens into a few separating facets. They continue to
    // move during the body hold and keep the direction of the release.
    if (strength === 3) {
      const v = sat((t - .081) / .30);
      const axis = fighter === 'karna' ? -.66 : fighter === 'liv' ? -.12 : theta;
      const tail = pulse(t, .181, .115);
      for (const [j, tilt] of [-.68, -.29, .18, .51].entries()) {
        const angle = axis + tilt;
        const distance = (11 + ease(v) * (j % 2 ? 36 : 49)) * k;
        const dx = Math.cos(angle) * distance, dy = Math.sin(angle) * distance;
        if (dy < height - 4) lance(p, dx, dy, angle + Math.PI, 19 * k * (1 - v), (4 + j) * k, ramp, tail);
      }
    }
    for (let i = 0; i < 4; i++) {
      lance(p, 0, 0, theta + Math.PI * (.5 * i + .22), (i % 2 ? 24 : 39) * power, 4.8 * k, ramp, spike);
    }
    if (cut?.move) {
      cutLight(p, t, cut, fighter === 'liv', height, k, ramp);
      // The original low wake and straight thrust use the two paths below.
      if (cut.move !== 'heroLunge' && cut.move !== 'livSweep') {
        chips(p, u, ramp, reach, 8 + strength * 3);
        return;
      }
    }
    if (fighter === 'hero') {
      const deep = move === 'pitchBlackPierce';
      const axis = deep || move === 'redWedge' ? theta : theta - .18;
      const r = Math.min((deep ? 2.17 : move === 'redWedge' ? .7 : 1.18) * reach, Math.max(8, height) / Math.max(.01, Math.sin(axis)));
      lance(p, 0, 0, axis, r, (deep ? 9 : 13) * k, ramp, a);
      lance(p, 0, 0, axis + Math.PI, r * .5, 4 * k, ramp, a);
      const c = Math.cos(axis), s = Math.sin(axis);
      const w = (10 + rise * 37) * k;
      const y = Math.min(s * 12, height - w * .84);
      if (move === 'redWedge') {
        // Unfold two flares from the same point as the painted blade.
        for (const sign of [-1, 1]) {
          const angle = axis + sign * (.45 + rise * .42);
          lance(p, 0, 0, angle, (58 + 38 * rise) * k, (10 - 5 * rise) * k, ramp, a);
          lance(p, 0, 0, angle * .71, 58 * power, 3 * k, ramp, fade);
        }
      } else if (deep) {
        // Sliding collars, each normal to the sword, mark the travelling point.
        for (let i = 0; i < 3; i++) {
          const d = (8 + i * 23 + rise * 61) * k;
          crescent(p, c * d, s * d, w * .19, w * (.66 - .15 * i), -2.5, 5.3, 3 * k, ramp, fade, -w * .13);
        }
      } else crescent(p, c * 16, y, w * .56, w * .87, -2 + rise, 4.7, 6 * k, ramp, fade, -w * .29);
      if (s > .19 && height < 56) {
        const dx = Math.min(height / s, 68) * c;
        lance(p, dx, height, -.035, 63 * k, 4.2, ramp, bloom);
        lance(p, dx, height, -.83, 45 * k, 4.8, ramp, bloom);
      }
      if (move === 'vigilLockdown') {
        // The new descending blade ends at the floor. Open the seal up
        // the defender's side of the strike, away from the sword hand.
        const lock = pulse(t, .128, .126);
        const lift = ease((t - .022) / .14);
        const length = lift * 120 * k;
        lance(p, 0, 0, -1.29, length, 13 * k, ramp, lock);
        lance(p, 18 * k, height, -1.12, length * .81, 7 * k, ramp, lock);
        p.glowLine(4, -7, length * .22, -length * .82, 17, ramp[2], .71 * lock);
        crescent(p, 0, -length * .49, length * .42, length * .49, 1.57, -3.05 * lift, 9 * k, ramp, lock, -length * .22);
      }
      p.glowLine(0, 0, r * c, r * s, 6, ramp[1], a * .65);
    } else if (fighter === 'liv') {
      const spin = move === 'spinningEdge';
      const low = move === 'thornfieldSweep';
      const w = (low ? 24 : 24 + 64 * rise) * k;
      // The low contact leaves a single taper. The registered hooked
      // tip, rather than a complete second ring, carries the recovery.
      const trail = low ? .5 * fade * sat((.153 - t) / .117) : fade;
      const phi = spin ? -.98 : .42;
      crescent(p, 0, -10, w, w * (spin ? .51 : .26), phi - 3.18 + rise, low ? 2.6 : 3.35, (6 + 10 * a) * k, ramp, trail, spin ? -21 : 10);
      if (!low) crescent(p, 0, -11, w * .87, w * .25, phi + 2.3 + rise, 2.55, 5 * k, ramp, fade, spin ? -16 : 8);
      lance(p, 0, 0, spin ? -.88 : -.20, reach * (low ? .51 : .93), 6 * k, ramp, a);
    } else if (fighter === 'karna') {
      const cleave = move === 'hearthShatter';
      const y = Math.max(0, height);
      lance(p, 0, 0, cleave ? -1.95 : -.18, reach * 1.4, 11 * k, ramp, a);
      if (cleave) {
        // The split starts under the axe head. Embers travel outwards
        // after the first vent, leaving the arm and chest uncovered.
        const lift = ease((t - .012) / .138);
        const fire = pulse(t, .121, .119);
        const h = 118 * k * lift;
        p.glowLine(0, 0, .13 * h, -.71 * h, 24, ramp[2], .94 * fire);
        lance(p, 0, 0, -1.43, h, 15 * k, ramp, fire);
        lance(p, 6 * k, 0, -1.08, .86 * h, 10 * k, ramp, fire);
        lance(p, -4 * k, 0, -1.86, .74 * h, 8 * k, ramp, fire);
      }
      for (const sign of [-1, 1]) {
        lance(p, 0, y, sign === 1 ? -.06 : -3.08, rise * 95 * k, 6 * k, ramp, bloom);
        for (let i = 0; i < 3; i++) {
          const lift = pulse(t, .15 + i * .052, .125);
          lance(p, sign * (10 + 17 * i) * k, y, -1.57 + sign * (.27 + i * .21),
            (cleave ? 61 : 31) * lift * k, 6 * k, ramp, lift);
        }
      }
    } else if (fighter === 'ines') {
      const tilt = move === 'tornVeil' ? .59 : .94;
      for (const side of [-1, 1]) {
        const flash = pulse(t, side === -1 ? .054 : .148, .103);
        lance(p, 0, 0, side * tilt, k * (33 + 56 * flash), k * 5, ramp, flash);
        lance(p, 0, 0, side * tilt + Math.PI, 46 * k, 3, ramp, flash);
      }
    }
    chips(p, u, ramp, 104 * k, 22, theta);
    chips(p, (t - crest * .74) / .26, ramp, 64 * k, 14, theta + .55);
  },
};

// One resolved hit, drawn at the painted edge. These are continuations
// of its path. No independent contact flashes, extra hit sounds or text.
function cutLight(p, t, { move, count, wounds, trained, spin }, hook, height, k, ramp) {
  const u = sat(t / .46);
  const fade = (1 - u) ** .75;
  const rise = ease(t / .23);
  const flare = sat(1 - t / .11);
  const carry = pulse(t, hook ? .167 : .136, .159);
  const flash = Math.min(1, flare + carry);
  const side = hook ? -1 : 1;
  const reach = (34 + 66 * rise) * k;
  const floor = Math.max(0, height);
  const arc = (x, y, w, h, start, sweep, r, a, tilt = 0) =>
    crescent(p, x, Math.min(y, floor - Math.hypot(h, tilt) - 1), w, h, start, sweep, r, ramp, a, tilt);
  const ray = (x, y, angle, length, width, a) => {
    const dy = Math.sin(angle);
    lance(p, x, y, angle, dy > 0 ? Math.min(length, (floor - y) / dy) : length, width, ramp, a);
  };

  if (move === 'quickCut') {
    // A wrist flick. Leave room for a larger subsequent payoff.
    const tilt = hook ? .23 : -.36;
    ray(0, 0, tilt, reach, 6 * k, flash);
    ray(0, 0, tilt - Math.PI, reach * .42, 3 * k, fade);
    arc(8, 0, reach * .45, reach * .36, -.88 - side * rise, side * 2.7, 5 * k, flash, -9);
  } else if (move === 'woundCut') {
    // Open one low notch and tear out of it in the direction of recoil.
    // The short splinters count only hits actually taken in this volley.
    const tilt = hook ? -1.01 : -.68;
    ray(0, 0, tilt, reach * 1.17, 11 * k, flash);
    ray(0, 0, -.11, reach * .66, 5 * k, fade);
    for (let i = 0; i < Math.min(3, wounds); i++) {
      const a = pulse(t, .09 + i * .04, .128);
      ray(8 + i * 11, -3, tilt - .45, a * reach * .72, 5 * k, a);
    }
  } else if (move === 'edgeBurst') {
    // The stored axis uncoils in three rotating, separated facets.
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + side * (.46 + rise * 1.54);
      const w = reach * .62;
      arc(0, 0, w, w * .75, a, side * 1.67, k * (5 + 6 * carry), fade, side * 11);
      ray(0, 0, a, reach * .86, 6 * k, flash);
    }
  } else if (move === 'cleave' && spin) {
    // 회전 베기: 세로로 쪼개는 기둥 대신 몸을 도는 낮은 궤적. 검은 검사의 큰 궤적은 그림에 있다.
    if (hook) arc(-46 * k, 2, reach * 1.05, reach * .3, 2.6 - 3.4 * rise, -2.5, 9 * k * fade, flash, 5);
    for (const dir of [-1, 1]) ray(0, floor, dir === 1 ? -.05 : -3.09, reach, 6 * k, flash);
  } else if (move === 'cleave') {
    // A single descending plane ending in two ground fractures.
    const axis = hook ? -1.43 : -1.89;
    ray(0, 0, axis, (96 + 61 * rise) * k, 17 * k * fade, flash);
    ray(7, 0, axis + .07, 120 * k, 2, fade);
    for (const dir of [-1, 1]) {
      ray(0, floor, dir === 1 ? -.05 : -3.09, reach, 6 * k, flash);
      ray(0, floor, axis + dir * .84, reach * .67, 8 * k, carry);
    }
  } else if (move === 'heroRelease') {
    // Parallel sword scars peel away from the ground on the return.
    for (let i = -1; i <= 1; i++) {
      const x = i * 29 * k * rise;
      const a = i ? carry : flash;
      ray(x, 0, -1.08, reach * (i ? .8 : 1.27), k * (i ? 6 : 11), a);
      ray(x + 3, 0, -1.08, reach * .52, 2, fade);
    }
  } else if (move === 'livReap') {
    // The crook closes inwards around the same point as the pulling hand.
    const r = (28 + 32 * (1 - rise)) * k;
    arc(-25 * rise, -28, r, r * .68, -.72 + rise * 2.7, 4.46, 10 * k, fade, -9);
    for (let i = 0; i < 3; i++) {
      const x = 22 + 18 * i - 46 * rise;
      ray(x, -6 - i * 8, -2.73, reach * .51, 5 * k, flash);
    }
  } else if (move === 'heroOath') {
    // A rising crossed cut, bookended by a fine gold bevel.
    const w = reach * 1.36;
    ray(0, 0, -.92, w, 15 * k, flash);
    ray(0, 0, 2.22, w, 9 * k, flash);
    ray(0, 0, -2.24, w * .53, 6 * k, carry);
    ray(0, 0, .90, w, 8 * k, carry);
    p.glowLine(4, 0, 4 + .6 * w, -.8 * w, 3, gold, .8 * flash);
  } else if (move === 'livHarvest') {
    // A full rotation with thorn tips growing along its outer rim.
    const w = reach * .78, sweep = 4.14 * rise;
    arc(0, 0, w, w * .86, 1.3, -sweep, 13 * k, fade, -16);
    arc(0, 0, w * 1.13, w, 1.3, -sweep, 3 * k, fade, -16);
    for (let i = 0; i < 6; i++) {
      const angle = 1.3 - i * .63;
      if (sweep > i * .63) ray(w * Math.cos(angle), w * .86 * Math.sin(angle), angle - .86, 32 * k, 6 * k, carry);
    }
  }
  // One tempered rim for a trained blade. Three linked cards carry
  // their last trace farther than two without adding another impact.
  if (trained || count >= 3) {
    const spread = ease((t - .04) / .3);
    const tint = trained ? gold : ramp[2];
    for (const sign of [-1, 1]) {
      const x = sign * reach * spread;
      p.glowLine(0, 0, x, Math.min(floor, -side * x * .36), 4, tint, .85 * carry);
      p.line(0, 0, x, Math.min(floor, -side * x * .36), tint, fade);
    }
  }
}

// Stitches the two actual blade sockets, behind the body. The sabre draws
// taut, the polearm swings wide. Never paint a second incoming projectile.
const steel = ['#294785','#8fb4d8','#e3f6ff'].map(c => hex(c));
const bronze = ['#74411e','#e59d4b','#ffe29e'].map(c => hex(c));
export const echoStroke = {
  meta: { duration:.36 },
  draw(p, t, { echo, dx, dy }) {
    const { crown, depth, side, school, last, braced } = echo;
    const ramp = school === 'ironPoint' ? steel : school === 'hookBind' ? bronze
      : school === 'hookReap' ? colors.liv : colors.hero;
    const hook = school.startsWith('hook');
    const u = sat(t / (crown && last ? .36 : .23));
    if (u >= 1) return;
    const fade = 1 - u * u;
    const power = Math.min(5, depth);
    const size = (braced ? .88 : 1) * (10 + power * 3);
    if (dx != null) {
      const bend = school === 'ironPoint' ? 5 : hook ? 37 : 19;
      const n = Math.ceil(Math.hypot(dx,dy) + 3.5 * bend);
      for (let i = 0; i <= n; i++) {
        const a = i / n, s = Math.sin(a * Math.PI);
        const x = dx * a + s * bend * (1 + u * .7);
        const y = dy * a + side * s * (hook ? bend * (1 - 2 * a) : 8);
        const alpha = fade * s * (1 - a * .54);
        for (let k = 0; k < (3 + power) * s * fade; k++) {
          p.blend(x - k, y - k * side * .44, k === 0 ? ramp[2] : k < 3 ? ramp[1] : ramp[0], alpha);
        }
        if (i % 5 === 0) p.glow(x, y, 5, ramp[1], .51 * alpha);
      }
    }
    if (hook) {
      crescent(p, 1, 0, size * (1 + u), size * .76, side * (1.7 - u * 3), -side * 3.75, 5 * fade, ramp, fade, -size * .38);
    } else {
      const angle = school === 'ironPoint' ? -.07 : side * .69;
      lance(p, 0, 0, angle, size * 2.5, 3, ramp, fade);
      lance(p, 0, 0, angle + Math.PI, size * 1.42, 2, ramp, fade);
    }
    if (!crown || !last) return;
    for (let i = -2; i <= 2; i++) {
      const a = i * (hook ? .41 : .22) - .34;
      const r = ease(u) * (hook ? 43 : 24);
      lance(p, Math.cos(a) * r, Math.sin(a) * r, a, (3 - Math.abs(i)) * (hook ? 15 : 24), 4, ramp, fade);
    }
    chips(p, u, ramp, 74, 12, -.32);
  },
};

// 돌려막기 카드의 궤적: 무기 끝이 몸 둘레에 그리는 두 겹의 초승달. 앞날이 지나간 자리는 곧 사라져 원이 닫히지 않는다.
export const whirlRing = {
  meta: { duration: .52 },
  draw(p, time, { fighter, dur = .44, low = false }) {
    const u = time / dur;
    if (u >= 1.18) return;
    const ramp = colors[fighter] ?? colors.hero;
    const hook = fighter === 'liv';
    const y = low ? 16 : hook ? -25 : -4;
    const fade = sat(u * 6) * sat((1.18 - u) * 3.2);
    const head = -2.5 + ease(u) * Math.PI * 2.1;
    const tail = 1.1 + 1.9 * pulse(u, .45, .6);
    crescent(p, 0, y, hook ? 60 : 64, hook ? 19 : 54, head - tail, tail, hook ? 7 : 6, ramp, fade, hook ? -7 : 10);
    crescent(p, 0, y, hook ? 46 : 50, hook ? 13 : 42, head - tail * .7 - .5, tail * .7, 3, ramp, fade * .6, hook ? -5 : 8);
  },
};
