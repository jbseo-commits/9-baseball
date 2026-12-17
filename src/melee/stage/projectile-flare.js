// The leading pixel stays on the gameplay ray. Everything behind it is
// sampled from that very same path, including a high lob's falling tail.
import { hex } from '../../vendor/pixelfx/core/color.js';

const ramp = (...colors) => colors.map(hex);
const gold = ramp('#48192e', '#ee481d', '#ff9426', '#ffdb63', '#fffbd6');
const scarlet = ramp('#421332', '#ea0644', '#ff2830', '#ff8b45', '#fff3b3');
const violet = ramp('#281a49', '#783dff', '#ad70ff', '#f1baff', '#fffaff');
const copper = ramp('#53182a', '#e52d34', '#ff623a', '#ffb259', '#fff4be');
const jade = ramp('#0d343d', '#008795', '#39e1d0', '#affff0', '#f0fffc');
const heat = o => o.back ? (o.heavy ? gold : jade) : o.red ? scarlet
  : o.profile === 'drop' ? violet : o.profile === 'sweep' ? copper : gold;

// The heavy draw winds in around the moving nock. The split arcs close
// before release, leaving the flash and the flying head room to read.
export const heavyDraw = {
  meta: { duration: .62 },
  draw(p, t, { tight }) {
    const u = t / .62, fade = Math.min(1, u * 6, (1 - u) * 8);
    const [, red, fire, warm, white] = scarlet;
    const radius = (tight ? .64 : 1) * (31 - 24 * u * u);
    const angle = u * (3.6 + 2 * u);
    for (let i = 0; i < 3; i++) {
      let prev;
      for (let j = 0; j <= 13; j++) {
        const a = angle + i * Math.PI * 2 / 3 + j * .105;
        const r = radius * (1.15 - j * .025);
        const x = Math.cos(a) * r * .66, y = Math.sin(a) * r;
        if (prev) {
          p.line(...prev, x, y, j > 10 ? warm : red, fade * (.38 + .047 * j));
          if (j > 7) p.line(prev[0] + 1, prev[1], x + 1, y, fire, fade);
        }
        if (j === 13) {
          p.glow(x, y, 7, red, fade);
          p.dot(x, y, white, fade);
        }
        prev = [x, y];
      }
    }
    for (let i = 0; i < 9; i++) {
      const phase = (i / 9 + u * 2) % 1;
      const a = i * 2.4 + u;
      const x = Math.cos(a) * radius * .9, y = Math.sin(a) * radius * 1.35;
      p.line(x * phase, y * phase, x * (phase + .15), y * (phase + .15), i % 3 ? fire : warm, fade);
    }
    p.glow(0, 0, 14 + u * 7, red, fade * (1 + u));
    p.glow(0, 0, 5 + u * 5, warm, u);
    p.line(-4 - 10 * u, 0, 4 + 10 * u, 0, white, fade);
    p.line(0, -2 - 6 * u, 0, 2 + 6 * u, warm, fade);
  },
};

// Crossed glints pull into the drawn bow. These belong to the drawing
// socket, which is not necessarily the released arrow's origin.
export const bowFocus = {
  meta: { duration: .104 },
  draw(p, t, o) {
    const [, edge, flame, light, white] = heat(o);
    const u = t / .104;
    const r = 2 + (1 - u) ** 2 * (o.red ? 21 : 14);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4 + u * .51;
      const x = Math.cos(a), y = Math.sin(a);
      p.line(x * r, y * r, x * (r + 5), y * (r + 5), flame, .86);
      p.dot(x * r, y * r, white);
    }
    p.glow(0, 0, 10 + u * 8, edge, .55 + u);
    p.line(-2, 0, 2, 0, white);
    p.line(0, -2 - u * 4, 0, 2 + u * 4, light);
    p.glow(0, 0, 5, white, .6);
  },
};

// Break the rim into two curling plumes, clearing the lane as the head
// leaves the socket. No flash over the rest of the screen.
export const launchFlare = {
  meta: { duration: .148 },
  draw(p, t, o) {
    const [, edge, flame, light, white] = heat(o);
    const u = t / .148, k = (1 - u) ** 2, grow = 1 - k * k;
    const size = o.tight ? .47 : o.red ? 1.32 : 1;
    const height = (5 + grow * 26) * size;
    const x = grow * size * 9;
    p.glow(x, 0, 24 * size, edge, 1.6 * k);
    p.glow(x, 0, 13 * size, light, 1.1 * k);
    for (const side of [-1, 1]) {
      let ax = x, ay = 0;
      for (let i = 1; i <= 9; i++) {
        const v = i / 9, y = side * height * v;
        const bx = x - size * (15 * v * v - 5 * v);
        if (v > u * .77) {
          p.line(ax - 1, ay, bx - 1, y, flame, k);
          p.line(ax, ay, bx, y, i < 6 ? white : light, Math.min(1, k * 1.4));
        }
        ax = bx; ay = y;
      }
      for (let i = 0; i < (o.red ? 5 : 3); i++) {
        // Keep even the outermost red spark within the release silhouette.
        const dx = (4 - (o.red ? 10 : 13) * i) * grow * size;
        const dy = side * (8 + (i * 11 + 8 * side + 8) % 19) * grow * size;
        p.line(dx, dy, dx + 7 * size * k, dy * .79, i % 2 ? flame : light, k);
        p.dot(dx, dy, white, k);
      }
    }
    if (u < .5) {
      p.tri(-10 * size, -3 * size, 24 * size, 0, -10 * size, 3 * size, light, k);
      p.line(-13 * size, 0, 24 * size, 0, white);
    }
  },
};

