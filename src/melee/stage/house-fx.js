// The duel's own contact effects, drawn for its sprites (about 130 px tall at 1:1): a blade meeting a blade,
// a blow landing on a body, and boots kicking up dust. They replace the stock pixelfx bursts that every beat
// shared in a new colour: those opened on a 40 px white bloom, rang a hairline circle and then scattered a
// hundred 1 px flecks for a third of a second, so no contact had a shape of its own.
//
// Each one has one focal shape that says what happened, reads in two frames and is gone in a third of a second:
// a star and a crescent thrown back towards the attacker for a deflection, a lopsided splinter driven along the
// blow for a hit, lit puffs for dust. Hard ramp steps for the shapes, softness only in light and in the dust.

import { Rng, WHITE, clamp, ease, fit } from '../../vendor/pixelfx/core/index.js';

const STEEL = ['#141c26', '#2c4052', '#55788e', '#8fbccb', '#cdeef4', '#f2fdff', '#ffffff'];
const DUST = ['#1a1410', '#3a2e24', '#5a4838', '#7e6a54', '#a08a70', '#c4ae90', '#e4d4b8'];

/** Sparks: hot streaks that fly, fall, skip once off the floor and cool down the ramp as they die. */
function sparks(R, n, aim, cone, [v0, v1], [l0, l1], floor) {
  return Array.from({ length: n }, (_, i) => {
    const a = aim + R.range(-cone, cone), v = R.range(v0, v1);
    return { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: R.range(l0, l1), delay: i > n - 3 ? R.range(0.01, 0.03) : 0, floor, skipped: false };
  });
}

function stepSparks(list, dt, gravity = 520) {
  for (const s of list) {
    if (s.delay > 0) { s.delay -= dt; continue; }
    s.age += dt;
    s.vx *= 1 - 3.2 * dt;
    s.vy += gravity * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.y > s.floor && s.vy > 0) {
      s.y = s.floor;
      if (s.skipped) { s.vy = 0; s.vx *= 0.5; } else { s.vy *= -0.32; s.vx *= 0.6; s.skipped = true; }
    }
  }
}

function drawSparks(p, list, C) {
  for (const s of list) {
    if (s.delay > 0 || s.age >= s.life) continue;
    const u = s.age / s.life;
    const tail = 0.016 + 0.01 * (1 - u);
    const head = u < 0.25 ? WHITE : u < 0.5 ? C[5] : u < 0.78 ? C[4] : C[3];
    const body = u < 0.25 ? C[5] : u < 0.5 ? C[4] : C[3];
    p.line(s.x - s.vx * tail, s.y - s.vy * tail, s.x, s.y, body);
    p.px(s.x, s.y, head);
  }
}

/** A 4-point star, long along `aim`: tapered triangle arms, a pale outer blade round a white inner one. */
function star(p, aim, long, short, C, k = 1) {
  const arms = [[aim, long, 3.4], [aim + Math.PI, long * 0.42, 2.8], [aim - Math.PI / 2, short, 3], [aim + Math.PI / 2, short * 0.7, 2.6]];
  const blade = (a, L, w, c) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    p.tri(-sa * w, ca * w, sa * w, -ca * w, ca * L, sa * L, c);
  };
  for (const [a, L, w] of arms) blade(a, L * k, w * k, C[5]);
  for (const [a, L, w] of arms) blade(a, L * k * 0.62, w * k * 0.5, WHITE);
  p.disc(0, 0, 2.2 * k, WHITE, 1);
}

/** A crescent of shock opening along `aim`: thick and white-hot when born; it dies by burning in from its tips
 * and stepping down the ramp, never by dithering into a dotted ring. */
function crescent(p, aim, r, width, span, C, life) {
  if (life <= 0) return;
  const sp = span * (0.35 + 0.65 * life), main = life > 0.66 ? C[5] : life > 0.33 ? C[4] : C[3];
  p.arc(0, 0, r + width * 0.5 + 0.8, 1, aim - sp, aim + sp, C[2]);
  p.arc(0, 0, r, width, aim - sp, aim + sp, main);
  if (width > 1.6 && life > 0.5) p.arc(0, 0, r - width * 0.35, 1, aim - sp * 0.7, aim + sp * 0.7, WHITE);
}

/**
 * Clash: steel meets steel (a guard) or a blade is turned (a parry). o.aim is where the deflected force goes,
 * back towards the attacker; o.power 0..2 scales it; o.precise adds the second ring of a perfect parry.
 */
