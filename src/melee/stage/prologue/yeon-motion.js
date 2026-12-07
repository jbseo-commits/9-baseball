const clamp = (u) => Math.max(0, Math.min(1, u));
const mix = (a, b, u) => a + (b - a) * u;
export const YEON_INSIDE = { x: 78, y: 212, scale: .78 };
export const YEON_OUTSIDE = { x: 121, y: 236, scale: 1.04 };
export const YEON_EXIT_DURATION = 2;
export const WALK_FRAMES = ['walk-a', 'walk-b', 'walk-c', 'walk-d'];

export function exitFrame(t) {
  t = Math.max(0, t);
  const u = clamp(t / 1.8);
  const progress = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
  return {
    x: mix(YEON_INSIDE.x, YEON_OUTSIDE.x, progress),
    y: mix(YEON_INSIDE.y, YEON_OUTSIDE.y, progress),
    scale: mix(YEON_INSIDE.scale, YEON_OUTSIDE.scale, progress),
    frame: t >= 2 ? 'rest' : t >= 1.8 ? 'stop' : WALK_FRAMES[Math.floor(t / .225) % 4],
    outside: t >= YEON_EXIT_DURATION,
  };
}

export function yeonPose(pose, time) {
  if (pose === 'release') return time < .24 ? 'release' : time < .49 ? 'rise' : 'upright';
  if (pose === 'handoff') return time < .65 ? 'unfold' : 'map';
  if (pose === 'return') return time < .75 ? 'bottle' : time < 1.1 ? 'empty-hand' : 'rest';
  return pose;
}
