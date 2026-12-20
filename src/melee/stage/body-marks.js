import { shotTags, shotZone } from '../engine/suggest.js';
import { liveShots, zoneForecast } from '../ui/zone-forecast.js';

// The first gate exercise teaches possibilities. The three orange
// brackets show a single uncertain shot. A numbered flight to the head
// would falsely tell the player the archer has committed.
const gateSweep = intent => intent?.patternId === 'gate-guard';

/**
 * What the hero's body shows for each of the 9 zones while planning (the stage draws it in world pixels):
 *   shots    1-based shot numbers aimed here (each shot's most likely zone, its red target if red; ground attacks
 *            are left out), only the first once a special's condition is met
 *   red      one of them pierces a guard; mitigated: a normal cover reduces the damage
 *   card     a card covers the zone;  precise: it is the precise catch
 *   answered the planner's verdict for the zone (every normal, piercing and ground threat there answered),
 *            or, where nothing threatens, that a card is there: the brackets close into a frame
 *   maybe    summed weight of the live normal shots that could land here
 */
export function bodyMarks(state, plan) {
  const covered = new Set(plan?.covered ?? []);
  const precise = plan?.preciseZone ?? null;
  const count = liveShots(state.intent, plan).length;
  const forecast = zoneForecast(state.intent ?? { shots: [] }, plan ?? { covered: [] });
  const marks = forecast.map((cell, zone) => ({
    zone,
    shots: [],
    red: false,
    card: covered.has(zone),
    precise: precise === zone,
    maybe: cell.weight,
    mitigated: cell.mitigated,
    answered: cell.threatened ? cell.answered : covered.has(zone),
  }));
  if (gateSweep(state.intent)) {
    for (const mark of marks) if (mark.maybe > 0) mark.candidate = true;
    return marks;
  }
  for (const tag of shotTags(state)) {
    const shots = tag.shots.filter(i => i < count);
    if (!shots.length) continue;
    marks[tag.zone].shots = shots.map((i) => i + 1);
    marks[tag.zone].red = shots.some((i) => state.intent.shots[i].red != null);
  }
  return marks;
}

// The playback cursor already accounts for pauses, speed and simultaneous
// impacts. Only display intent, never the resolved card outcome.
export function incomingTargets(cues = [], cursor = 0) {
  const result = [];
  for (let i = cursor; i < cues.length && result.length < 2; i++) {
    const c = cues[i];
    if (c.type !== 'contact') continue;
    if (c.ground || !Number.isInteger(c.zone) || !Number.isInteger(c.shot)) break;
    result.push({ zone: c.zone, order: c.shot + 1, red: c.red });
  }
  return result;
}

// Include the ink rim and all digits, including several shots at one socket.
// Work in the actor's world coordinates so camera scale and hit tests agree.
export function placeOrder(zones, plates, i, hw, hh, shots, size, color) {
  const { x, y } = zones[i];
  const dir = i % 3 === 0 || i === 1 ? -1 : 1;
  const w = (6 * shots.length + 1) * size / 2;
  const h = 4.5 * size;
  const dx = (hw + w + 1) * dir;
  const dy = hh + h + 1;
  const positions = [[dx, 0], [dx, -dy], [dx, dy], [0, dy], [0, -dy],
    [-dx, 0], [-dx, -dy], [-dx, dy], [dx + dir * 11, 0], [dx + dir * 11, dy], [dx + dir * 11, -dy]];
  let best, cost = Infinity;
  for (const [ox, oy] of positions) {
    const cx = x + ox, cy = y + oy;
    let penalty = 0;
    for (const [a, b, digits, px] of plates) {
      const pw = (6 * digits.length + 1) * px / 2;
      if (Math.abs(cx - (a - 2 * px + pw)) < w + pw + 1 &&
          Math.abs(cy - (b - 2.5 * px)) < h + 4.5 * px + 1) penalty += 20;
    }
    for (const point of zones) {
      if (Math.abs(cx - point.x) < w + 5 && Math.abs(cy - point.y) < h + 5) penalty++;
    }
    if (penalty < cost) {
      best = [cx - w + 2 * size, cy + 2.5 * size, shots, size, color];
      cost = penalty;
      if (!cost) break;
    }
  }
  return best;
}

/** Show at most three paths. All shots still have their order marked on the body. */
export function previewFlights(intent, plan) {
  if (gateSweep(intent)) return [];
  const shots = intent?.shots ?? [];
  const paths = liveShots(intent, plan).flatMap((shot, index) => {
    if (shot.ground) return [];
    const zone = shotZone(shot);
    if (zone == null) return [];
    const previous = shot.visual?.returning ? shots[index - 1] : null;
    return [{
      zone, shotIndex: index, fromZone: previous && !previous.ground ? shotZone(previous) : null,
      socket: shot.visual?.socket?.point, travel: shot.visual?.pattern.travel,
      profile: shot.profile, red: shot.red != null,
      answered: shot.red != null ? plan?.preciseZone === zone : !!plan?.covered.includes(zone),
    }];
  });
  // Show the next three threats as coverage is placed. Keep the first three as
  // confirmation when every shot is covered. Tags on the actor retain absolute order.
  const open = paths.filter(path => !path.answered);
  const visible = paths.length > 3 && open.length ? open : paths;
  const focus = paths.find(p => p.shotIndex === plan?.aimOrder && p.zone === plan?.changedZone)
    ?? paths.find(p => p.zone === plan?.changedZone);
  return (focus ? [focus, ...visible.filter(p => p !== focus)] : visible).slice(0, 3);
}
