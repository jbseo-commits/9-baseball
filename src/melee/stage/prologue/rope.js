// Scene geometry only. The engine decides when the cord is cut.
const clamp = (u) => Math.max(0, Math.min(1, u));
const mix = (a, b, u) => a + (b - a) * u;
export const CLEAT = [216, 211];

export function cordCurve(a, b, sag, time = 0, wind = 0) {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const points = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = [Math.round(mix(a[0], b[0], u)), Math.round(mix(a[1], b[1], u) + 4 * sag * u * (1 - u) + Math.sin(time * 1.6 + u * 5) * Math.sin(Math.PI * u) * wind)];
    if (!points.length || p[0] !== points.at(-1)[0] || p[1] !== points.at(-1)[1]) points.push(p);
  }
  return points;
}

export function gateRig({ flags, open = 0, cutTime = 0, time = 0, ankle = [392, 210] }) {
  const taut = flags.tension && !flags.secured;
  // The bell remains arrested at the cleat. Only the released door slack and cut end fall.
  const door = [mix(101, 67, open), mix(169, 219, open)];
  const paths = [
    { id: 'door', layer: 'back', points: cordCurve(door, CLEAT, mix(taut ? 1 : 7, 23, open), time, .35) },
    { id: 'bell', layer: 'back', points: cordCurve(CLEAT, [278, 63], 1.7, time, taut ? .1 : .35) },
  ];
  if (flags.cut) {
    const u = clamp(cutTime / .72), fall = 1 - (1 - u) ** 3;
    const end = [mix(ankle[0], 223, fall) + Math.sin(cutTime * 13) * 7 * Math.exp(-cutTime * 2.6), mix(ankle[1], 234, fall)];
    paths.push({ id: 'cut-end', layer: 'back', fray: true, points: cordCurve(CLEAT, end, 4, time, .4) });
    paths.push({ id: 'fallen-end', layer: 'back', fray: true, points: cordCurve([ankle[0] - 3, 238], [ankle[0] + 18, 240], 3) });
  } else paths.push({ id: 'ankle', layer: 'back', points: cordCurve(CLEAT, ankle, taut ? 1 : 5, time, .4) });
  return paths;
}

/** Whole world pixels: short woven highlights, one-pixel lower shadow, no vector outline. */
export function drawCord(g, path, alpha = .9) {
  const colors = [0x706653, 0x857760, 0x655d4f, 0x91806a, 0x736956, 0x5e584b];
  for (const [x, y] of path.points) g.rect(x, y + 1, 1, 1);
  g.fill({ color: 0x1b2527, alpha: alpha * .75 });
  for (let color = 0; color < colors.length; color++) {
    for (let i = color; i < path.points.length; i += colors.length) {
      const [x, y] = path.points[i]; g.rect(x, y, 1, 1);
    }
    g.fill({ color: colors[color], alpha });
  }
  if (path.fray) {
    const [x, y] = path.points.at(-1);
    for (const [dx, dy] of [[-1, 1], [0, 2], [1, 1], [1, 3]]) g.rect(x + dx, y + dy, 1, 1).fill({ color: 0x94836a, alpha: alpha * .8 });
  }
}

export function drawRig(back, front, state) {
  back.clear(); front.clear();
  const { flags, ankle, time } = state;
  // The safety ring is bolted to a weathered ground post, never suspended over a character's chest.
  back.ellipse(216, 241, 9, 2).fill({ color: 0x0d171a, alpha: .5 });
  back.poly([211, 205, 218, 204, 221, 207, 221, 238, 218, 241, 210, 239]).fill(0x17252b);
  back.rect(211, 207, 6, 31).fill(0x344348).rect(218, 207, 2, 31).fill(0x202e33);
  back.rect(212, 207, 1, 29).fill(0x5d6b67).rect(214, 206, 3, 1).fill(0x6e7567);
  for (const y of [207, 230]) back.rect(210, y, 11, 3).fill(0x263438).rect(211, y, 8, 1).fill(0x59635b);
  for (const [x, y] of [[216,216], [214,220], [218,225], [213,234]]) back.rect(x, y, 1, 2).fill(0x685c47);
  for (const path of gateRig(state)) drawCord(back, path, flags.ropeRevealed ? .9 : .62);
  // Small cast-bronze bell, recessed hook and binding. Only the archer's ankle contact is in front.
  back.rect(270, 37, 22, 2).fill(0x273331).rect(279, 39, 2, 8).fill(0x706451);
  back.poly([276, 48, 284, 48, 286, 53, 287, 59, 290, 62, 271, 62, 274, 58, 274, 53]).fill(0x3b3d32);
  back.poly([277, 49, 283, 49, 285, 58, 287, 60, 274, 60, 276, 56]).fill(0x76684a);
  back.rect(276, 51, 1, 6).fill(0xaaa07b).rect(283, 52, 1, 6).fill(0x4b594d);
  back.rect(271, 61, 19, 2).fill(0x998563).rect(273, 63, 15, 1).fill(0x34433b);
  back.rect(277, 58, 2, 8).fill(0x5c5847).rect(277, 65, 2, 1).fill(0x948268);
  const sway = flags.tension && !flags.secured ? Math.sin(time * 9) : 0;
  back.rect(277 + Math.round(sway), 64, 2, 2).fill(0x918163);
  back.ellipse(...CLEAT, 3, 4).stroke({ color: 0x17272c, width: 2 });
  back.ellipse(...CLEAT, 2, 3).stroke({ color: 0x768176, width: 1 });
  if (flags.secured) for (let i = 0; i < 3; i++) back.moveTo(CLEAT[0] - 3, CLEAT[1] - 2 + i * 2).lineTo(CLEAT[0] + 3, CLEAT[1] - 1 + i * 2).stroke({ color: i % 2 ? 0x5c5545 : 0x8f7d60, width: 1 });
  if (!flags.cut) {
    front.ellipse(ankle[0], ankle[1], 4, 2).stroke({ color: 0x655b4a, width: 1 });
    front.rect(ankle[0] - 1, ankle[1] - 2, 2, 2).fill(0x8d7c60);
  }
}
