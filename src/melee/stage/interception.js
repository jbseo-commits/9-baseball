import { PIVOT } from '../art/assets.js';

// The path is fixed by the body at release. Steel can shorten its
// travel, never pull it upwards or sideways. Work in world pixels.
export function interceptPath(from, aim, a, b, curve) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = dx * dx + dy * dy || 1;
  const width = Math.abs(from.x - aim.x);
  const near = Math.max(.32, 1 - 44 / Math.max(1, width));
  const far = Math.max(near, 1 - Math.min(.21, 9 / Math.max(1, width)));
  let best, score = Infinity;
  // Sampling the last few pixels also handles lobbed and skipping shots.
  // A flat catch can overlap the ray: favour the part nearest the body.
  for (let i = 0; i <= 40; i++) {
    const stop = far - (far - near) * i / 40;
    const point = curve(from, aim, stop);
    const v = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / len));
    const x = a.x + v * dx, y = a.y + v * dy;
    const distance = (x - point.x) ** 2 + (y - point.y) ** 2;
    const cost = distance + .012 * (width * (1 - stop) - 19) ** 2;
    if (cost < score) {
      score = cost;
      best = { from, aim, stop, point };
    }
  }
  return best;
}

export function aimAtBody(stage, zone, t) {
  const body = stage.hero;
  const socket = stage.heroSockets?.()?.[zone] ?? body?.art?.socketsStart?.('hero-ready')?.[zone];
  return socket && body.world(socket.x, socket.y, t);
}

export function interceptShot(stage, cue, from, t, curve) {
  if (cue.back || cue.ground || !cue.contactPose || !['guard', 'parry'].includes(cue.kind)) return;
  const move = stage.heroArt?.liveDefense?.[cue.zone];
  if (!move?.guard || move.contact !== cue.contactPose) return;
  const aim = aimAtBody(stage, cue.zone, t);
  const { a, b } = move.guard;
  // Project the receiving cel at rest. A stepping foot or winding wrist
  // on the launch frame is not the position of the later block.
  const edge = ([x, y]) => ({
    x: stage.hero.x + (x - PIVOT[0]) * stage.hero.k,
    y: stage.hero.y + (y - PIVOT[1]) * stage.hero.k,
  });
  const shot = interceptPath(from, aim, edge(a), edge(b), curve);
  stage.intercepts.set(cue.shot, shot);
  return shot;
}
