import { storagePrefix } from '../storage-scope.js';
import { createCursor, seedFrom } from '../engine/rng.js';
import { TUNING } from '../engine/content.js';
import { REGIONS, ENEMIES } from './route.js';
import { chooseOpening } from './first-exchange.js';
import { finalDeckLoadout } from './final-decks.js';

// All five fighters face the same three enemies. The day is frozen when
// the route is opened so midnight never changes an attempt in progress.
export function trialDay(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10);
}

export function trialRoute(day) {
  const rng = createCursor(seedFrom('bell-trial:' + day));
  const pick = list => list[rng.int(list.length)];
  const first = pick(['SCRIPT-N01', 'TIDE-N03', 'NAIL-N03', 'NAIL-N04']);
  const regions = REGIONS.filter(r => r.id !== ENEMIES[first].family);
  const elite = pick(regions);
  const boss = pick(regions.filter(r => r !== elite));
  return [first, pick(elite.rows[2]), boss.rows[3][0]].map((id, i) => ({
    id, name: ENEMIES[id].name, region: ENEMIES[id].zone,
    backdrop: REGIONS.find(r => r.id === ENEMIES[id].family).backdrop,
    seed: seedFrom(day + ':' + id), tier: ['첫 종', '두 번째 종', '마지막 종'][i],
  }));
}

export const trialRewards = [['knot', 'whetstone'], ['ashplate', 'thorn-knot']];
export const startTrial = (day, fighter, choice) => ({
  day, fighter, choice, hp: TUNING.playerHp, relics: [], rounds: [], stage: 'battle',
});

export const opensOnFloor = tech => tech.signature === 'shadowStep';

export function trialBattle(run, assets) {
  const index = run.rounds.length;
  const stop = trialRoute(run.day)[index];
  if (run.stage !== 'battle' || stop?.id !== assets.encounter.id) throw new Error('Wrong trial encounter');
  const loadout = finalDeckLoadout(run.fighter, run.choice);
  // Each deck gets a playable signature window on turn one. Leave room
  // for two close counters before the follow-up. The next two fights are native.
  const opening = opensOnFloor(loadout.runMods.tech) ? { move: 0 } : { move: 1, pair: true, hp: 48 };
  const encounterAssets = index === 0 ? chooseOpening(assets, opening) : assets;
  return {
    ...loadout, seedInput: stop.seed, playerHp: run.hp, encounterAssets,
    runMods: { ...loadout.runMods, relics: [...loadout.runMods.relics, ...run.relics] },
  };
}

export function settleTrial(run, battle) {
  const index = run.rounds.length;
  const stop = trialRoute(run.day)[index];
  if (run.stage !== 'battle' || !stop || stop.id !== battle.enemy.id || battle.seed !== stop.seed ||
      battle.player.fighter !== run.fighter || !['won', 'lost'].includes(battle.phase)) return run;
  const won = battle.phase === 'won';
  const { hits, turns, parries, finishers } = battle.stats;
  const mastery = battle.log.find(t => t.plan.mastery)?.plan.mastery;
  const clean = won && hits === 0;
  const art = won && !!(mastery || finishers);
  const pace = won ? Math.max(0, 6 - turns) * 20 : 0;
  const points = won ? 1000 + 200 * clean + 100 * art + pace : 0;
  const row = { won, clean, art, pace, fatigue: battle.fatigue?.count ?? 0, points, turns, parries, hits, mastery, finishers };
  return { ...run, hp: battle.player.hp, rounds: [...run.rounds, row],
    stage: !won || index === 2 ? 'finish' : 'reward' };
}

export const trialScore = run => run.rounds.reduce((total, r) => total + r.points, 0);
export const healAfterBell = hp => Math.min(TUNING.playerHp, hp + 30);

export function claimBell(run, id) {
  if (run.stage !== 'reward') return run;
  if (id === 'rest') {
    if (run.hp >= TUNING.playerHp) return run;
    return { ...run, hp: healAfterBell(run.hp), stage: 'battle' };
  }
  if (!trialRewards[run.rounds.length - 1]?.includes(id)) return run;
  return { ...run, relics: [...run.relics, id], stage: 'battle' };
}

const bestKey = fighter => storagePrefix + 'melee:bell-trial:v1:' + fighter;
function readEntry(fighter, store) {
  const entry = JSON.parse((store ?? localStorage).getItem(bestKey(fighter)));
  if (typeof entry?.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.day)
    || !Number.isInteger(entry.score) || entry.score < 0 || entry.score > 4200) return null;
  return entry;
}

export function personalBest(day, fighter, store) {
  try {
    const best = readEntry(fighter, store);
    return best?.day === day ? best.score : null;
  } catch { return null; }
}

export function recordTrial(run, store) {
  if (run.stage !== 'finish') return null;
  const score = trialScore(run);
  const { day, fighter } = run;
  try {
    let old;
    try { old = readEntry(fighter, store); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
    if (old && old.day > day) return { saved: false };
    if (old?.day === day && old.score >= score) return { saved: true, best: old.score, improved: false };
    (store ?? localStorage).setItem(bestKey(fighter), JSON.stringify({ day, score }));
    return { saved: true, best: score, improved: score > 0 };
  } catch { return { saved: false }; }
}
