// Battle state machine. Pure: every function returns a new state. One committed plan resolves to one
// event list and one final state; presentation replays the events and never applies damage itself.

import { timedDefense } from './timing.js';
import { ARCHER, armored, CARD_DEFS, DISTANCES, PATTERNS, RALLY, RETREAT_PATTERNS, RUN_TUNING, TUNING, deckEntryDef, deckEntryExtra, deckEntryKind, splitPower, landedDamage, nextFatigueDamage, parryDamage, piercingGuardDamage } from './content.js';
import { fighterFor } from './fighters.js';
import { settleFocus } from './focus.js';
import { resolveArt } from './capstones.js';
import { analysePlan, cardDefOf } from './plan.js';
import { createCursor, pickWeighted, seedFrom } from './rng.js';
import { FOLLOWUP_ADVANCE, FOLLOWUP_OPENINGS, resolvedFollowup } from './followups.js';
import { encounterIntent } from './encounter.js';
import { learnRule, ruleReport } from './rules/index.js';

import { prepareDraw, resolveConcepts } from './concept-play.js';
import { applyDraftCombos } from './draft-combos.js';
import { approachSkill, closeMastery, applyTechFollowThrough, masteryDamage, preparedFollowThrough } from './tech-combat.js';
import { MAX_HAND, usesAxis } from './depth-cards.js';
import { lightPackDraw, settleDepth, strikeDamage, volleyContacts } from './depth-play.js';

export const STATE_VERSION = 1;

const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

