/* Melee rebirth preview: run the five bot strategies over many seeds and print win rate, turns and HP.
   Strategy numbers are tuning evidence for provisional values, not proof of fun.
     node scripts/melee-sim.mjs [seeds=200] */
import { createBattle, commitTurn } from '../src/melee/engine/index.js';
import { STRATEGIES } from '../src/melee/engine/bots.js';

const seeds = Number(process.argv[2] ?? 200);
const MAX_TURNS = 40;
const rows = [];
for (const [name, pick] of Object.entries(STRATEGIES)) {
  let wins = 0, turns = 0, hpLeft = 0, finishers = 0, stuck = 0, reachedClose = 0;
  const t0 = Date.now();
  for (let seed = 1; seed <= seeds; seed++) {
    let s = createBattle(seed);
    let close = false;
    while (s.phase === 'plan' && s.turn <= MAX_TURNS) {
      s = commitTurn(s, pick(s)).state;
      if (s.distance === 'close') close = true;
    }
    if (s.phase === 'plan') stuck++;
    if (s.phase === 'won') { wins++; hpLeft += s.player.hp; }
    turns += s.stats.turns;
    finishers += s.stats.finishers;
    if (close) reachedClose++;
  }
  rows.push({
    strategy: name,
    win: `${((wins / seeds) * 100).toFixed(1)}%`,
    turns: (turns / seeds).toFixed(1),
    hpOnWin: wins ? (hpLeft / wins).toFixed(1) : '-',
    finishers: (finishers / seeds).toFixed(2),
    reachedClose: `${((reachedClose / seeds) * 100).toFixed(0)}%`,
    stuck,
    ms: Date.now() - t0,
  });
}
console.table(rows);
