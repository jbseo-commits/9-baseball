import { shotTags } from '../engine/suggest.js';
import { zoneForecast } from '../ui/zone-forecast.js';

/**
 * What the hero's body shows for each of the 9 zones while planning (the stage draws it in world pixels):
 *   shots    1-based shot numbers aimed here (each shot's most likely zone, its red target if red; ground attacks
 *            are left out), only the first once a special's condition is met, the same numbers as over the enemy's head
 *   red      one of them pierces a guard; mitigated: a normal cover reduces the damage
 *   card     a card covers the zone;  precise: it is the precise catch
 *   answered the overhead 3x3's own verdict for the zone (every normal, piercing and ground threat there answered),
 *            or, where nothing threatens, that a card is there: the brackets close into a frame
 *   maybe    summed weight of the live normal shots that could land here (a faint dot where no shot is tagged)
 */
export function bodyMarks(state, plan) {
  const covered = new Set(plan?.covered ?? []);
  const precise = plan?.preciseZone ?? null;
  const live = (i) => !plan?.interrupt || i === 0;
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
    const shots = tag.shots.filter(live);
    if (!shots.length) continue;
    marks[tag.zone].shots = shots.map((i) => i + 1);
    marks[tag.zone].red = shots.some((i) => state.intent.shots[i].red != null);
  }
  return marks;
}
