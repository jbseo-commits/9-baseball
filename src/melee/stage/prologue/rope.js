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

export function drawRig(back, state) {
  back.clear();
  for (const path of gateRig(state)) drawCord(back, path, state.flags.ropeRevealed ? .95 : .62);
}
