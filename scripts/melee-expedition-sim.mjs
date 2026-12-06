import { readFile } from 'node:fs/promises';
import { createBattle, commitTurn } from '../src/melee/engine/index.js';
import { STRATEGIES } from '../src/melee/engine/bots.js';
import { createEncounter } from '../src/melee/engine/encounter.js';

const seeds = Number(process.argv[2] ?? 20);
const root = new URL('../docs/melee/enemy-roster/', import.meta.url);
const json = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const [roster, shots] = await Promise.all([json('roster.json'), json('production/projectiles.json')]);
const tiers = {};
const failures = [];
let totalWins = 0;
for (const enemy of roster.enemies) {
  const manifest = await json(`production/${enemy.id}/manifest.json`);
  const encounter = createEncounter(enemy, manifest, shots[enemy.id]);
  const report = tiers[enemy.tier] ??= { wins: 0, fights: 0, turns: 0, hp: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    let state = createBattle(seed, { encounter });
    while (state.phase === 'plan' && state.turn <= 40) state = commitTurn(state, STRATEGIES.greedy(state)).state;
    report.fights++;
    report.turns += state.stats.turns;
    report.hp += state.player.hp;
    if (state.phase === 'won') { report.wins++; totalWins++; }
    else failures.push({ enemy: enemy.id, seed, result: state.phase });
  }
}
console.table(Object.fromEntries(Object.entries(tiers).map(([tier, row]) => [tier, {
  wins: row.wins, fights: row.fights, meanTurns: (row.turns / row.fights).toFixed(1), meanHp: (row.hp / row.fights).toFixed(1),
}])));
console.log(`greedy ${totalWins}/${roster.enemies.length * seeds}`);
if (failures.length) {
  console.log(failures.slice(0, 20));
  process.exitCode = 1;
}
