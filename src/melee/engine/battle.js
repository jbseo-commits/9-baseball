// Battle state machine. Pure: every function returns a new state. One committed plan resolves to one
// event list and one final state; presentation replays the events and never applies damage itself.

import { CARD_DEFS, DISTANCES, TUNING, hitDamage } from './content.js';
import { fighterFor } from './fighters.js';
import { enemyDef, patternsFor } from './enemies.js';
import { analysePlan } from './plan.js';
import { createCursor, pickWeighted, seedFrom } from './rng.js';

export const STATE_VERSION = 1;

const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

/**
 * `startDistance` is a QA/preview hook (?start=close) for checking close-range beats; play starts far.
 * `enemy`/`act` pick the opponent (default: the tutorial archer); `playerHp` carries a run's hit points over.
 */
export function createBattle(seedInput = Date.now(), { startDistance = 'far', enemy = null, act = 0, playerHp = null, fighter = null } = {}) {
  const seed = seedFrom(seedInput);
  const def = enemyDef(enemy, act);
  const cards = {};
  const avatar = fighterFor(fighter);
  const deck = avatar.startDeck.map((kind, i) => {
    const uid = `c${i + 1}`;
    cards[uid] = { uid, kind };
    return uid;
  });
  let state = {
    version: STATE_VERSION,
    seed,
    rng: seed,
    turn: 0,
    phase: 'plan',
    player: { fighter: avatar.id, hp: Math.max(1, Math.min(TUNING.playerHp, playerHp ?? TUNING.playerHp)), maxHp: TUNING.playerHp },
    enemy: { id: def.id, name: def.name, hp: def.hp, maxHp: def.hp, aim: 0, phase: 1, act: def.act },
    distance: DISTANCES.includes(startDistance) ? startDistance : 'far',
    closeTurns: 0,
    energy: TUNING.energy,
    cards,
    deck,
    hand: [],
    discard: [],
    intent: null,
    lastPatternId: null,
    stats: { turns: 0, parries: 0, guards: 0, hits: 0, finishers: 0, damageDealt: 0, damageTaken: 0 },
    log: [],
  };
  const cur = createCursor(state.rng);
  state.deck = shuffle(state.deck, cur);
  state.rng = cur.state;
  return beginTurn(state);
}

