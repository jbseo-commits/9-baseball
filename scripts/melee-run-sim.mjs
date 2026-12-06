/* Melee rebirth preview: bots play the whole 3-act run (가안) with no retries. Prints how many runs reach
   "3막 돌파", turns per battle, hit points entering each boss and where the bot falls. Tuning evidence for
   provisional values, not proof of fun.
     node scripts/melee-run-sim.mjs [runs=40] */
import { commitTurn, createBattle, createRun, currentBattle, recordBattle } from '../src/melee/engine/index.js';
import { STRATEGIES } from '../src/melee/engine/bots.js';

const N = Number(process.argv[2] ?? 40);
const avg = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '—');
for (const [name, bot] of Object.entries(STRATEGIES)) {
  let wins = 0;
  const deaths = {};
  const turns = [];
  const hpAtBoss = [];
  for (let i = 0; i < N; i++) {
    let run = createRun(1000 + i);
    while (run.phase === 'battle') {
      const cb = currentBattle(run);
      let s = createBattle(cb.seed, { enemy: cb.enemy, act: cb.act, playerHp: cb.playerHp });
      if (cb.boss) hpAtBoss.push(cb.playerHp);
      while (s.phase === 'plan' && s.turn < 60) s = commitTurn(s, bot(s)).state;
      turns.push(s.stats.turns);
      const result = s.phase === 'won' ? 'won' : 'lost';
      const where = `${cb.act + 1}-${cb.index + 1}:${cb.enemy}`;
      if (result === 'lost') deaths[where] = (deaths[where] ?? 0) + 1;
      run = recordBattle(run, result, s.player.hp).run;
    }
    if (run.phase === 'won') wins++;
  }
  const top = Object.entries(deaths).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k}×${v}`).join(' ');
  console.log(`${name.padEnd(7)} 3막 돌파 ${wins}/${N}  전투당 턴 ${avg(turns)}  보스 진입 체력 ${avg(hpAtBoss)}  패배 ${top}`);
}
