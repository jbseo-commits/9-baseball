import React from 'react';
import './winning-exchange.css';

// Read the resolved exchange, never the reservation or nominal overkill.
// Retain the final contact even when earlier counters have to be grouped.
export function winningStrikes(events = []) {
  const strikes = [];
  for (const e of events) {
    if (e.type === 'shot' && (e.kind === 'parry' || e.kind === 'evade')) {
      const damage = e.enemyHpBefore - e.enemyHp;
      const name = e.kind === 'evade' ? '회피 반격' : e.finisher ? '일섬' : e.heavy ? '강반격' : e.precise ? '정밀 반격' : '반격';
      if (damage > 0) strikes.push({ name, damage });
    } else if (e.type === 'strike' && e.enemyDamage > 0) {
      strikes.push({ name: e.name, damage: e.enemyDamage });
    } else if (e.type === 'shade') {
      strikes.push({ name: '붉은 그림자', damage: e.enemyDamage });
    } else if (e.type === 'followup' && e.enemyDamage > 0) {
      strikes.push({ name: e.mastery?.name ?? e.name, damage: e.enemyDamage });
    }
  }
  if (strikes.length <= 3) return strikes;
  const lead = strikes.slice(0, -1);
  return [{ name: '연속 반격 ×' + lead.length, damage: lead.reduce((n, s) => n + s.damage, 0) }, strikes.at(-1)];
}

export function WinningExchange({ events }) {
  const strikes = winningStrikes(events);
  if (!strikes.length) return null;
  return <ol className="melee-winning-strikes" aria-label="마지막 턴에 준 피해">
    {strikes.map(({ name, damage }, i) => <li key={i}>
      <strong>{name}</strong> <b>−{damage}</b>
    </li>)}
  </ol>;
}