// Convert world samples to the rotated arrow's local space. No frame
// history is required, so pausing or skipping frames cannot bend the wake.
export function traceFlight(path, u, head, angle, strong) {
  const c = Math.cos(angle), s = Math.sin(angle);
  // At 30 Hz a heavy shot can travel a quarter of the screen between
  // drawings. Connect at least two such steps along the real trajectory.
  const span = Math.min(u, strong ? .76 : .62);
  const points = [];
  for (let i = 0; i <= 10; i++) {
    const at = path(u - span * i / 10);
    const x = at.x - head.x, y = at.y - head.y;
    points.push([x * c + y * s, y * c - x * s]);
  }
  return points;
}

// A moving bow wave opens behind the tip and peels away on both sides.
// Fade before the receiving hand takes over. The trailing streaks share
// the arrow's curvature rather than extending the tangent through a lob.
function pressure(p, pts, progress, strong, edge, flame, light, white) {
  const intensity = Math.min(1, progress * 6, (1 - progress) * 5);
  if (intensity <= 0) return;
  const scale = strong ? 1.3 : 1;
  for (const sign of [-1, 1]) {
    const radius = sign * scale * (8 + 9 * progress);
    let x = -6, y = sign * 2;
    for (let i = 1; i <= 6; i++) {
      const v = i / 6;
      const nx = -6 - (4 * v + 16 * v * v) * scale;
      const ny = sign * 2 + radius * v;
      const opacity = intensity * (1 - v * .56);
      p.line(x - 2, y, nx - 2, ny, edge, opacity);
      p.line(x, y, nx, ny, i < 4 ? white : light, opacity);
      if (i <= 4) p.glowLine(x, y, nx, ny, 4, flame, opacity * .48);
      x = nx; y = ny;
    }
    for (let i = 2; i < 9; i++) {
      const [a, b] = pts[i], [c, d] = pts[i + 1];
      const feather = j => radius * (.33 + .08 * j);
      const power = intensity * (1 - (i - 2) / 7);
      p.line(a, b + feather(i), c, d + feather(i + 1), i < 4 ? light : flame, power);
      if (strong) p.line(a, b + feather(i) * .7, c, d + feather(i + 1) * .7, edge, power);
    }
  }
}

export function paintFlight(p, o) {
  const [ink, edge, flame, light, white] = heat(o);
  const strong = o.red && !o.back;
  const pts = o.wake;
  const width = o.tight ? 1.8 : strong ? 5.8 : o.back ? 2.6 : 3.6;
  const length = Math.hypot(...pts.at(-1));
  const power = Math.min(1, length / 32);
  if (!o.tight && !o.back && length > 32) {
    pressure(p, pts, o.progress, strong, edge, flame, light, white);
  }
  // Reserve the leading segment for the solid bevel. The coloured
  // sidelines should never make a second point ahead of the arrow.
  for (let i = 10; i > 1; i--) {
    const [x, y] = pts[i], [nx, ny] = pts[i - 1];
    const f = 1 - i / 11;
    const h = width * f * power;
    p.glowLine(x, y, nx, ny, 2 + h * 2.7, edge, (.08 + .39 * f) * power * Math.min(1, i / 3));
    p.line(x, y + h, nx, ny + h, edge, .8);
    p.line(x, y - h, nx, ny - h, flame, .82);
    p.line(x, y, nx, ny, f < .32 ? flame : light, .5 + .55 * f);
    if (!o.tight && i < 7) {
      p.line(x, y - h * .46, nx, ny - h * .46, white, f);
      p.line(x, y + h * .46, nx, ny + h * .46, flame, f);
    }
    if (h > 1.3) {
      p.line(x, y + 1, nx, ny + 1, flame);
      p.line(x, y - 1, nx, ny - 1, white, .8);
    }
  }
  // Split off sparks at the old locations rather than duplicating heads.
  if (length > 23 && !o.tight) {
    const phase = Math.floor(o.progress * 24);
    for (const side of [-1, 1]) {
      for (let i = 1; i < (strong ? 5 : 4); i++) {
        const index = 1 + (i * 3 + phase + side + 1) % 9;
        const [x, y] = pts[index], [nx, ny] = pts[index + 1];
        const spread = side * (width + (index + i * 5) % 8);
        p.line(x, y + spread, nx, ny + spread + side, i === 2 ? edge : flame, .75);
        if (i !== 2) p.dot(x, y + spread, white);
      }
      const [a, b] = pts[2], [x, y] = pts[5], [m, n] = pts[8];
      p.line(a, b + side * 4, x, y + side * (width + 2), strong ? light : flame, .88);
      p.line(x, y + side * (width + 2), m, n + side * (width + 4), edge, .52);
    }
  }
  // A dark outer bevel remains readable against torches and pale hair.
  const w = o.tight ? 3 : strong ? 6 : 4;
  p.glow(-9, 0, w * 3, flame, .43);
  for (const side of [-1, 1]) {
    p.line(0, 0, -10, side * (w + 1), ink);
    p.line(-1, 0, -10, side * w, white);
    p.line(-5, side, -12, side * w, flame);
    if (strong && !o.tight) {
      p.line(-6, side * 2, -21, side * 9, edge);
      p.line(-6, side * 2, -19, side * 7, light);
    }
  }
}

export function paintPoint(p, o) {
  const [ink, , flame, light, white] = heat(o);
  const w = o.tight ? 3 : o.red && !o.back ? 6 : 4;
  p.tri(0, 0, -10, -w, -10, w, ink);
  for (const sign of [-1, 1]) {
    p.line(-1, 0, -11, sign * (w + 1), ink);
    p.line(-1, 0, -10, sign * w, sign === 1 ? white : light);
    p.line(-9, sign * (w - 1), -6, 0, flame);
  }
  p.line(0, 0, -8, 0, white);
}
