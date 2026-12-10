import { ZONE_IDS } from '../engine/zones.js';
import { forecastVolleyDamage } from '../engine/content.js';

export const SPECIAL_RESPONSE = {
  precise: '첫 발을 정밀 패링해 연계 차단',
  evade: '첫 장판을 회피해 연계 차단',
  connect: 'CONNECT에 연결된 카드로 첫 발을 막아 연계 차단',
};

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
  return cells.map((cell, zone) => ({
    ...cell,
    threatened: cell.normal || cell.ground || cell.piercing,
    evaded: cell.ground && !!analysis.evade,
    mitigated: cell.piercing && analysis.preciseZone !== zone && covered.has(zone),
  }));
}

/**
 * The plan's verdict, as the line under the overhead 3x3 says it (and the card being dragged on the body): shots no
 * card touches at all ("bare"), the damage still expected, or the word for every shot answered.
 */
export function planVerdict(battle, analysis, cells = zoneForecast(battle.intent, analysis)) {
  const live = analysis.interrupt ? 1 : analysis.shots.length; // a met special condition cancels the follow-ups
  let bare = 0;
  let mitigated = 0;
  const shots = analysis.shots.slice(0, live);
  shots.forEach((o) => {
    const miss = o.ground ? 1 - o.evade : 1 - o.guard;
    if (o.mitigated) mitigated++;
    else if (miss >= 0.999) bare++;
  });
  const hurt = Math.round(forecastVolleyDamage(battle, shots));
  const safe = cells.some((c) => c.evaded) ? '모두 대응' : '모두 막음';
  const prefix = `${bare ? `무방비 ${bare}발 · ` : ''}${mitigated ? `관통 완화 ${mitigated}발 · ` : ''}`;
  return { hurt, safe, prefix, text: hurt ? `${prefix}예상 −${hurt}` : safe };
}
