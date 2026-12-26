// Turn plan → derived coverage, CONNECT and the per-shot guard/parry odds shown before commit.
// The same function feeds the preview UI and the resolver, so the numbers on screen are the numbers used.

import { ARCHER, CARD_DEFS, RALLY, RUN_TUNING, TUNING, armored, extraZoneDef, parryDamage } from './content.js';
import { FOLLOWUP_OPENINGS, followupOption, forecastFollowup } from './followups.js';
import { prepareFocus, chargeParries } from './focus.js';
import { artDiscounts, applyArtParries } from './capstones.js';
import { planConcepts } from './concept-play.js';
import { TECH_FORM_PARRY, TECH_PIERCE_REDUCTION, availableMastery, closeMastery } from './tech-combat.js';
import { ZONE_IDS, coverCells, isOrthogonal, isZone } from './zones.js';
import { planDepth } from './depth-play.js';

export function emptyPlan() {
  return { covers: [], mods: [], move: false, finisher: false };
}

export function cardKindOf(state, source) {
  return state.cards[source]?.kind ?? null;
}

/** The card's rules as played: its kind's, or the 단련(upgraded) version when the expedition deck upgraded it. */
export function cardDefOf(state, source) {
  const kind = cardKindOf(state, source);
  if (!kind) return null;
  const card = state.cards[source];
  return (card?.plus ? extraZoneDef(kind, card.extra) : null) ?? CARD_DEFS[kind] ?? null;
}

/** Can the hero reserve a move this turn, and what is it called? */
export function moveOption(state) {
  if (state.player.bind?.move) return { allowed: false, mode: null, reason: '발이 묶여 이번 턴은 나아갈 수 없습니다.' };
  if (state.distance === 'close') {
    return state.intent?.retreat ? { allowed: true, mode: 'chase', name: CARD_DEFS.advance.chaseName } : { allowed: false, mode: null };
  }
  return { allowed: true, mode: 'advance', name: CARD_DEFS.advance.name };
}

export function finisherOption(state) {
  if (state.intent?.rally && state.turn < RALLY.finisherTurn) return { allowed: false, reason: '첫 맞붙음을 버티면 다음 턴에 열립니다.' };
  return { allowed: state.distance === 'close' };
}

export function evadeOption(state) {
  return state.intent.shots.some((shot) => shot.ground);
}

/** The probability of a clean volley with a parry. Only paths that avoid every resolved hit count. */
function forecastMove(state, shots, { preciseZone, preciseBonus, counterBonus }) {
  const safe = (shot) => shot.ground ? shot.evade : shot.guard;
  if (state.encounter?.tier !== 'boss' || state.enemy.phase !== 1) {
    return shots.reduce((chance, shot) => chance * safe(shot), 1)
      - shots.reduce((chance, shot) => chance * Math.max(0, safe(shot) - shot.parry), 1);
  }

  // A parry that pushes the boss into phase two cancels the rest of the volley. Track the counter damage
  // on paths that have remained clean so the remaining shots are only counted when they can still land.
  const threshold = state.enemy.hp - Math.floor(state.enemy.maxHp / 2);
  const bonuses = { preciseBonus, counterBonus };
  let alive = new Map([[0, 1]]);
  let transitioned = 0;
  for (const [index, odds] of shots.entries()) {
    const precise = odds.red ? odds.parry : odds.ground ? 0 : state.intent.shots[index].weights[preciseZone] ?? 0;
    const outcomes = [
      [0, safe(odds) - odds.parry],
      [parryDamage(state, bonuses, { red: odds.red, split: odds.split }), odds.parry - precise],
      [parryDamage(state, bonuses, { red: odds.red, split: odds.split, precise: true }), precise],
    ];
    const next = new Map();
    for (const [dealt, chance] of alive) {
      for (const [damage, probability] of outcomes) {
        if (probability <= 0) continue;
        const total = dealt + damage;
        const path = chance * probability;
        if (total >= threshold) transitioned += total > 0 ? path : 0;
        else next.set(total, (next.get(total) ?? 0) + path);
      }
    }
    alive = next;
  }
  return transitioned + [...alive].reduce((sum, [dealt, probability]) => sum + (dealt > 0 ? probability : 0), 0);
}

function discountedCost(def, discounts, first) {
  return Math.max(0, def.cost - (first ? discounts[def.shape] ?? 0 : 0));
}

/** The first strike rebate is also visible before putting a card into the plan. */
export function strikeCost(state, def, hasStrike) {
  const rebate = !hasStrike && state.pilot?.relics?.includes('first-edge') ? 1 : 0;
  return Math.max(0, def.cost - rebate);
}

