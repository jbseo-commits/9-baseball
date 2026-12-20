// 에고 모드 가안 검증: 지시가 진짜 선택인지(적마다 최선 지시가 다른지), 성향만으로는 지는지, 거부 빈도.
// node scripts/melee-ego-sim.mjs [seeds=8] [trust=sync|0..1]
import { readFile } from 'node:fs/promises';
import { createBattle, commitTurn } from '../src/melee/engine/index.js';
import { createEncounter } from '../src/melee/engine/encounter.js';
import { egoOrdersFor } from '../src/melee/ui/ego-mode.js';
import { egoDecide, readerOrder, nextSync, syncDelta } from '../src/melee/engine/ego.js';

const seeds = Number(process.argv[2] ?? 8);
const trustArg = process.argv[3] ?? 'sync'; // 숫자 = 고정 신뢰, sync = 그 전투의 일치율을 신뢰로 씀
const root = new URL('../docs/melee/enemy-roster/', import.meta.url);
const json = async (p) => JSON.parse(await readFile(new URL(p, root), 'utf8'));
const [roster, shots] = await Promise.all([json('roster.json'), json('production/projectiles.json')]);
const tierOf = Object.fromEntries(roster.enemies.map((e) => [e.id, e.tier]));

function fight(seed, encounter, fighter, order) {
  let st = createBattle(seed, { encounter, fighter });
  let sync = 0, refusals = 0, turns = 0, united = false, unitedAt = 0;
  const reasons = {};
  let lagged = 'free'; // 한 턴 늦게 읽는 사람: 직전 턴 상태를 보고 고른 지시가 이번 턴에 걸린다
  while (st.phase === 'plan' && st.turn <= 40) {
    const now = order === 'reader' ? readerOrder(st, fighter) : order === 'lagReader' ? lagged : order;
    if (order === 'lagReader') lagged = readerOrder(st, fighter);
    const d = egoDecide(st, { fighter, order: now, trust: trustArg === 'sync' ? sync : Number(trustArg), united });
    const next = commitTurn(st, d.plan).state;
    sync = nextSync(sync, syncDelta(st, next, d));
    if (!united && sync >= 1) { united = true; unitedAt = turns + 1; }
    if (d.refused) { refusals++; reasons[d.refused.reason] = (reasons[d.refused.reason] ?? 0) + 1; }
    turns++;
    st = next;
  }
  return { won: st.phase === 'won', hp: st.player.hp, turns, refusals, sync: united ? 1 : sync, united, reasons };
}

const byTier = {}; const perEnemy = {}; const reasonTotal = {};
for (const fighter of ['hero', 'liv']) for (const enemy of roster.enemies) {
  const manifest = await json(`production/${enemy.id}/manifest.json`);
  const encounter = createEncounter(enemy, manifest, shots[enemy.id]);
  for (const order of [...egoOrdersFor(fighter), 'reader', 'lagReader']) {
    const r = (byTier[`${fighter}/${enemy.tier}/${order}`] ??= { w: 0, n: 0, hp: 0, t: 0, ref: 0, sync: 0, uni: 0 });
    const e = ((perEnemy[`${fighter}/${enemy.id}`] ??= {})[order] ??= { w: 0, hp: 0 });
    for (let s = 1; s <= seeds; s++) {
      const f = fight(s, encounter, fighter, order);
      r.n++; r.t += f.turns; r.ref += f.refusals; r.sync += f.sync; r.hp += f.hp; r.uni += f.united;
      if (f.won) { r.w++; e.w++; }
      e.hp += f.hp;
      for (const [k, v] of Object.entries(f.reasons)) reasonTotal[`${fighter}/${k}`] = (reasonTotal[`${fighter}/${k}`] ?? 0) + v;
    }
  }
}
const rows = {};
for (const [k, r] of Object.entries(byTier)) rows[k] = { win: `${(r.w / r.n * 100).toFixed(0)}%`, hp: (r.hp / r.n).toFixed(0), turns: (r.t / r.n).toFixed(1), refusePerTurn: (r.ref / r.t).toFixed(2), sync: (r.sync / r.n).toFixed(2), united: `${(r.uni / r.n * 100).toFixed(0)}%` };
console.table(rows);
// 적마다 최선 지시(승수, 동률이면 남은 HP)
const bestCount = {}; let gap = 0, n = 0, free = 0;
for (const [k, v] of Object.entries(perEnemy)) {
  if (tierOf[k.split('/')[1]] === 'normal') continue;
  const ranked = Object.entries(v).filter(([o]) => !o.endsWith('eader')).sort(([, a], [, b]) => b.w - a.w || b.hp - a.hp);
  if (ranked[0][1].w === ranked[1][1].w && Math.abs(ranked[0][1].hp - ranked[1][1].hp) < seeds * 3) { bestCount[`${k.split('/')[0]}:tie`] = (bestCount[`${k.split('/')[0]}:tie`] ?? 0) + 1; continue; }
  const [bestName, b] = ranked[0]; const worst = ranked.at(-1)[1];
  const key = `${k.split('/')[0]}:${bestName}`; bestCount[key] = (bestCount[key] ?? 0) + 1;
  gap += (b.w - worst.w) / seeds; n++;
  if (bestName === 'free') free++;
}
console.log('best order per enemy:', bestCount);
console.log('elite/boss: mean best-worst win gap:', (gap / n * 100).toFixed(0) + '%', ' free best:', free, '/', n);
console.log('refusal reasons:', reasonTotal);
