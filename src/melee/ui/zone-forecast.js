import { ZONE_IDS } from '../engine/zones.js';

/** Mark each threat separately so a guard cannot hide a ground or piercing attack on the same zone. */
export function zoneForecast(intent, analysis) {
  const cells = ZONE_IDS.map(() => ({ weight: 0, normal: false, ground: false, piercing: false, answered: true }));
  const covered = new Set(analysis.covered);
  const shots = analysis.interrupt ? intent.shots.slice(0, 1) : intent.shots;
  for (const shot of shots) {
    if (shot.ground) {
      for (const zone of shot.visual?.pattern.zones ?? [shot.zone]) {
        cells[zone].ground = true;
        cells[zone].answered &&= !!analysis.evade;
      }
    } else if (shot.red != null) {
      const cell = cells[shot.red];
      cell.piercing = true;
      cell.answered &&= analysis.preciseZone === shot.red;
    } else {
      for (const [zone, weight] of Object.entries(shot.weights)) {
        if (weight <= 0) continue;
        const cell = cells[zone];
        cell.normal = true;
        cell.weight = Math.min(1, cell.weight + weight);
        cell.answered &&= covered.has(Number(zone));
      }
    }
  }
  return cells.map((cell) => ({
    ...cell,
    threatened: cell.normal || cell.ground || cell.piercing,
    evaded: cell.ground && !!analysis.evade,
  }));
}