/** Cost of a guard still in the hand. A precise card starts the chain when added. */
export function nextCoverCost(analysis, def) {
  const open = def.precise || !analysis.covers.some((cover) => cover.def.shape === def.shape);
  return discountedCost(def, analysis.guardDiscounts, open);
}

function certainInterruption(state, intents, odds, bonuses, preciseZone, followup, depth) {
  const phase = state.encounter?.tier === 'boss' && state.enemy.phase === 1;
  const threshold = state.enemy.hp - (phase ? Math.floor(state.enemy.maxHp / 2) : 0);
  // A cut pays after the last live arrow but before the reserved technique.
  // Only count its fixed damage. A wound may never occur.
  const strike = followup && depth?.strike && armored(state, depth.strike);
  const mayClose = strike && !phase && closeMastery(state, followup);
  let maxCounter = 0;
  let damage = 0;
  let evaded = false;
  for (const [index, shot] of intents.entries()) {
    const forecast = odds[index];
    if (mayClose && forecast.parry > 0) {
      const precise = forecast.red || shot.weights[preciseZone] > 0;
      maxCounter += parryDamage(state, bonuses, { red: forecast.red, split: forecast.split, precise });
    }
    if (forecast.parry >= 1 - 1e-9) {
      const precise = forecast.red || (shot.weights[preciseZone] ?? 0) >= 1;
      damage += parryDamage(state, bonuses, { red: forecast.red, split: forecast.split, precise });
    }
    if (!evaded && forecast.ground && forecast.evade === 1 && state.distance === 'close') {
      damage += armored(state, ARCHER.counter.close);
      maxCounter += armored(state, ARCHER.counter.close);
      evaded = true;
    }
    if (damage >= threshold) return { reason: phase ? 'phase' : 'win', count: index + 1 };
  }
  // If a possible lethal parry can hand the kill directly to the mastery,
  // the later cut is not guaranteed to be the finishing move.
  if (strike && damage + strike >= threshold && maxCounter < threshold) {
    return { strike: phase ? 'strike-phase' : 'strike-win' };
  }
  return null;
}

/**
 * Derive everything the plan implies. Never throws: problems come back in `errors` so the UI can show
 * them; commit refuses any plan with errors.
 */
