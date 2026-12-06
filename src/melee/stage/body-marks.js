import { shotTags } from '../engine/suggest.js';

/**
 * What the hero's body shows for each of the 9 zones while planning (the stage draws it in world pixels):
 *   shots    1-based shot numbers aimed here (each shot's most likely zone, its red target if red; ground attacks
 *            are left out), only the first once a special's condition is met, the same numbers as over the enemy's head
 *   red      one of them pierces a guard (only the precise catch answers it)
 *   card     a card covers the zone;  precise: it is the precise catch
 *   answered every shot here is answered (or, with no shot, a card is here): brackets close into a frame
 *   maybe    summed weight of normal shots that could also land here (a faint dot where no shot is tagged)
 */
export function bodyMarks(state, plan) {
  const covered = new Set(plan?.covered ?? []);
  const precise = plan?.preciseZone ?? null;
  const live = (i) => !plan?.interrupt || i === 0;
  const marks = Array.from({ length: 9 }, (_, zone) => ({ zone, shots: [], red: false, card: covered.has(zone), precise: precise === zone, maybe: 0 }));
  for (const shot of state.intent?.shots ?? []) {
    if (shot.ground || shot.red != null) continue;
    for (const [zone, w] of Object.entries(shot.weights)) marks[zone].maybe = Math.min(1, marks[zone].maybe + w);
  }
  for (const tag of shotTags(state)) {
    const shots = tag.shots.filter(live);
    if (!shots.length) continue;
    marks[tag.zone].shots = shots.map((i) => i + 1);
    marks[tag.zone].red = shots.some((i) => state.intent.shots[i].red != null);
  }
  for (const m of marks) {
    m.answered = m.shots.length
      ? m.shots.every((n) => (state.intent.shots[n - 1].red != null ? m.precise : m.card))
      : m.card;
  }
  return marks;
}