function shuffle(list, cur) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = cur.int(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function draw(state, cur, n) {
  for (let i = 0; i < n; i++) {
    if (!state.deck.length) {
      if (!state.discard.length) break;
      state.deck = shuffle(state.discard, cur);
      state.discard = [];
    }
    state.hand.push(state.deck.shift());
  }
}

/** The fighting data of the battle's enemy. */
export const defOf = (state) => enemyDef(state.enemy.id, state.enemy.act ?? 0);

function makeIntent(state, cur) {
  const d = state.distance;
  const def = defOf(state);
  const { patterns, retreat: retreats } = patternsFor(def, state.enemy.phase);
  let pattern;
  let retreat = false;
  if (state.turn === 1 && d === 'far' && def.tutorialOpener) {
    pattern = patterns.far.find((p) => p.tutorial);
  } else if (d === 'close' && state.closeTurns >= 1) {
    pattern = retreats[cur.int(retreats.length)];
    retreat = true;
  } else {
    const pool = patterns[d].filter((p) => p.id !== state.lastPatternId);
    pattern = pool[cur.int(pool.length)];
  }
  const shots = pattern.shots.map((s) => ({ weights: { ...s.weights }, profile: s.profile, red: null, ...(s.style != null && { style: s.style }) }));
  if (def.redEvery && state.turn % def.redEvery === 0 && shots.length) {
    // One shot becomes the red strong attack: its real target is drawn now and shown before planning.
    const j = shots.length >= 3 ? 1 : shots.length - 1;
    // a roster enemy's red shot goes to a zone its drawn style points at (the aimed one when it is a signature
    // zone; a mirrored or dropped aim falls back to the style's first); the archer draws one
    const aimed = pattern.shots[j].aim;
    let zone;
    if (aimed != null) {
      const zones = def.styles[shots[j].style]?.zones ?? [];
      zone = zones.includes(aimed) ? aimed : zones[0] ?? aimed;
    } else zone = Number(pickWeighted(shots[j].weights, cur.next()));
    shots[j] = { weights: { [zone]: 1 }, profile: 'heavy', red: zone, ...(shots[j].style != null && { style: shots[j].style }) };
  }
  return { patternId: pattern.id, label: pattern.label, distance: d, retreat, aim: state.enemy.aim, shots };
}

function beginTurn(state) {
  const s = state;
  const cur = createCursor(s.rng);
  s.turn += 1;
  s.energy = TUNING.energy;
  s.discard.push(...s.hand);
  s.hand = [];
  draw(s, cur, TUNING.handSize);
  const def = defOf(s);
  s.enemy.aim = s.distance === 'far' && s.turn > def.aimGrace ? Math.min(def.aimMax, s.enemy.aim + 1) : 0;
  s.intent = makeIntent(s, cur);
  s.lastPatternId = s.intent.patternId;
  s.rng = cur.state;
  return s;
}

const closer = (d) => DISTANCES[Math.min(DISTANCES.indexOf(d) + 1, DISTANCES.length - 1)];

/**
 * Commit a plan: validate, draw each shot's real target once, resolve guard/parry/hit in order, stop on a
 * death, then move and start the next turn. Returns { state, events, analysis }.
 */
export function commitTurn(state, plan) {
  if (state.phase !== 'plan') throw new Error('battle is over');
  const analysis = analysePlan(state, plan);
  if (!analysis.valid) throw new Error(`invalid plan: ${analysis.errors.join(' / ')}`);

  const s = clone(state);
  const cur = createCursor(s.rng);
  const d = s.distance;
  const def = defOf(s);
  const events = [{ type: 'volley', turn: s.turn, distance: d, shots: s.intent.shots.length, retreat: s.intent.retreat }];
  const covered = new Set(analysis.covered);
  let parried = 0;
  let finisherDone = false;
  let result = null;

  for (let j = 0; j < s.intent.shots.length; j++) {
    const shot = s.intent.shots[j];
    if (finisherDone && TUNING.finisherCancelsVolley) {
      events.push({ type: 'cancel', index: j });
      continue;
    }
    const red = shot.red != null;
    const zone = red ? shot.red : Number(pickWeighted(shot.weights, cur.next()));
    const precise = zone === analysis.preciseZone;
    let kind;
    let chance = 0;
    if (red) {
      kind = precise ? 'parry' : 'hit';
      chance = precise ? 1 : 0;
    } else if (!covered.has(zone)) {
      kind = 'hit';
    } else {
      chance = analysis.parryChance[zone];
      if (chance >= 1) kind = 'parry';
      else if (chance <= 0) kind = 'guard';
      else kind = cur.next() < chance ? 'parry' : 'guard';
    }

    let playerDamage = 0;
    let enemyDamage = 0;
    let finisher = false;
    if (kind === 'hit') {
      playerDamage = hitDamage(d, red, s.enemy.aim, def);
    } else if (kind === 'parry') {
      parried++;
      const bonus = analysis.counterBonus + (precise ? analysis.preciseBonus : 0);
      if (plan.finisher && d === 'close' && !finisherDone) {
        finisher = true;
        finisherDone = true;
        enemyDamage = def.finisherDamage + bonus;
      } else {
        enemyDamage = (red ? def.redCounter : def.counter)[d] + bonus;
      }
    }

    s.player.hp = Math.max(0, s.player.hp - playerDamage);
    s.enemy.hp = Math.max(0, s.enemy.hp - enemyDamage);
    s.stats[kind === 'parry' ? 'parries' : kind === 'guard' ? 'guards' : 'hits'] += 1;
    if (finisher) s.stats.finishers += 1;
    s.stats.damageDealt += enemyDamage;
    s.stats.damageTaken += playerDamage;

    events.push({
      type: 'shot', index: j, zone, red, profile: shot.profile, kind, chance, precise, finisher,
      ...(shot.style != null && { style: shot.style }),
      // a 강반격 card was played and this parry carries its bonus (presentation only: the damage is already in)
      heavy: kind === 'parry' && analysis.counterBonus > 0,
      covered: covered.has(zone), playerDamage, enemyDamage, playerHp: s.player.hp, enemyHp: s.enemy.hp,
    });

    if (s.enemy.hp <= 0) { result = 'won'; break; }
    if (s.player.hp <= 0) { result = 'lost'; break; }
    // a boss past its threshold changes attack: the rest of this volley flies, the next intent is phase 2
    if (def.phase2 && s.enemy.phase === 1 && s.enemy.hp <= def.hp * def.phaseAt) {
      s.enemy.phase = 2;
      events.push({ type: 'enemyPhase', phase: 2, index: j });
    }
  }

  s.rng = cur.state;
  s.stats.turns += 1;

  // Spend the hand: every card in hand is discarded at turn end, used or not (doc §6 first pass).
  if (result) {
    s.phase = result;
    events.push({ type: 'end', result });
  } else {
    let to = d;
    let reason = null;
    if (finisherDone) {
      to = 'mid';
      reason = 'knockback';
    } else if (s.intent.retreat) {
      if (analysis.move === 'chase' && parried > 0) { to = 'close'; reason = 'chase'; }
      else { to = 'mid'; reason = analysis.move === 'chase' ? 'chase-failed' : 'retreat'; }
    } else if (analysis.move === 'advance') {
      if (parried > 0) { to = closer(d); reason = 'advance'; }
      else reason = 'advance-failed';
    }
    if (reason) events.push({ type: 'move', from: d, to, reason });
    s.closeTurns = to === 'close' && d === 'close' ? s.closeTurns + 1 : 0;
    s.distance = to;
    beginTurn(s);
    events.push({ type: 'turn', turn: s.turn, distance: s.distance, intent: s.intent });
  }

  s.log.push({
    turn: state.turn,
    distance: d,
    pattern: state.intent.patternId,
    plan: {
      covers: analysis.covers.map((c) => `${c.kind}@${c.zone}`),
      mods: analysis.mods.map((m) => m.kind),
      move: analysis.move,
      finisher: analysis.finisher,
    },
    shots: events.filter((e) => e.type === 'shot').map((e) => `${e.zone}:${e.kind}${e.finisher ? '!' : ''}`),
    hp: [s.player.hp, s.enemy.hp],
  });

  return { state: s, events, analysis };
}

export function cardDef(state, uid) {
  return CARD_DEFS[state.cards[uid]?.kind] ?? null;
}
