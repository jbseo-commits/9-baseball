// The preview run: three acts, one per roster family, fought in order. Pure and deterministic from its seed.
// Structure and numbers are a provisional preview choice (가안): the author has not decided the run, its map,
// rewards or healing. Act 1 opens with the tutorial archer so the first turn still teaches the cards.

import { ARCHER, TUNING } from './content.js';
import { fighterFor } from './fighters.js';
import { ROSTER_ENEMIES, ROSTER_FAMILIES } from './roster-data.js';
import { createCursor, seedFrom } from './rng.js';

export const RUN_VERSION = 1;

export const RUN_TUNING = Object.freeze({
  healAfterWin: 30, // hit points back after a won battle (가안)
  fullHealAfterAct: true, // a cleared act restores the hero (가안)
});

export const ACTS = Object.freeze(ROSTER_FAMILIES.map((f, index) => Object.freeze({
  index, family: f.id, name: f.name, zone: f.zone, zoneStatus: f.zoneStatus,
})));

export function createRun(seedInput = Date.now(), { fighter } = {}) {
  const seed = seedFrom(seedInput);
  const cur = createCursor(seed);
  const acts = ACTS.map((a) => {
    const members = ROSTER_ENEMIES.filter((e) => e.family === a.family);
    const pick = (tier) => {
      const pool = members.filter((e) => e.tier === tier);
      return pool[cur.int(pool.length)].id;
    };
    return { ...a, battles: [...(a.index === 0 ? [ARCHER.id] : []), pick('normal'), pick('elite'), pick('boss')] };
  });
  return { version: RUN_VERSION, fighter: fighterFor(fighter).id, seed, acts, act: 0, battle: 0, playerHp: TUNING.playerHp, phase: 'battle', cleared: [] };
}

/** The battle the run is on: which enemy, in which act, with which seed and how far along. */
export function currentBattle(run) {
  const act = run.acts[run.act];
  const enemy = act.battles[run.battle];
  return {
    enemy, act: run.act, index: run.battle, total: act.battles.length,
    boss: run.battle === act.battles.length - 1,
    seed: seedFrom(`${run.seed}:${run.act}:${run.battle}`),
    playerHp: run.playerHp, fighter: fighterFor(run.fighter).id,
  };
}

/** Put a QA run straight onto act `act`, battle `battle` (0-based; clamped). */
export function jumpTo(run, act, battle = 0) {
  const a = Math.max(0, Math.min(run.acts.length - 1, act | 0));
  const b = Math.max(0, Math.min(run.acts[a].battles.length - 1, battle | 0));
  return { ...run, act: a, battle: b };
}

/**
 * Record a finished battle. Returns the next run and what happened between battles
 * ({ healed, actCleared, runCleared }).
 */
export function recordBattle(run, result, playerHp) {
  const next = { ...run, cleared: [...run.cleared, { act: run.act, battle: run.battle, enemy: run.acts[run.act].battles[run.battle], result, playerHp }] };
  if (result !== 'won') return { run: { ...next, phase: 'lost', playerHp: 0 }, healed: 0, actCleared: false, runCleared: false };
  const max = TUNING.playerHp;
  const lastOfAct = run.battle >= run.acts[run.act].battles.length - 1;
  if (!lastOfAct) {
    const hp = Math.min(max, playerHp + RUN_TUNING.healAfterWin);
    return { run: { ...next, battle: run.battle + 1, playerHp: hp }, healed: hp - playerHp, actCleared: false, runCleared: false };
  }
  const hp = RUN_TUNING.fullHealAfterAct ? max : Math.min(max, playerHp + RUN_TUNING.healAfterWin);
  if (run.act >= run.acts.length - 1) {
    return { run: { ...next, phase: 'won', playerHp: hp }, healed: hp - playerHp, actCleared: true, runCleared: true };
  }
  return { run: { ...next, act: run.act + 1, battle: 0, playerHp: hp }, healed: hp - playerHp, actCleared: true, runCleared: false };
}
