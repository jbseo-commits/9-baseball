// Tap-to-place suggestion for the planning UI: where one more cover card helps most this turn. Public
// information only (the intent's weights and the red target, never the hidden draw), scored like the bots.
// It only proposes a zone; the player can move the card anywhere before committing.

import { analysePlan, cardDefOf } from './plan.js';
import { scorePlan } from './bots.js';
import { ZONE_IDS } from './zones.js';

/** Combined public threat per zone a card can answer (a red shot counts fully on its target; ground attacks, which
 * only the expedition's evade answers, count nowhere). */
export function zoneThreat(state) {
  const threat = new Array(9).fill(0);
  for (const s of state.intent?.shots ?? []) {
    if (s.ground) continue;
    if (s.red != null) threat[s.red] += 1;
    else for (const [z, w] of Object.entries(s.weights)) threat[z] += w;
  }
  return threat;
}

/**
 * The zone for `source` (moved there if already placed) whose plan scores best; ties go to the more threatened
 * zone. With a finisher, an earlier parry can cancel a later piercing attack. Null when the card helps nowhere this turn
 * (a guard against only ground attacks): the UI then holds it for the player to place. With no legal
 * placement (not enough energy, too many cards) it returns the most threatened zone, so the plan's own error explains
 * why it cannot be committed.
 */
export function recommendZone(state, plan, source) {
  const threat = zoneThreat(state);
  const others = plan.covers.filter((c) => c.source !== source);
  // A precise catch fully stops a red shot on its target. A placed ordinary cover can still reduce the damage.
  const red = state.intent?.shots.find((x) => x.red != null)?.red;
  if (!plan.finisher && cardDefOf(state, source)?.precise && red != null && analysePlan(state, { ...plan, covers: [...others, { source, zone: red }] }).valid) return red;
  const without = analysePlan(state, { ...plan, covers: others });
  const base = without.valid ? scorePlan(state, without) : -Infinity;
  let best = null;
  let bestScore = -Infinity;
  let legal = false;
  for (const z of ZONE_IDS) {
    const a = analysePlan(state, { ...plan, covers: [...others, { source, zone: z }] });
    if (!a.valid) continue;
    legal = true;
    const score = scorePlan(state, a);
    if (score <= base + 1e-9) continue;
    const ranked = score + threat[z] * 1e-6;
    if (ranked > bestScore) { bestScore = ranked; best = z; }
  }
  if (best != null) return best;
  return legal ? null : threat.indexOf(Math.max(...threat));
}

/** The one zone a shot is drawn at for the shot numbers: a ground attack's centre, a red shot's target, else its
 * likeliest zone (the first of equal weights). */
export function shotZone(shot) {
  if (shot.ground) return shot.zone;
  if (shot.red != null) return shot.red;
  let top = -1;
  let at = null;
  for (const [k, w] of Object.entries(shot.weights)) if (w > top) { top = w; at = Number(k); }
  return at;
}

/** Each shot's most likely zone (its red target if red), as 0-based shot indices per zone, for the body tags.
 * Ground attacks are left out: no card on the body answers them. */
export function shotTags(state) {
  const tags = new Map();
  (state.intent?.shots ?? []).forEach((s, i) => {
    if (s.ground) return;
    const z = shotZone(s);
    const t = tags.get(z) ?? { zone: z, shots: [], red: false };
    t.shots.push(i);
    if (s.red != null) t.red = true;
    tags.set(z, t);
  });
  return [...tags.values()];
}
