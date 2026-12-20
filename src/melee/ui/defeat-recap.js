import { analysePlan, cardDefOf, emptyPlan, ZONES } from '../engine/index.js';

// Keep only the worst resolved contact. The battle passed here is the immutable, pre-commit hand.
export function worstContact(previous, battle, outcome) {
  let worst = previous;
  let hp = battle.player.hp;
  for (const shot of outcome.events) {
    // A technique can pay HP before the volley. Count only damage that
    // actually landed, capped at the HP remaining before this contact.
    const before = hp;
    hp = shot.playerHp ?? hp;
    if (shot.type !== 'shot') continue;
    const lost = Math.min(before - hp, shot.playerDamage);
    if (lost <= 0 || lost <= (worst?.lost ?? 0)) continue;
    worst = { battle, analysis: outcome.analysis, shot, lost };
  }
  return worst;
}

export function describeDefeat(worst) {
  if (!worst) return null;
  const { battle, analysis, shot, lost } = worst;
  const ground = battle.intent.shots[shot.index].ground;
  const zone = ZONES[shot.zone].name;
  const placed = analysis.covers.map(({ def, zone: center }) => `${def.name}(${ZONES[center].name})`);
  if (analysis.evade) placed.push('장판 회피');
  const label = ground ? '바닥 공격' : shot.red ? '관통탄' : '일반탄';
  const defence = placed.length ? placed.join(' · ') : '방어를 놓지 않음';
  let alternative;
  if (ground) {
    const dodge = analysePlan(battle, { ...emptyPlan(), evade: true });
    if (dodge.valid && dodge.evade) alternative = `장판 회피 · 기력 ${dodge.cost}. 이 바닥 공격을 피할 수 있었다.`;
  } else {
    const covers = battle.hand.filter((uid) => cardDefOf(battle, uid)?.role === 'cover');
    // A precise catch fully answers a piercing shot. Ordinary cover still reduces an unguarded pierce.
    if (shot.red) covers.sort((a, b) => Number(!!cardDefOf(battle, b).precise) - Number(!!cardDefOf(battle, a).precise));
    for (const source of covers) {
      const option = analysePlan(battle, { ...emptyPlan(), covers: [{ source, zone: shot.zone }] });
      if (!option.valid || !option.covered.includes(shot.zone)) continue;
      const partial = shot.red && option.preciseZone !== shot.zone;
      if (partial && shot.pierceGuard) continue;
      const name = cardDefOf(battle, source).name;
      alternative = `${name} → ${zone} · 기력 ${option.cost}. 이 한 발의 피해를 ${partial ? '줄일' : '막을'} 수 있었다.`;
      break;
    }
  }
  const needed = ground ? '장판 회피' : shot.red ? `${zone} 정밀 패링` : `${zone} 방어`;
  return { turn: battle.turn, number: shot.index + 1, zone, label, lost, defence, alternative, needed };
}
