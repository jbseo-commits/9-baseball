import { shotTags, shotZone } from '../engine/suggest.js';
import { liveShots, zoneForecast } from '../ui/zone-forecast.js';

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

/** Show at most three paths. All shots still have their order marked on the body. */
export function previewFlights(intent, plan) {
  const shots = intent?.shots ?? [];
  const paths = liveShots(intent, plan).flatMap((shot, index) => {
    if (shot.ground) return [];
    const zone = shotZone(shot);
    if (zone == null) return [];
    const previous = shot.visual?.returning ? shots[index - 1] : null;
    return [{
      zone, fromZone: previous && !previous.ground ? shotZone(previous) : null,
      socket: shot.visual?.socket?.point, travel: shot.visual?.pattern.travel,
      profile: shot.profile, red: shot.red != null,
      answered: shot.red != null ? plan?.preciseZone === zone : !!plan?.covered.includes(zone),
    }];
  });
  // Show the next three threats as coverage is placed. Keep the first three as
  // confirmation when every shot is covered. Tags on the actor retain absolute order.
  const open = paths.filter(path => !path.answered);
  return (paths.length > 3 && open.length ? open : paths).slice(0, 3);
}