export const clash = {
  meta: { name: 'Clash', duration: 0.36, options: { palette: STEEL, aim: -0.5, spray: null, power: 1, precise: false, floor: 40, seed: 1 } },
  create(o) {
    const C = fit(o.palette, 7), R = new Rng(o.seed), pw = clamp(o.power, 0, 2), aim = o.aim;
    const list = sparks(R, Math.round(5 + 4 * pw), o.spray ?? aim, 0.7, [150, 260 + 60 * pw], [0.14, 0.24 + 0.06 * pw], o.floor);
    const embers = o.precise || pw >= 1 ? Array.from({ length: 3 }, () => ({ x: R.range(-6, 6), y: R.range(-4, 2), vy: R.range(10, 24), phase: R.range(0, 6) })) : [];
    let t = 0;
    return {
      update(dt) { t += dt; stepSparks(list, dt); },
      draw(p) {
        const reach = 16 + 10 * pw;
        // the crescent(s): the blow's energy, thrown back
        const grow = ease.outExpo(clamp(t / 0.2));
        const fade = 1 - clamp((t - 0.08) / 0.12);
        crescent(p, aim, 4 + reach * grow, Math.max(1, 3.6 - t * 16), 0.95, C, fade);
        if (o.precise && t > 0.035) {
          // a perfect parry rings twice: a second, tighter crescent inside the first
          const g2 = ease.outExpo(clamp((t - 0.035) / 0.2));
          crescent(p, aim, 3 + reach * 0.62 * g2, Math.max(1, 2.6 - (t - 0.035) * 14), 0.7, C, 1 - clamp((t - 0.11) / 0.11));
        }
        drawSparks(p, list, C);
        // the hero frame: a star that holds two frames, then a smaller cooler one
        if (t < 0.05) star(p, aim, 15 + 9 * pw, 9 + 5 * pw, C, 1 + 0.25 * pw);
        else if (t < 0.09) star(p, aim, 11 + 6 * pw, 6 + 3 * pw, [C[0], C[1], C[2], C[3], C[3], C[3], C[4]], 0.75);
        for (const e of embers) {
          const age = t - 0.06;
          if (age < 0 || age > 0.28) continue;
          if (Math.sin(age * 40 + e.phase) > -0.3) p.px(e.x + Math.sin(age * 9 + e.phase) * 2, e.y + e.vy * age, age < 0.14 ? C[5] : C[4]);
        }
        const pop = Math.exp(-t / 0.045);
        if (pop > 0.02) {
          p.glow(0, 0, 14 + 8 * pw, C[4], 0.55 * pop);
          p.glowLine(0, 0, Math.cos(aim) * reach, Math.sin(aim) * reach, 3, C[5], 0.22 * pop);
        }
      },
    };
  },
};

/**
 * Impact: a blow lands on a body. A lopsided splinter of light driven along the blow (o.aim, where the blow
 * travels), shards torn off ahead of it and a short spray; o.power 0..2.
 */
