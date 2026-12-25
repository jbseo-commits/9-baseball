import { PIVOT } from '../art/assets.js';

// The body fixes the ray. Sample the approach once, then find the last
// stretch that a painted guard can actually reach, including on a lob.
function approach(from, aim, curve, reach = 44) {
  const width = Math.max(1, Math.abs(from.x - aim.x));
  const near = Math.max(.38, 1 - reach / width);
  const far = 1 - Math.min(.21, 9 / width);
  return Array.from({ length: 41 }, (_, i) => {
    const stop = far - (far - near) * i / 40;
    const point = curve(from, aim, stop);
    return { stop, point, bias: .012 * (width * (1 - stop) - 19) ** 2 };
  });
}

function meet(samples, a, b, shift) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = dx * dx + dy * dy || 1;
  let best, score = Infinity;
  for (const { stop, point, bias } of samples) {
    const vx = point.x - a.x - shift, vy = point.y - a.y;
    const v = Math.max(0, Math.min(1, (vx * dx + vy * dy) / len));
    const gap = (v * dx - vx) ** 2 + (v * dy - vy) ** 2;
    if (gap + bias < score) {
      score = gap + bias;
      best = { stop, point, gap, shift };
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
  if (!move?.guard || (!cue.film && move.contact !== cue.contactPose)) return;
  const aim = aimAtBody(stage, cue.zone, t);
  if (!aim) return;
  const samples = approach(from, aim, curve);
  const edge = ([x, y]) => ({
    x: stage.hero.x + (x - PIVOT[0]) * stage.hero.k,
    y: stage.hero.y + (y - PIVOT[1]) * stage.hero.k,
  });
  let pose = move;
  let best = meet(samples, edge(move.guard.a), edge(move.guard.b), 0);
  // Away from the bow there is room for the whole-body catch, met further out.
  // A path its blade cannot reach keeps the short one.
  const wide = stage.distance !== 'close' && !stage.reducedMotion && stage.heroArt.wideDefense?.[cue.zone];
  if (wide) {
    const a = edge(wide.guard.a), b = edge(wide.guard.b);
    const out = approach(from, aim, curve, 64);
    const caught = [0, -4, 4, -8, 8].map(step => meet(out, a, b, step)).find(({ gap }) => gap < 2.75 ** 2);
    if (caught) { best = caught; pose = wide; }
  }
  // A steep shot at close range can pass over the normal catch. Change
  // the receiving stance and step, never the path or the threatened zone.
  if (best.gap > 2.75 ** 2) {
    let cost = best.gap;
    for (const other of stage.heroArt.liveDefense) {
      if (!other?.guard) continue;
      const a = edge(other.guard.a), b = edge(other.guard.b);
      for (const step of stage.reducedMotion ? [0] : [0, -4, 4, -8, 8, -12, -16, -20]) {
        const candidate = meet(samples, a, b, step);
        const penalty = candidate.gap + .008 * step ** 2 + (other === move ? 0 : 1);
        if (penalty < cost) {
          best = candidate;
          cost = penalty;
          pose = other;
        }
      }
    }
  }
  // 받은 영상의 막기: 그 그림의 날이 길에 닿으면 거기서 만나고, 아니면 위에서 찾은 자리에서 튕긴다
  if (cue.film) {
    const a = edge(cue.film.guard.a), b = edge(cue.film.guard.b), out = approach(from, aim, curve, 74);
    const caught = [0, -4, 4, -8, 8].map(step => meet(out, a, b, step)).sort((p, q) => p.gap + p.shift ** 2 * .2 - q.gap - q.shift ** 2 * .2)[0];
    best = caught.gap < 8 ** 2 ? caught : { ...best, shift: 0 };
    pose = cue.film;
  }
  if (best.shift) {
    // Make room for the shaft before the last lift. Keep the peak on
    // contact and release the planted foot before the next shot.
    const retreat = stage.distance === 'close' && best.shift < 0;
    const lead = Math.min(retreat ? .156 : .035, cue.dur);
    const dur = lead + .125;
    stage.hero.tweens.push({ shape: 'lean', t0: t + cue.dur - lead, dur, peak: lead / dur, dx: best.shift });
  }
  const shot = { from, aim, ...best, pose };
  stage.intercepts.set(cue.shot, shot);
  return shot;
}
