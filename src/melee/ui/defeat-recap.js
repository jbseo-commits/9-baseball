import { analysePlan, cardDefOf, emptyPlan, forecastDamage, ZONES } from '../engine/index.js';

// Keep only the worst resolved contact. The battle passed here is the immutable, pre-commit hand.
export function worstContact(previous, battle, outcome) {
  let worst = previous;
  let hp = battle.player.hp;
  const resolvedZones = [];
  for (const shot of outcome.events) {
    if (shot.type !== 'shot') continue;
    resolvedZones.push(shot.zone);
    const lost = hp - shot.playerHp;
    hp = shot.playerHp;
    if (lost <= 0 || lost <= (worst?.lost ?? 0)) continue;
    worst = { battle, analysis: outcome.analysis, shot, lost, resolvedZones: [...resolvedZones] };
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
    let best = null;
    for (const source of battle.hand) {
      const def = cardDefOf(battle, source);
      if (def?.role !== 'cover') continue;
      const option = analysePlan(battle, { ...emptyPlan(), covers: [{ source, zone: shot.zone }] });
      if (!option.valid || !option.covered.includes(shot.zone)) continue;
      let damage = 0;
      if (shot.red && option.preciseZone !== shot.zone) {
        // On this observed line a ward survives only if the replacement also stops each earlier hit.
        const wardIntact = worst.resolvedZones.slice(0, -1).every((z, index) => {
          const earlier = battle.intent.shots[index];
          if (earlier.ground) return false;
          return earlier.red != null ? option.preciseZone === z : option.covered.includes(z);
        });
        damage = forecastDamage(battle, option.shots[shot.index], wardIntact ? battle.pilot?.techWard : 0);
      }
      if (damage < lost && (!best || damage < best.damage || (damage === best.damage && option.cost < best.cost))) {
        best = { name: def.name, cost: option.cost, damage };
      }
    }
    if (best) alternative = `${best.name} → ${zone} · 기력 ${best.cost}. ` + (best.damage
      ? `이 한 발의 피해를 줄일 수 있었다 (${lost} → ${best.damage}).` : '이 한 발의 피해를 막을 수 있었다.');
  }
  const needed = ground ? '이 턴에는 장판 회피를 쓸 수 없었다.' : `${zone} ${label}의 피해를 더 줄일 단일 방어 카드가 없었다.`;
  return { turn: battle.turn, number: shot.index + 1, zone, label, lost, defence, alternative, needed };
}
