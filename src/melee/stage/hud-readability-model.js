// Pure readability & occlusion-avoidance model for warning trajectories and HUD separation.
// Keeps warning dashes clear of the hero's head/face silhouette and maintains crisp
// contrast hierarchy between the primary threat and secondary/answered trajectories.

export const HEAD_ZONE_INDEX = 1;

/**
 * Returns true if a trajectory dash point sits clear of all body sockets,
 * with a wider protective halo around the head/face zone so warning marks
 * never cross through the character's eyes or crown.
 */
export function aimDashClear(point, zones, px = 1, headZone = HEAD_ZONE_INDEX) {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (!z) continue;
    const padX = (i === headZone ? 12 : 8) * px;
    const padY = (i === headZone ? 11 : 6) * px;
    if (Math.abs(z.x - point.x) < padX && Math.abs(z.y - point.y) < padY) return false;
  }
  return true;
}

/**
 * Contrast hierarchy for planning trajectory dashes:
 * primary unanswered threats stay high-contrast; secondary and already-answered
 * paths recede cleanly so the fighter's silhouette remains dominant.
 */
export function aimPathVisual({ active = false, answered = false, red = false } = {}) {
  if (active) {
    return {
      strength: 1,
      inkAlpha: 1,
      glowAlpha: red ? 0.18 : 0.14,
    };
  }
  return {
    strength: answered ? 0.26 : 0.42,
    inkAlpha: answered ? 0.34 : 0.56,
    glowAlpha: 0,
  };
}
