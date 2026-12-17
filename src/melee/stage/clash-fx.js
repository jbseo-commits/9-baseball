import { hex } from '../../vendor/pixelfx/core/color.js';

const white = hex('#fffce1');
const bronze = hex('#ff9147');
const gold = hex('#ffe36d');
const steel = hex('#8ad8ff');
const ruby = hex('#ff3948');
const jade = hex('#45ffb1');

// The spray starts on the actual blade, even while the actors are held.
// A block sheds filings down the edge. A parry opens toward the shooter.
export const catchSpray = {
  meta: { duration: .168 },
  draw(p, t, { parry, precise, low, tight, rear }) {
    const u = t / .168, fade = 1 - u, open = 1 - fade ** 3;
    const size = (tight ? .74 : 1) * (precise ? 1.15 : 1);
    const ink = parry ? gold : steel;
    const n = rear ? 0 : parry ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const a = (parry ? -1.27 + i * .415 : -.63 + i * .64) - (low ? .28 : 0);
      const r = (5 + open * (15 + (i * 19 % 23))) * size;
      const tail = r - Math.min(r, (parry ? 15 : 9) * fade * size);
      const dx = Math.cos(a), dy = Math.sin(a);
      const x = r * dx, y = r * dy + u * u * (parry ? 4 : 13);
      p.line(dx * tail, y - dy * (r - tail), x, y, i % 2 ? ink : bronze, fade);
      p.dot(x, y, white, fade);
      if (i % 2) p.glow(x, y, 4 * size, ink, .68 * fade);
    }
    if (!parry) return;
    // Show the catch on the very first frame, before the shards spread.
    const half = (precise ? 92 : 59) * size * (1 + .45 * open);
    const core = fade ** 2;
    // Only the contact and the outward ray cross the front of the body.
    // The long afterglow going back towards the eyes is behind both actors.
    const start = rear ? -half : -4, end = rear ? -4 : half;
    p.glowLine(start, 0, end, 0, precise ? 6 : 3, ink, .83 * core);
    p.line(start, 0, end, 0, white, core);
    if (rear) return;
    p.tri(-3, 1, 3, 1, 1, -half * .57, ink, core);
    p.line(0, -half * .58, 0, half * .4, white, core);
    // The thin leading edge breaks open into two wings, leaving the
    // centre clear for the projectile coming back through the opening.
    const r = (7 + 25 * open) * size;
    for (const sign of [-1, 1]) {
      const angle = .12 + u * .62;
      const a = sign > 0 ? angle : -1.14;
      const b = sign > 0 ? 1.14 : -angle;
      p.arc(0, 0, r, 2 * fade + .5, a, b, bronze, fade);
      p.arc(0, 0, r - 1, 1, a, b, white, fade);
    }
  },
};

// A short directional break through the far side of the target, behind
// its silhouette. The face, damage number and weapon remain unobscured.
export const strikeThrough = {
  meta: { duration: .208 },
  draw(p, t, { hook, heavy, tight }) {
    const u = t / .208, fade = 1 - u;
    const drive = 1 - fade ** 4;
    const size = (heavy ? 1.18 : 1) * (tight ? .85 : 1);
    const light = hook ? jade : ruby;
    const slope = hook ? -.36 : .23;
    if (!tight) {
      // The returned bolt crosses an entire lane. Expand on the far side
      // of the silhouette and leave the damage digits clear above it.
      const radius = (26 + 43 * drive) * size;
      const alpha = fade * (.4 + .6 * drive);
      p.glowLine(-radius * 1.35, 0, radius * 1.55, 0, 7 * fade, light, alpha);
      p.line(-radius * 1.35, 0, radius * 1.55, 0, white, alpha);
      for (const a of [-.92, .26, 1.93, 3.25]) {
        p.arc(0, 0, radius, 3 * fade, a, a + .83 * fade, light, alpha);
        p.arc(0, 0, radius + 1, 1, a, a + .68 * fade, white, alpha);
        const x = Math.cos(a), y = Math.sin(a);
        p.line(radius * x, radius * y, (radius + 17) * x, (radius + 17) * y, gold, alpha);
      }
    }
    for (let i = -2; i <= 2; i++) {
      const end = (21 + (i === 0 ? 89 : i === -1 ? 64 : 46) * drive) * size;
      const start = end * (.13 + .81 * u);
      const angle = slope + .27 * i;
      const w = (i === 0 ? 8 : 3) * size * fade;
      const x = end, y = angle * end;
      p.tri(start, start * angle - w, start, start * angle + w, x, y, light, .87 * fade);
      p.glowLine(start, start * angle, x, y, w + 3, light, .71 * fade);
      p.line(start, start * angle, x, y, i % 2 ? gold : white, fade);
      p.rect(x + 4, y + 5 * i, i ? 2 : 4, 2, white, fade);
    }
  },
};