/** `startDistance` is a QA/preview hook (?start=close) for checking close-range beats; play starts far. */
export function createBattle(seedInput = Date.now(), { startDistance = 'far', encounter, fighter, playerHp = TUNING.playerHp, expeditionDeck, run, fatigue = true, rally = false } = {}) {
  const seed = seedFrom(seedInput);
  const cards = {};
  const chosen = fighterFor(fighter);
  const deck = (expeditionDeck ?? chosen.startDeck).map((entry, i) => {
    const uid = `c${i + 1}`;
    const kind = deckEntryKind(entry);
    const extra = deckEntryExtra(entry);
    // 'wide+' is a 단련 넓은 가드; 'wide+7' also guards the zone its slot roll added
    cards[uid] = kind === entry ? { uid, kind } : { uid, kind, plus: true, ...(extra != null ? { extra } : {}) };
    return uid;
  });
  const equippedIndex = run?.techniqueIndex;
  const equippedDef = Number.isInteger(equippedIndex) ? deckEntryDef(expeditionDeck?.[equippedIndex]) : null;
  const technique = equippedDef?.role === 'followup' && equippedDef.owner === chosen.id
    ? deck.splice(equippedIndex, 1)[0] : null;
  const pilot = expeditionDeck && {
    ...(run ? { charge: 2 } : {}),
    opening: null, pressure: run?.pressure ?? 0, relics: [...(run?.relics ?? [])],
    ...(run?.exchange ? { exchange:true } : {}),
    ...(run?.rage ? { rage: run.rage } : {}),
    ...(technique ? { technique } : {}),
    ...(run?.vow ? { vow: run.vow } : {}),
    ...(run?.tech ? { tech: clone(run.tech) } : {}),
  };
  // 축 (가안): only a deck holding an axis card (or the 쌓인 결 relic) runs the per-fight counter.
  if (pilot && (Object.values(cards).some(({ kind }) => usesAxis(CARD_DEFS[kind])) || pilot.relics.includes('deep-grain'))) {
    pilot.stacks = pilot.relics.includes('deep-grain') ? 2 : 0;
  }
  let state = {
    version: STATE_VERSION,
    seed,
    rng: seed,
    turn: 0,
    phase: 'plan',
    player: { hp: Math.max(1, Math.min(TUNING.playerHp, playerHp)), maxHp: TUNING.playerHp, fighter: chosen.id },
    enemy: { id: ARCHER.id, name: ARCHER.name, hp: ARCHER.hp, maxHp: ARCHER.hp, aim: 0 },
    distance: rally ? 'close' : startDistance === 'far' && pilot?.tech?.entry === 'mid'
      ? 'mid' : DISTANCES.includes(startDistance) ? startDistance : 'far',
    closeTurns: 0,
    ...(rally ? { rally: true } : {}),
    energy: TUNING.energy,
    cards,
    fatigue: fatigue ? { count: 0, damage: 0 } : null,
    ...(pilot ? { pilot } : {}),
    deck,
    hand: [],
    discard: [],
    exhausted: [],
    intent: null,
    lastPatternId: null,
    stats: { turns: 0, parries: 0, guards: 0, hits: 0, finishers: 0, damageDealt: 0, damageTaken: 0 },
    log: [],
  };
  if (rally) state.enemy.hp = state.enemy.maxHp = RALLY.enemyHp;
  if (encounter) {
    state.encounter = encounter;
    const { id, name } = encounter;
    // 막 압박 (가안): an expedition deck's enemies have more HP each act, so fights run longer and the deck runs out
    const base = state.pilot?.rage && encounter.tier === 'normal' ? RUN_TUNING.normalHp : encounter.hp;
    const hp = Math.round(base * (1 + (state.pilot?.pressure ?? 0) * RUN_TUNING.pressureHp));
    state.enemy = { id, name, hp, maxHp: hp, aim: 0, phase: 1 };
    state.stats.evades = 0;
  }
  const cur = createCursor(state.rng);
  state.deck = shuffle(state.deck, cur);
  if (run?.openingSlots) {
    // Practice may contain two copies of a kind with different trained coverage.
    // Preserve the actual card the player picked and shuffle the other slots normally.
    const opening = [];
    for (const slot of run.openingSlots) {
      const index = state.deck.indexOf('c' + (slot + 1));
      if (index !== -1) opening.push(...state.deck.splice(index, 1));
    }
    state.deck.unshift(...opening);
  } else if (run?.openingCards) {
    const opening = [];
    for (const kind of run.openingCards) {
      const index = state.deck.findIndex((uid) => cards[uid].kind === kind);
      if (index !== -1) opening.push(...state.deck.splice(index, 1));
    }
    state.deck.unshift(...opening);
  } else if (run?.ensureOpeningCover || run?.openingGuard) {
    // Only the first gate. Preserve a drawn strike and never reroll the enemy intent.
    const first = state.deck.findIndex(uid => run.openingGuard
      ? cards[uid].kind === run.openingGuard
      : CARD_DEFS[cards[uid].kind].role === 'cover');
    const count = handDraw(state);
    if (first >= count) {
      const swap = state.deck.slice(0, count).findLastIndex(uid => !CARD_DEFS[cards[uid].kind].strike);
      const at = swap < 0 ? count - 1 : swap;
      [state.deck[at], state.deck[first]] = [state.deck[first], state.deck[at]];
    }
  }
  const loan = pilot && deckEntryDef(run?.loan);
  if (loan?.role === 'cover' && loan.plus) {
    const uid = 'field-preparation';
    cards[uid] = { uid, kind: deckEntryKind(run.loan), plus: true, loan: true };
    state.deck.unshift(uid);
  }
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

function preparedIndex(state, pile, kind) {
  return pile.findIndex((uid) => state.cards[uid].kind === kind);
}

/** Public draw forecast. A planned follow-up can supply one extra card from the spent pile. */
export function nextDrawPreview(state, analysis) {
  const left = state.deck.length;
  const exhausted = new Set(analysis?.depth?.exhaust ?? []);
  const spent = [...state.discard, ...state.hand.filter((uid) => !exhausted.has(uid))];
  const want = handDraw(state, analysis?.depth?.draw ?? 0);
  if (!state.fatigue || left >= want || !spent.length) return { damage: 0, mayAvoid: false };
  const action = analysis.followup;
  const prepared = analysis.valid && action?.possible
    ? preparedFollowThrough(state.pilot?.tech, action.kind, action.mastery) : null;
  const mayAvoid = Boolean(prepared && left > 0 && left + 1 === want
    && preparedIndex(state, state.deck, prepared) === -1 && preparedIndex(state, spent, prepared) !== -1);
  return { damage: nextFatigueDamage(state), mayAvoid };
}

/** Cards drawn at the start of a turn: the hand size, a depth card's 뽑기 and the 가벼운 짐 relic. */
export function handDraw(state, extra = state.pilot?.deckDraw ?? 0) {
  return Math.min(MAX_HAND, TUNING.handSize + extra + lightPackDraw(state));
}

function draw(state, cur, n, prepared, preparedCards) {
  for (let i = 0; i < n; i++) {
    if (!state.deck.length) {
      if (!state.discard.length) break;
      state.deck = shuffle(state.discard, cur);
      state.discard = [];
      if (state.fatigue) tire(state);
    }
    if (i === 0 && prepared) {
      const ready = preparedIndex(state, state.deck, prepared);
      if (ready !== -1) {
        state.hand.push(...state.deck.splice(ready, 1));
        continue;
      }
      const spent = preparedIndex(state, state.discard, prepared);
      if (spent !== -1) {
        state.hand.push(...state.discard.splice(spent, 1));
        continue;
      }
    }
    const draft = preparedCards.shift();
    const nextAt = draft ? state.deck.indexOf(draft) : -1;
    if (nextAt !== -1) {
      state.hand.push(...state.deck.splice(nextAt, 1));
      continue;
    }
    state.hand.push(state.deck.shift());
  }
}

// 지침 (가안): a deck that runs out is reshuffled at a cost that grows each time in the same fight. It never
// knocks the hero out on its own: at least 1 HP is left, so a long fight wears the run down instead of ending it.
function tire(state) {
  const damage = nextFatigueDamage(state);
  state.fatigue.count++;
  state.player.hp -= damage;
  state.stats.damageTaken += damage;
  state.stats.fatigue = (state.stats.fatigue ?? 0) + damage; // 결과 화면이 화살에 맞은 피해와 구분해 적는다
  state.fatigue.damage += damage;
}

function makeIntent(state, cur) {
  if (state.encounter) return encounterIntent(state);
  const d = state.distance;
  if (state.rally && d === 'close' && state.turn <= RALLY.turns && !state.enemy.techStagger) {
    const pool = RALLY.patterns[state.turn - 1];
    const { id, label, zones } = pool[cur.int(pool.length)];
    const shots = zones.map((zone) => ({ weights: { [zone]: 1 }, profile: 'rush', red: null }));
    return { patternId: id, label, distance: d, retreat: false, rally: true, aim: 0, shots };
  }
  let pattern;
  let retreat = false;
  if (state.turn === 1 && d === 'far') {
    pattern = PATTERNS.far.find((p) => p.tutorial);
  } else if (d === 'close' && state.closeTurns >= 1) {
    pattern = RETREAT_PATTERNS[cur.int(RETREAT_PATTERNS.length)];
    retreat = true;
  } else {
    const pool = PATTERNS[d].filter((p) => p.id !== state.lastPatternId);
    pattern = pool[cur.int(pool.length)];
  }
  const piercingTurn = state.turn % ARCHER.redEvery === 0;
  const opening = d !== 'close' && !piercingTurn && (state.intent?.distance !== d || state.turn % ARCHER.approachEvery === 0);
  // The gate archer gives a guarded approach window between mixed-height volleys. Shot weights still apply.
  const volley = opening ? pattern.shots.slice(0, 1) : pattern.shots;
  // Every shot's landing is drawn now and shown before planning: the numbered cell on the body is where it lands,
  // as in the expedition encounters. A pattern's weights only choose the target; they never move a shot afterwards.
  const shots = volley.map((s) => ({ weights: { [Number(pickWeighted(s.weights, cur.next()))]: 1 }, profile: s.profile, red: null }));
  if (piercingTurn && shots.length) {
    // One shot becomes the red strong attack: its real target is drawn now and shown before planning.
    const j = shots.length >= 3 ? 1 : shots.length - 1;
    const zone = Number(pickWeighted(shots[j].weights, cur.next()));
    shots[j] = { weights: { [zone]: 1 }, profile: 'heavy', red: zone };
  }
  if (state.enemy.techStagger) {
    return { patternId: pattern.id, label: '휘청임 · 단발', distance: d, retreat: false, aim: state.enemy.aim, shots: shots.slice(0, 1) };
  }
  return { patternId: pattern.id, label: opening ? '재장전 틈 · 단발' : pattern.label, distance: d, retreat, aim: state.enemy.aim, shots };
}

function beginTurn(state) {
  const s = state;
  const cur = createCursor(s.rng);
  s.turn += 1;
  s.energy = TUNING.energy + (s.turn === 1 && s.pilot?.relics.includes('flask') ? 1 : 0); // 각성 물약 relic (가안)
  if (s.turn === 1 && s.pilot?.tech?.initiative) s.energy += 1;
  if (s.enemy.staggered && s.pilot?.relics.includes('fractured-bell')) s.energy += RUN_TUNING.bellEnergy;
  if (s.fatigue) s.fatigue.damage = 0;
  s.discard.push(...s.hand);
  s.hand = [];
  if (s.pilot?.techEnergy) {
    s.energy += 1;
    s.pilot.techEnergy -= 1;
  }
  if (s.pilot?.focusEnergy) {
    s.energy += s.pilot.focusEnergy;
    delete s.pilot.focusEnergy;
  }
  if (s.pilot?.draftEnergy) {
    s.energy += s.pilot.draftEnergy;
    delete s.pilot.draftEnergy;
  }
  if (s.pilot?.deckEnergy) {
    s.energy += s.pilot.deckEnergy;
    delete s.pilot.deckEnergy;
  }
  if (s.player.bind?.energy) s.energy = Math.max(1, s.energy - s.player.bind.energy); // 훔쳐 간 기력 (rules/)
  const preparedCards = [s.pilot?.draftDraw, ...(s.pilot?.conceptDraw ?? [])].filter(Boolean);
  draw(s, cur, Math.max(1, handDraw(s) - (s.player.bind?.draw ?? 0)), s.pilot?.techDraw, preparedCards);
  if (s.pilot?.deckDraw) delete s.pilot.deckDraw;
  if (s.pilot?.conceptDraw) delete s.pilot.conceptDraw;
  if (s.pilot?.draftDraw) delete s.pilot.draftDraw;
  if (s.pilot?.techDraw) delete s.pilot.techDraw;
  s.enemy.aim = s.distance === 'far' && s.turn > ARCHER.aimGrace ? Math.min(ARCHER.aimMax, s.enemy.aim + 1) : 0;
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
/** timing: 손으로 맞춘 결과 { marks } (engine/timing.js). 없으면 확률로 정한다(자동 패링). */
export function commitTurn(state, plan, timing = null) {
  if (state.phase !== 'plan') throw new Error('battle is over');
  const analysis = analysePlan(state, plan);
  if (!analysis.valid) throw new Error(`invalid plan: ${analysis.errors.join(' / ')}`);

  const s = clone(state);
  const cur = createCursor(s.rng);
  if (s.pilot?.conceptCrossDiscount) delete s.pilot.conceptCrossDiscount;
  if (s.pilot?.draftDiscounts) delete s.pilot.draftDiscounts;
  if (s.pilot?.echo) delete s.pilot.echo;
  const d = s.distance;
  const events = [{
    type: 'volley', turn: s.turn, distance: d, shots: s.intent.shots.length, retreat: s.intent.retreat,
    ...(s.intent.special ? { special: s.intent.special } : {}),
    defense: {
      // The resolver puts a precise card first. Keep the player's physical
      // placement order for the actor, without altering CONNECT or the RNG.
      cards: analysis.covers.map(({ zone, cells, def, source }) => ({
        order: plan.covers.findIndex(c => c.source === source && c.zone === zone),
        center: zone, cells, shape: def.shape, trained: !!def.plus, precise: !!def.precise, kind: def.kind,
      })),
      fighter: s.player.fighter,
      modifiers: analysis.mods.map(({ kind, def, counterBonus }) => ({
        kind, counter: !!counterBonus, precision: !!def.preciseBonus, trained: !!def.plus,
      })),
      links: analysis.links,
      special: !!s.intent.special,
      ...([...analysis.covers, ...analysis.mods].some(({ def }) => def.flourish) ? { flourish: true } : {}),
    },
  }];
  const depth = analysis.depth;
  if (depth?.hpCost) {
    // 체력 지불 is paid before the first contact. analysePlan refuses a plan that would spend the last point.
    s.player.hp -= depth.hpCost;
    s.stats.hpPaid = (s.stats.hpPaid ?? 0) + depth.hpCost;
    events.push({ type: 'pay', amount: depth.hpCost, playerHp: s.player.hp, enemyHp: s.enemy.hp });
  }
  if (depth?.shield) s.pilot.techWard = (s.pilot.techWard ?? 0) + depth.shield;
  if (depth?.spent) s.pilot.stacks = 0;
  const covered = new Set(analysis.covered);
  let parried = 0;
  let evaded = false;
  let phaseChanged = false;
  let finisherDone = false;
  let interrupted = false;
  let result = null;

  for (let j = 0; j < s.intent.shots.length; j++) {
    const shot = s.intent.shots[j];
    if ((finisherDone && TUNING.finisherCancelsVolley) || phaseChanged || interrupted) {
      events.push({ type: 'cancel', index: j, ...(interrupted ? { special: true } : {}) });
      continue;
    }
    const red = shot.red != null;
    const zone = shot.zone ?? (red ? shot.red : Number(pickWeighted(shot.weights, cur.next())));
    const precise = !shot.ground && zone === analysis.preciseZone;
    const pierceGuard = red && !shot.ground && !precise && covered.has(zone);
    let kind;
    let chance = 0;
    if (shot.ground) {
      kind = analysis.evade ? 'evade' : 'hit';
    } else if (red) {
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
    // 확률도 똑같이 뽑아 둔다. 누른 결과가 다음 화살의 부위를 바꾸지 않는다
    const byHand = timing && !shot.ground && !red && covered.has(zone) ? timedDefense(timing.marks[j], chance, kind) : null;
    if (byHand) kind = byHand.kind;

    let playerDamage = 0;
    let enemyDamage = 0;
    let finisher = false;
    const shadow = kind === 'evade' && !evaded && analysis.followup?.kind === 'shadowStep';
    if (kind === 'hit') {
      playerDamage = pierceGuard ? Math.max(0, piercingGuardDamage(s, shot.power) - (analysis.shots[j].techPierce ?? 0)
        - (analysis.shots[j].conceptPierce ?? 0) - (analysis.shots[j].artPierce ?? 0)) : splitPower(landedDamage(s, red || shot.ground, shot.power), shot.split);
      if (s.pilot?.techWard) {
        playerDamage = Math.max(0, playerDamage - s.pilot.techWard);
        delete s.pilot.techWard;
      }
    } else if (kind === 'evade') {
      if (!evaded && d === 'close') enemyDamage = armored(s, ARCHER.counter.close);
      evaded = true;
    } else if (kind === 'parry') {
      parried++;
      if (plan.finisher && d === 'close' && !finisherDone) {
        finisher = true;
        finisherDone = true;
      }
      enemyDamage = parryDamage(s, byHand?.bonus ? { ...analysis, counterBonus: analysis.counterBonus + byHand.bonus } : analysis, { red, precise, finisher, split:shot.split });
    }

    if (s.encounter?.tier === 'boss' && s.enemy.phase === 1 && s.enemy.hp - enemyDamage <= Math.floor(s.enemy.maxHp / 2)) {
      enemyDamage = s.enemy.hp - Math.floor(s.enemy.maxHp / 2);
      phaseChanged = true;
    }
    const enemyHpBefore = s.enemy.hp;
    s.player.hp = Math.max(0, s.player.hp - playerDamage);
    s.enemy.hp = Math.max(0, s.enemy.hp - enemyDamage);
    s.stats[{ parry: 'parries', guard: 'guards', evade: 'evades', hit: 'hits' }[kind]] += 1;
    if (finisher) s.stats.finishers += 1;
    s.stats.damageDealt += enemyDamage;
    s.stats.damageTaken += playerDamage;

    events.push({
      type: 'shot', index: j, zone, red, profile: shot.profile, kind, chance, precise, ...(byHand && { showy: byHand.showy }), finisher,
      ...(shot.visual ? { visual: shot.visual, ground: shot.ground } : {}),
      ...(pierceGuard ? { pierceGuard } : {}),
      ...(shadow ? { shadow: true } : {}),
      // a 강반격 card was played and this parry carries its bonus (presentation only: the damage is already in)
      heavy: kind === 'parry' && analysis.counterBonus > 0,
      covered: !shot.ground && covered.has(zone), playerDamage, enemyDamage, playerHp: s.player.hp, enemyHp: s.enemy.hp, enemyHpBefore,
    });

    if (s.enemy.hp <= 0) { result = 'won'; break; }
    if (s.player.hp <= 0) { result = 'lost'; break; }
    if (j === 0 && analysis.interrupt && !phaseChanged && !finisherDone) {
      interrupted = true;
      events.push({ type: 'interrupt', name: s.intent.special.name });
    } else if (j === 0 && s.intent.special && !phaseChanged && !finisherDone) {
      events.push({ type: 'gimmickSurge' });
    }
  }

  // 베기 lands once the volley is over, if the hero is still standing. A boss's first phase stops at half.
  if (depth?.strike != null && depth.strikeCards.length && !result && !phaseChanged) {
    const { hits, parries, guards } = volleyContacts(events), blocks = parries + guards;
    const floor = s.encounter?.tier === 'boss' && s.enemy.phase === 1 ? Math.floor(s.enemy.maxHp / 2) : 0;
    const enemyDamage = Math.max(0, Math.min(s.enemy.hp - floor, armored(s, strikeDamage(depth, hits, blocks))));
    s.enemy.hp -= enemyDamage;
    s.stats.damageDealt += enemyDamage;
    s.stats.strikes = (s.stats.strikes ?? 0) + 1;
    phaseChanged = floor > 0 && enemyDamage > 0 && s.enemy.hp === floor;
    if (s.enemy.hp === 0) result = 'won';
    events.push({ type: 'strike', kinds: depth.strikeCards.map(({ kind }) => kind), name: depth.strikeCards.map(({ name }) => name).join(' · '),
      wounds: depth.woundStrike ? hits : 0, heavy: depth.strikeCards.some(({ heavy }) => heavy), enemyDamage, playerHp: s.player.hp, enemyHp: s.enemy.hp });
    // 붉은 그림자: 남은 적을 분신이 한 번 더 벤다
    if (depth.echo && !result && !phaseChanged) {
      const again = Math.max(0, Math.min(s.enemy.hp - floor, Math.floor(armored(s, strikeDamage(depth, hits, blocks)) * depth.echo)));
      s.enemy.hp -= again;
      s.stats.damageDealt += again;
      phaseChanged = floor > 0 && again > 0 && s.enemy.hp === floor;
      if (s.enemy.hp === 0) result = 'won';
      if (again) events.push({ type: 'shade', kind: depth.strikeCards.at(-1).kind, enemyDamage: again, playerHp: s.player.hp, enemyHp: s.enemy.hp });
    }
  }

  // The action was reserved before the attack. Resolve it once, after the actual contacts in this volley.
  // For a winning parry, hand part of the *actual* lethal damage to the
  // reserved blade. Never resume a stopped volley or pay the counter twice.
  const finalHit = events.at(-1);
  const closing = result === 'won' && finalHit?.type === 'shot' && finalHit.kind === 'parry'
    && closeMastery(s, analysis.followup);
  const trigger = (!result || closing) && !phaseChanged ? resolvedFollowup(analysis, events) : null;
  if (closing && trigger) {
    const remaining = Math.min(analysis.followup.def.damage, Math.ceil(finalHit.enemyHpBefore / 2));
    s.stats.damageDealt -= finalHit.enemyDamage;
    finalHit.enemyDamage = finalHit.enemyHpBefore - remaining;
    finalHit.enemyHp = s.enemy.hp = remaining;
    s.stats.damageDealt += finalHit.enemyDamage;
  }
  const followup = trigger ? analysis.followup.kind : null;
  const mastery = trigger ? analysis.followup.mastery : null;
  const art = resolveArt(followup, mastery, trigger, analysis, events, d);
  if (s.pilot?.techWard) delete s.pilot.techWard;
  if (s.pilot) s.pilot.opening = FOLLOWUP_OPENINGS[followup] ? followup : null;
  if (followup) {
    let enemyDamage = 0;
    const damage = armored(s, (analysis.followup.def.damage ?? 0) + analysis.concept.reapDamage
      + (d === 'close' ? masteryDamage(mastery) : 0) + (art?.damage ?? 0));
    if (damage) {
      const floor = s.encounter?.tier === 'boss' && s.enemy.phase === 1 ? Math.floor(s.enemy.maxHp / 2) : 0;
      enemyDamage = Math.min(s.enemy.hp - floor, damage);
      s.enemy.hp -= enemyDamage;
      s.stats.damageDealt += enemyDamage;
      phaseChanged = floor > 0 && s.enemy.hp === floor;
      if (s.enemy.hp === 0) result = 'won';
    }
    const hp = s.player.hp;
    applyTechFollowThrough(s, events, followup, mastery);
    if (art?.heal) s.player.hp = Math.min(s.player.maxHp, s.player.hp + art.heal);
    if (art?.ward) s.pilot.techWard = (s.pilot.techWard ?? 0) + art.ward;
    const heal = s.player.hp - hp;
    events.push({ type: 'followup', kind: followup, zone: trigger.zone, fromZone: trigger.fromZone, name: analysis.followup.def.name,
      plus: Boolean(analysis.followup.def.plus),
      ...(mastery ? { mastery } : {}),
      ...(closing ? { closing: true } : {}),
      // A killing ripple never reaches the next-distance step. Keep its
      // contact position on this cut without moving an ended battle.
      ...(result === 'won' && followup === 'scarfBreak' ? { advanceTo: mastery?.mode === 'breach' ? 'close' : closer(d) } : {}),
      ...(art ? { art } : {}),
      ...(heal ? { heal } : {}),
      enemyDamage, playerHp: s.player.hp, enemyHp: s.enemy.hp });
  }

  settleFocus(s, analysis, events);
  settleDepth(s, analysis, events);
  if (depth?.exhaust.length) {
    // 소모: the played card leaves this fight instead of going to the discard pile.
    s.hand = s.hand.filter((uid) => !depth.exhaust.includes(uid));
    s.exhausted = [...(s.exhausted ?? []), ...depth.exhaust];
    events.push({ type: 'exhaust', kinds: depth.exhaust.map((uid) => s.cards[uid].kind) });
  }
  if (art?.refill) s.pilot.charge = art.refill;
  if (art && !result && !art.damage && !art.heal && !art.ward && !art.stagger) s.pilot.echo = art;
  s.rng = cur.state;
  s.stats.turns += 1;

  // Spend the hand: every card in hand is discarded at turn end, used or not (doc §6 first pass).
  if (result) {
    resolveConcepts(s, analysis, events, d, d, true);
    s.phase = result;
    events.push({ type: 'end', result });
  } else {
    let to = d;
    let reason = null;
    const blockedByHit = !!analysis.move && events.some((e) => e.type === 'shot' && e.kind === 'hit');
    const canMove = parried > 0 && !blockedByHit;
    if (finisherDone) {
      to = 'mid';
      reason = 'knockback';
    } else if (mastery?.mode === 'breach') {
      to = 'close';
      if (to !== d || s.intent.retreat) reason = 'mastery-advance';
    } else if (mastery?.mode === 'retreat') {
      to = DISTANCES[Math.max(0, DISTANCES.indexOf(d) - 1)];
      if (to !== d) reason = 'mastery-retreat';
    } else if (s.intent.retreat) {
      if (analysis.move === 'chase' && canMove) { to = 'close'; reason = 'chase'; }
      else { to = 'mid'; reason = analysis.move === 'chase' ? 'chase-failed' : 'retreat'; }
    } else if (FOLLOWUP_ADVANCE[followup]) {
      to = closer(d);
      reason = FOLLOWUP_ADVANCE[followup];
    } else if (analysis.move === 'advance') {
      if (canMove) {
        const skill = approachSkill(s);
        const longAdvance = d === 'far' && (analysis.concept.advance === 'far' || skill === 'hookReap');
        if (skill) {
          s.pilot.approached = true;
          prepareDraw(s, [def => skill === 'ironPoint' ? def.precise : def.shape === 'cross']);
        }
        to = longAdvance ? 'close' : closer(d);
        reason = longAdvance ? 'mastery-advance' : 'advance';
      } else reason = 'advance-failed';
    } else if (evaded && d !== 'close') {
      to = closer(d);
      reason = 'advance';
    }
    applyDraftCombos(s, analysis, events, d, to);
    resolveConcepts(s, analysis, events, d, to);
    if (reason) events.push({ type: 'move', from: d, to, reason, ...(blockedByHit ? { blockedByHit } : {}) });
    // 몬스터가 이번 턴에서 배운다. 밀리거나 끌려가고, 묶이고, 적의 몸이 아문다 (rules/)
    delete s.player.bind;
    const learned = learnRule(s, state, ruleReport(events, analysis, { from: d, to, dealt: state.enemy.hp - s.enemy.hp, broken: interrupted }));
    if (learned?.push && !finisherDone) {
      const swept = DISTANCES[Math.max(0, Math.min(DISTANCES.length - 1, DISTANCES.indexOf(to) + learned.push))];
      if (swept !== to) { events.push({ type: 'move', from: to, to: swept, reason: learned.push < 0 ? 'swept' : 'dragged' }); to = swept; }
    }
    if (learned?.bind) { s.player.bind = learned.bind; events.push({ type: 'bind', ...learned.bind }); }
    if (learned?.heal && s.enemy.hp < s.enemy.maxHp) {
      const cap = s.encounter.tier === 'boss' && (phaseChanged || s.enemy.phase === 2) ? Math.floor(s.enemy.maxHp / 2) : s.enemy.maxHp;
      const amount = Math.min(learned.heal, Math.max(0, cap - s.enemy.hp));
      s.enemy.hp += amount;
      if (amount) events.push({ type: 'mend', amount, playerHp: s.player.hp, enemyHp: s.enemy.hp });
    }
    s.closeTurns = to === 'close' && d === 'close' ? s.closeTurns + 1 : 0;
    s.distance = to;
    if (phaseChanged) {
      s.enemy.phase = 2;
      events.push({ type: 'enemyPhase', duration: s.encounter.transitionSeconds });
    }
    if (!phaseChanged && (mastery?.mode === 'crush' || mastery?.mode === 'rip' || art?.stagger)) s.enemy.techStagger = true;
    else delete s.enemy.techStagger;
    if (!phaseChanged && (interrupted || s.enemy.techStagger)) s.enemy.staggered = true;
    else delete s.enemy.staggered;
    // Learn only committed choices. The following turn still announces the
    // complete move before the player places a card.
    if (s.pilot?.vow && s.enemy.id === 'ASH-B01') {
      s.enemy.answer = analysis.preciseZone != null || analysis.connect > 0 ? 'evade'
        : analysis.evade || analysis.covers.length > 0 ? 'precise' : null;
    }
    beginTurn(s);
    if (s.fatigue?.damage) events.push({ type: 'fatigue', ...s.fatigue, playerHp: s.player.hp, enemyHp: s.enemy.hp });
    events.push({ type: 'turn', turn: s.turn, distance: s.distance, intent: s.intent, ...(s.encounter ? { enemyPhase: s.enemy.phase } : {}) });
  }

  const draftCombos = events.filter((event) => event.type === 'draftCombo' || event.type === 'concept').map(({ name, text }) => name ?? text);
  s.log.push({
    turn: state.turn,
    distance: d,
    pattern: state.intent.patternId,
    plan: {
      covers: analysis.covers.map((c) => `${c.kind}@${c.zone}`),
      mods: analysis.mods.map((m) => m.kind),
      move: analysis.move,
      finisher: analysis.finisher,
      ...(analysis.focus ? { focus: true } : {}),
      ...(followup ? { followup } : {}),
      ...(mastery ? { mastery: mastery.name } : {}),
      ...(art ? { art: art.key } : {}),
      ...(s.encounter ? { evade: analysis.evade } : {}),
      ...(depth?.strikeCards.length ? { strike: depth.strikeCards.map(({ kind }) => kind) } : {}),
    },
    ...(draftCombos.length ? { draftCombos } : {}),
    shots: events.filter((e) => e.type === 'shot').map((e) => `${e.zone}:${e.kind}${e.finisher ? '!' : ''}`),
    hp: [s.player.hp, s.enemy.hp],
  });

  return { state: s, events, analysis };
}

export function cardDef(state, uid) {
  return cardDefOf(state, uid);
}