export function analysePlan(state, plan) {
  const errors = [];
  const hand = new Set(state.hand);
  const used = new Set();
  const covers = [];
  for (const c of plan.covers ?? []) {
    const kind = cardKindOf(state, c.source);
    const def = kind && cardDefOf(state, c.source);
    if (!def || def.role !== 'cover') { errors.push('놓을 수 없는 카드입니다.'); continue; }
    if (!hand.has(c.source)) { errors.push('손패에 없는 카드입니다.'); continue; }
    if (used.has(c.source)) { errors.push('같은 카드를 두 번 놓을 수 없습니다.'); continue; }
    if (!isZone(c.zone)) { errors.push('부위를 고르세요.'); continue; }
    used.add(c.source);
    covers.push({ source: c.source, kind, zone: c.zone, def, cells: coverCells(def, c.zone) });
  }
  if (covers.length > TUNING.maxCovers) errors.push(`방어 카드는 최대 ${TUNING.maxCovers}장입니다.`);
  if (covers.filter(({ def }) => def.precise).length > 1) errors.push('정밀 받기는 한 턴에 한 장만 놓을 수 있습니다.');

  const mods = [];
  for (const uid of plan.mods ?? []) {
    const kind = cardKindOf(state, uid);
    const def = kind && cardDefOf(state, uid);
    if (!def || def.role !== 'mod' || !hand.has(uid) || used.has(uid)) { errors.push('쓸 수 없는 강화 카드입니다.'); continue; }
    used.add(uid);
    mods.push({ source: uid, kind, def });
  }

  // 베기 takes one of the three cover slots, so a strike always costs a guarded zone when the hand is full.
  const strikeSlots = mods.filter(({ def }) => def.strike).length;
  if (strikeSlots && covers.length + strikeSlots > TUNING.maxCovers) {
    errors.push(`베기도 방어 칸 하나를 씁니다 · 방어와 베기는 합쳐 ${TUNING.maxCovers}장까지`);
  }

  const move = moveOption(state);
  if (plan.move && !move.allowed) errors.push(move.reason ?? '지금은 돌파·추격을 걸 수 없습니다.');
  const finisherGate = finisherOption(state);
  const finisherAllowed = finisherGate.allowed;
  if (plan.finisher && !finisherAllowed) errors.push(finisherGate.reason ?? '일섬은 밀착에서만 걸 수 있습니다.');
  if (plan.finisher && plan.move) errors.push('일섬과 추격은 함께 걸 수 없습니다.');
  const followupKind = cardKindOf(state, plan.followup);
  const followupDef = plan.followup != null ? cardDefOf(state, plan.followup) : CARD_DEFS[followupKind];
  let followup = null;
  if (plan.followup != null) {
    if ((!hand.has(plan.followup) && state.pilot?.technique !== plan.followup) || followupDef?.role !== 'followup') {
      errors.push('장착한 전용기나 손패에서 후속기를 고르세요.');
    } else {
      const unavailable = followupOption(state, followupKind);
      if (unavailable) errors.push(unavailable);
      else followup = { source: plan.followup, kind: followupKind, def: followupDef };
    }
    if (plan.move || plan.finisher || plan.evade) errors.push('후속기·돌파·추격·일섬·회피 중 하나만 예약할 수 있습니다.');
  }
  if (plan.mastery) {
    const mastery = followup && availableMastery(state, followup.kind);
    if (mastery) followup.mastery = mastery;
    else errors.push('이번 전투에서 예약할 수 있는 완성기가 없습니다.');
  }
  const echo = state.pilot?.echo;
  const canEvade = evadeOption(state);
  const autoDodge = canEvade && echo?.dodge;
  const evade = !!plan.evade || followup?.kind === 'shadowStep' || !!autoDodge;
  if (evade && !canEvade) errors.push('장판이 예고된 턴에만 피할 수 있습니다.');
  if (evade && !autoDodge && (plan.move || plan.finisher)) errors.push('장판 회피는 돌파·추격·일섬과 함께 걸 수 없습니다.');

  // Order: the precise catch is always the main card; the rest follow in the order they were placed.
  const mainIndex = covers.findIndex((c) => c.def.precise);
  const ordered = mainIndex > 0 ? [covers[mainIndex], ...covers.filter((_, i) => i !== mainIndex)] : covers;
  const opening = FOLLOWUP_OPENINGS[state.pilot?.opening];
  const openedCover = opening?.shape ? ordered.find((c) => c.def.shape === opening.shape) : null;
  const tech = state.pilot?.tech;
  const formCover = tech?.form ? ordered.find((c) => c.def.shape === tech.form) : null;
  const preciseZone = ordered[0]?.def.precise ? ordered[0].zone : null;
  // energyNow (가안): a depth card that pays for itself lowers the turn's cost instead of raising it.
  for (const mod of mods) mod.cost = mod.def.cost - (mod.def.energyNow ?? 0);
  // 선수의 칼 relic (가안): the turn's first 베기 costs one less.
  const firstStrike = mods.find(({ def }) => def.strike);
  if (firstStrike) firstStrike.cost = strikeCost(state, firstStrike.def, false);
  const concept = planConcepts(state, ordered, mods, plan, followup, preciseZone);
  const guardDiscounts = {};
  if (opening?.shape && opening.discount) guardDiscounts[opening.shape] = opening.discount;
  if (tech?.form && tech.variant === 'tempo' && followup?.kind === tech.signature) {
    guardDiscounts[tech.form] = (guardDiscounts[tech.form] ?? 0) + 1;
  }
  if (state.pilot?.conceptCrossDiscount) guardDiscounts.cross = (guardDiscounts.cross ?? 0) + 1;
  for (const shape of state.pilot?.draftDiscounts ?? []) guardDiscounts[shape] = (guardDiscounts[shape] ?? 0) + 1;
  if (concept.reapDamage) guardDiscounts.cross = (guardDiscounts.cross ?? 0) + 1;
  const focus = prepareFocus(state, plan, covers, errors);
  if (focus?.id === 'sera') guardDiscounts.row = (guardDiscounts.row ?? 0) + 1;
  const priced = new Set();
  artDiscounts(echo, guardDiscounts);
  for (const cover of ordered) {
    cover.cost = discountedCost(cover.def, guardDiscounts, !priced.has(cover.def.shape));
    priced.add(cover.def.shape);
  }
  let cost = covers.reduce((n, c) => n + c.cost, 0) + mods.reduce((n, m) => n + m.cost, 0);
  if (plan.move) cost += CARD_DEFS.advance.cost - (echo?.mobility ?? 0);
  if (plan.finisher) cost += CARD_DEFS.finisher.cost - (echo?.mobility ?? 0);
  if (plan.evade && !autoDodge) cost += CARD_DEFS.evade.cost;
  if (followup) cost += followup.def.cost;
  cost = Math.max(0, cost); // a refund (energyNow) only offsets this turn's other cards; energy does not carry over
  if (cost > state.energy) errors.push('기력이 부족합니다.');

  // CONNECT: consecutive centres that are orthogonal neighbours; each pair counts once; same-zone repeats
  // and back-and-forth links never add (doc §4.3).
  const links = [];
  const seen = new Set();
  for (let i = 1; i < ordered.length; i++) {
    const a = ordered[i - 1].zone, b = ordered[i].zone;
    if (a === b || !isOrthogonal(a, b)) continue;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seen.has(key)) continue;
    seen.add(key);
    links.push([a, b]);
  }
  const connect = links.length;

  const covered = new Set(ordered.flatMap((c) => c.cells));
  const openingBonus = connect ? opening?.connect ?? 0 : 0;
  const knot = state.pilot?.relics?.includes('knot') ? 0.05 : 0; // 엮은 매듭 relic (가안): +5%p per CONNECT
  const staggerBonus = state.enemy.staggered ? TUNING.staggerParry : 0;
  const baseChance = Math.min(TUNING.parryCap, TUNING.baseParry + connect * (TUNING.connectBonus + knot) + openingBonus + staggerBonus);
  const localBonus = new Map();
  for (const c of ordered) {
    const linked = !c.def.needsLink || links.some((link) => link.includes(c.zone));
    const bonus = (c.def.parryBonus && linked ? c.def.parryBonus : 0) + (c.def.plusParry ?? 0)
      + (c === openedCover ? opening.parry ?? 0 : 0) + (c === formCover ? TECH_FORM_PARRY : 0);
    if (!bonus) continue;
    for (const z of c.cells) localBonus.set(z, Math.max(localBonus.get(z) ?? 0, bonus));
  }
  const parryChance = Object.fromEntries(ZONE_IDS.map((z) => [
    z, !covered.has(z) ? 0 : z === preciseZone ? 1 : Math.min(TUNING.parryCap, baseChance + (localBonus.get(z) ?? 0)),
  ]));
  // Forgoing a precise card rewards aiming an ordinary guard. Bonuses
  // apply once per physical zone, regardless of overlapping cards.
  if (state.pilot?.charge != null && preciseZone == null) {
    const centers = new Set(ordered.map(c => c.zone));
    for (const z of covered) {
      const bonus = centers.has(z) ? (links.some(link => link.includes(z)) ? .4 : .3) : .1;
      parryChance[z] = Math.min(1, parryChance[z] + bonus);
    }
  }

  // Hidden-road relic effects feed the same forecast and damage resolver.
  const vow = state.pilot?.vow ? state.player.fighter : null;
  if (vow === 'sera') {
    const row = new Set(ordered.filter(c => c.def.shape === 'row').flatMap(c => c.cells));
    for (const z of row) parryChance[z] = Math.min(1, parryChance[z] + .08);
  }
  const power = vow === 'liv' && new Set(ordered.map(c => Math.floor(c.zone / 3))).size > 1 ? 3
    : vow === 'karna' && mods.some(m => m.kind === 'heavy') ? 5
      : vow === 'ines' && connect ? 4 : 0;
  const preciseBonus = mods.reduce((n, m) => n + (m.def.preciseBonus ?? 0),
    concept.preciseBonus + (vow === 'hero' ? 4 : 0));
  const thorn = connect >= RUN_TUNING.thornLinks && state.pilot?.relics.includes('thorn-knot') ? RUN_TUNING.thornCounter : 0;
  for (const mod of mods) {
    mod.counterBonus = connect >= (mod.def.minLinks ?? 0) ? (mod.def.counterBonus ?? 0) + (mod.conceptCounter ?? 0) : 0;
  }
  const depth = planDepth(state, ordered, mods, links, errors);
  const counterBonus = mods.reduce((n, mod) => n + mod.counterBonus, power + thorn + (focus?.id === 'karna' ? 6 : 0) + (echo?.counter ?? 0)
    + (depth?.counter ?? 0) + (plan.heed ?? 0)); // heed: 에고에서 맞는 때에 들은 ‘몰아쳐’의 힘 (ego.js)
  chargeParries(focus, links, parryChance, errors);
  applyArtParries(echo, ordered, links, parryChance);

  const shots = (state.intent?.shots ?? []).map((shot) => shotOdds(shot, covered, parryChance, preciseZone, evade));
  if (echo?.pierce) for (const shot of shots) if (shot.mitigated) shot.artPierce = echo.pierce;
  if (tech?.variant === 'guard' && formCover) {
    const piercing = shots.find((shot) => shot.mitigated && formCover.cells.includes(shot.target));
    if (piercing) piercing.techPierce = TECH_PIERCE_REDUCTION;
  }
  if (concept.hinge.length) {
    const shot = shots.find((odds) => odds.mitigated && concept.hinge.some((cover) => cover.cells.includes(odds.target)));
    if (shot) shot.conceptPierce = 5;
  }
  const special = state.intent?.special;
  const lead = state.intent?.shots[0];
  const interrupt = errors.length === 0 && special && (
    (special.rule === 'precise' && !lead.ground && lead.zone === preciseZone)
    || (special.rule === 'evade' && lead.ground && evade)
    || (special.rule === 'connect' && shots[0].guard === 1
      && ordered.some(({ zone, cells }) => cells.includes(lead.zone) && links.some((link) => link.includes(zone))))
  );

  const intents = interrupt ? state.intent.shots.slice(0, 1) : state.intent.shots;
  // Only prune contacts whose cancellation follows from public information.
  // A possible parry is not a reason to hide a later threat.
  const stop = certainInterruption(state, intents, shots, { preciseBonus, counterBonus }, preciseZone, followup, depth);
  const finishAt = plan.finisher && finisherAllowed && TUNING.finisherCancelsVolley
    ? shots.findIndex(o => o.parry >= 1) : -1;
  const liveCount = Math.min(stop?.count ?? intents.length, finishAt < 0 ? intents.length : finishAt + 1);
  if (followup) {
    const closing = stop?.reason === 'win' && !shots[stop.count - 1].ground && closeMastery(state, followup);
    const contacts = closing ? intents.slice(0, liveCount) : intents;
    followup.possible = forecastFollowup(followup.kind, { covers: ordered, links, covered, parryChance, preciseZone, mods, followup, concept, focus }, contacts);
    if (closing && followup.possible) followup.closing = true;
    const interruption = !closing && followup.possible && (stop?.strike ?? stop?.reason);
    if (interruption) {
      followup.possible = false;
      followup.interruption = interruption;
    }
  }
  let moveChance;
  if (plan.move && move.allowed) {
    const live = interrupt ? shots.slice(0, 1) : shots;
    moveChance = Math.min(1, Math.max(0, forecastMove(state, live, { preciseZone, preciseBonus, counterBonus })));
  }

  return {
    valid: errors.length === 0,
    ...(focus ? { focus } : {}),
    ...(depth ? { depth } : {}),
    errors,
    cost,
    energy: state.energy,
    covers: ordered,
    guardDiscounts,
    concept,
    mods,
    preciseZone,
    covered: [...covered].sort((a, b) => a - b),
    links,
    connect,
    baseChance,
    parryChance,
    preciseBonus,
    counterBonus,
    move: plan.move ? move.mode : null,
    ...(moveChance != null ? { moveChance } : {}),
    finisher: !!plan.finisher,
    ...(liveCount < shots.length ? { liveCount } : {}),
    ...(stop?.reason && stop.count <= liveCount ? { counterStop: stop.reason } : {}),
    ...(followup ? { followup } : {}),
    ...(state.encounter || canEvade ? { evade } : {}),
    ...(special ? { interrupt: !!interrupt } : {}),
    shots,
  };
}

/** Guard/parry odds for one shot. A red shot's target is public, and only the precise catch answers it. */
export function shotOdds(shot, covered, parryChance, preciseZone, evade = false) {
  const power = shot.power ? { power: shot.power } : {};
  if (shot.ground) return { red: false, ground: true, target: shot.zone, guard: 0, parry: 0, evade: evade ? 1 : 0, ...power };
  if (shot.red != null) {
    const answered = shot.red === preciseZone ? 1 : 0;
    return { red: true, target: shot.red, guard: answered, parry: answered, mitigated: !answered && covered.has(shot.red), ...power, ...(shot.split && { split: shot.split }) };
  }
  let guard = 0, parry = 0;
  for (const [key, weight] of Object.entries(shot.weights)) {
    const z = Number(key);
    if (!covered.has(z)) continue;
    guard += weight;
    parry += weight * parryChance[z];
  }
  return { red: false, target: null, guard, parry, ...(shot.split && { split:shot.split }), ...power };
}
