// Tap-to-place suggestion for the planning UI: where one more cover card helps most this turn. Public
// information only (the intent's weights and the red target, never the hidden draw), scored like the bots.
// It only proposes a zone; the player can move the card anywhere before committing.

import { PRECISE_SOURCE, analysePlan } from './plan.js';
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
 * zone. The precise catch goes to a red shot's target when there is one. With no legal placement (not enough energy, too many cards) it returns the most threatened zone, so the
 * plan's own error explains why it cannot be committed.
 */
export function recommendZone(state, plan, source) {
  const threat = zoneThreat(state);
  const others = plan.covers.filter((c) => c.source !== source);
  // a red strong attack is answered only by the precise catch on its target: suggest exactly that, as the UI teaches
  const red = state.intent?.shots.find((x) => x.red != null)?.red;
  if (source === PRECISE_SOURCE && red != null && analysePlan(state, { ...plan, covers: [...others, { source, zone: red }] }).valid) return red;
  let best = null;
  let bestScore = -Infinity;
  for (const z of ZONE_IDS) {
    const a = analysePlan(state, { ...plan, covers: [...others, { source, zone: z }] });
    if (!a.valid) continue;
    const score = scorePlan(state, a) + threat[z] * 1e-6;
    if (score > bestScore) { bestScore = score; best = z; }
  }
  return best ?? threat.indexOf(Math.max(...threat));
}

/** Each shot's most likely zone (its red target if red), as 0-based shot indices per zone, for the body tags.
 * Ground attacks are left out: no card on the body answers them. */
export function shotTags(state) {
  const tags = new Map();
  (state.intent?.shots ?? []).forEach((s, i) => {
    if (s.ground) return;
    let z = s.red;
    if (z == null) {
      let top = -1;
      for (const [k, w] of Object.entries(s.weights)) if (w > top) { top = w; z = Number(k); }
    }
    const t = tags.get(z) ?? { zone: z, shots: [], red: false };
    t.shots.push(i);
    if (s.red != null) t.red = true;
    tags.set(z, t);
  });
  return [...tags.values()];
}