export const impact = {
  meta: { name: 'Impact', duration: 0.32, options: { palette: STEEL, aim: 0, power: 1, floor: 40, seed: 1 } },
  create(o) {
    const C = fit(o.palette, 7), R = new Rng(o.seed), pw = clamp(o.power, 0, 2), aim = o.aim;
    const spikes = Array.from({ length: 7 }, (_, i) => {
      const a = aim + (i / 7) * Math.PI * 2 + R.range(-0.18, 0.18);
      const along = Math.cos(a - aim);
      return { a, L: (10 + 6 * pw) * (0.55 + 0.45 * Math.max(0, along)) * R.range(0.8, 1.15) + (along > 0.9 ? 8 + 6 * pw : 0) };
    });
    const shards = Array.from({ length: Math.round(3 + 2 * pw) }, () => {
      const a = aim + R.range(-0.55, 0.55), v = R.range(90, 170 + 40 * pw);
      return { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - R.range(10, 40), len: R.range(4, 7 + 2 * pw), life: R.range(0.14, 0.22) };
    });
    const list = sparks(R, Math.round(4 + 3 * pw), aim, 0.6, [140, 240 + 50 * pw], [0.12, 0.22], o.floor);
    let t = 0;
    return {
      update(dt) {
        t += dt;
        stepSparks(list, dt);
        for (const s of shards) { s.vx *= 1 - 5 * dt; s.vy += 300 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
      },
      draw(p) {
        const burst = (k, fill, rim) => {
          const pts = spikes.flatMap((s, i) => {
            const n = spikes[(i + 1) % spikes.length], mid = (s.a + n.a + (n.a < s.a ? Math.PI * 2 : 0)) / 2;
            return [[Math.cos(s.a) * s.L * k, Math.sin(s.a) * s.L * k], [Math.cos(mid) * 3 * k, Math.sin(mid) * 3 * k]];
          });
          p.poly(pts, rim);
          const inner = pts.map(([x, y]) => [x * 0.62, y * 0.62]);
          p.poly(inner, fill);
        };
        if (t < 0.034) { p.disc(0, 0, 5 + 3 * pw, WHITE, 1); burst(1, WHITE, C[5]); }
        else if (t < 0.05) burst(1, WHITE, C[5]);
        else if (t < 0.08) burst(1.18, C[5], C[3]);
        else if (t < 0.11) burst(1.3, C[3], C[2]);
        for (const s of shards) {
          const u = t / s.life;
          if (u >= 1) continue;
          const sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp, L = s.len * (1 - u * 0.6);
          // a wedge: wide and hot at the front, a point at the back
          p.tri(s.x, s.y, s.x - ux * L - uy * 1.2, s.y - uy * L + ux * 1.2, s.x - ux * L + uy * 1.2, s.y - uy * L - ux * 1.2, u < 0.4 ? C[5] : C[4]);
          p.px(s.x, s.y, u < 0.5 ? WHITE : C[5]);
        }
        drawSparks(p, list, C);
        const pop = Math.exp(-t / 0.05);
        if (pop > 0.02) {
          p.glow(0, 0, 16 + 8 * pw, C[4], 0.6 * pop);
          p.glowLine(0, 0, Math.cos(aim) * 20, Math.sin(aim) * 20, 3, C[5], 0.2 * pop);
        }
      },
    };
  },
};

/**
 * Dust: boots on stone. Lit, translucent puffs roll out from the feet (o.dir: 1 to the right, -1 to the left,
 * 0 both ways) and rise as they thin; a few grit chips tick off the floor. y = 0 is the floor.
 */
export const dust = {
  meta: { name: 'Dust', duration: 0.62, options: { palette: DUST, power: 1, dir: 0, seed: 1 } },
  create(o) {
    const C = fit(o.palette, 7), R = new Rng(o.seed), pw = clamp(o.power, 0, 2);
    const side = () => (o.dir ? Math.sign(o.dir) : R.pick([-1, 1]));
    const puffs = Array.from({ length: Math.round(6 + 5 * pw) }, () => {
      const s = side();
      return { x: s * R.range(0, 9), y: -R.range(0, 1.5), vx: s * R.range(30, 80 + 35 * pw), vy: -R.range(2, 9), r0: R.range(1.5, 2.5), r1: R.range(3.5, 5 + 2 * pw), life: R.range(0.3, 0.52), delay: R.range(0, 0.05) };
    });
    const grit = Array.from({ length: Math.round(2 + 2 * pw) }, () => {
      const s = side();
      return { x: s * R.range(2, 5), y: -1, vx: s * R.range(30, 80), vy: -R.range(50, 110), life: R.range(0.25, 0.4), c: R.pick([C[2], C[3]]) };
    });
    let t = 0;
    return {
      update(dt) {
        t += dt;
        for (const q of puffs) {
          if (t < q.delay) continue;
          q.vx *= 1 - 4.2 * dt; q.vy *= 1 - 2.5 * dt;
          q.x += q.vx * dt; q.y += q.vy * dt;
        }
        for (const g of grit) {
          g.vy += 420 * dt; g.x += g.vx * dt; g.y += g.vy * dt;
          if (g.y > 0) { g.y = 0; g.vy *= -0.3; g.vx *= 0.5; }
        }
      },
      draw(p) {
        for (const q of puffs) {
          const u = (t - q.delay) / q.life;
          if (u < 0 || u >= 1) continue;
          // a low, wide roll: overlapping discs keep it flat; cool underside, warm lit crown; thins as it spreads
          const r = q.r0 + (q.r1 - q.r0) * ease.outQuart(u), a = 0.6 * (1 - u) ** 1.5;
          for (const dx of [-0.7, 0, 0.7]) p.disc(q.x + dx * r, q.y - (dx ? 0 : r * 0.15), r * (dx ? 0.72 : 1), C[3], a);
          p.disc(q.x - r * 0.15, q.y - r * 0.45, r * 0.55, C[5], a * 0.75);
        }
        for (const g of grit) if (t < g.life) p.px(g.x, g.y, g.c);
      },
    };
  },
};
