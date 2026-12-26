import { CARD_DEFS, deckEntryDef, deckEntryKind } from '../engine/content.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { DRAFT_CARDS, DRAFT_FAMILIES, FIGHTER_DRAFT_CARDS } from '../engine/draft-cards.js';
import { createCursor, seedFrom } from '../engine/rng.js';
import { GENERIC_DEPTH, RARITIES, buildsAxis, cardRarity, depthCardsFor } from '../engine/depth-cards.js';

// Draft 4 (가안 2026-12-16): draft 3 plus 덱빌딩 깊이 — 베기·뽑기·기력·위험·소모·축 cards in every fighter's pool,
// offers rolled by rarity, elite and boss offers with at least one 고급. Saves keep the draft they started with.
// Draft 5 adds a starter strike and two defensive options. Older offers replay
// against their original pools, even after opening a saved reward on a newer build.
// Draft 6 adds the 화려한 막기 cards (since: 6) to the two fighters' own pools.
// Draft 7 adds the cards made from the author's own scenes (since: 7).
// Draft 8 adds the second three (since: 8).
export const DRAFT_VERSION = 8;
export const usesCardDraft = ({ draft }) => draft >= 1 && draft <= DRAFT_VERSION;
export const usesDeckConcept = ({ draft }) => draft >= 2 && draft <= DRAFT_VERSION;
export const usesFieldPreparation = ({ draft }) => draft >= 3 && draft <= DRAFT_VERSION;
export const usesDeckDepth = ({ draft }) => draft >= 4 && draft <= DRAFT_VERSION;

const preferredFamily = {
  'red-oath': 'advance', 'iron-point': 'counter', 'ember-hew': 'counter', 'haft-brace': 'ward',
  'ossuary-wall': 'ward', 'shield-march': 'advance', 'veil-knives': 'cycle', 'shadow-trail': 'advance',
  'thorn-reap': 'counter', 'hinge-hook': 'ward',
};
const kinds = Object.keys(DRAFT_CARDS).filter(kind => !DRAFT_CARDS[kind].since);
const newGuards = Object.keys(DRAFT_CARDS).filter(kind => DRAFT_CARDS[kind].since === 5);

function firstDraftRewards(run, signature, alternate, tier) {
  const rng = createCursor(seedFrom(`draft:1:${run.seed}:${run.index}`));
  const owned = new Set(run.deck.map(deckEntryKind));
  const starter = preferredFamily[run.doctrine];
  const families = Object.keys(DRAFT_FAMILIES);
  const investment = (family) => kinds.filter((kind) => owned.has(kind) && CARD_DEFS[kind].family === family).length;
  const focus = families.reduce((best, family) => investment(family) > investment(best) ? family : best, starter);
  const picks = [];
  const pick = (pool, trained = false) => {
    const remaining = pool.filter((kind) => !picks.some((offer) => offer.kind === kind));
    const fresh = remaining.filter((kind) => !owned.has(kind));
    const eligible = fresh.length ? fresh : remaining;
    const kind = eligible[rng.int(eligible.length)];
    if (kind) picks.push({ kind, ...(trained ? { entry: `${kind}+` } : {}) });
  };
  const anchor = !owned.has(signature) && (run.index === 0 || run.index % 2 === 0 || tier === 'elite' || tier === 'boss');
  if (anchor) picks.push({ kind: signature });
  else if (tier === 'boss' && alternate && !owned.has(alternate)) picks.push({ kind: alternate });
  pick(kinds.filter((kind) => CARD_DEFS[kind].family === focus));
  pick(kinds.filter((kind) => CARD_DEFS[kind].family !== focus), tier === 'boss' || tier === 'elite' && anchor);
  if (picks.length < 3) {
    const differentFamily = kinds.filter((kind) => !picks.some((offer) => CARD_DEFS[offer.kind].family === CARD_DEFS[kind].family));
    pick(differentFamily, tier === 'elite');
  }
  return picks;
}


// Replace one duplicate after the lead is dealt. Keep the last copy of each
// shape, all precise guards, and the card used by the permanent first upgrade.
const cutReplaces = {
  'red-oath': 'wide', 'iron-point': 'heavy',
  'ember-hew': 'heavy', 'haft-brace': 'cut',
  'ossuary-wall': 'wide', 'shield-march': 'wide',
  'veil-knives': 'assist', 'shadow-trail': 'cut',
  'thorn-reap': 'cut', 'hinge-hook': 'cut',
};

export function conceptDeck(doctrine, draft = DRAFT_VERSION) {
  const concept = DECK_CONCEPTS[doctrine.id];
  const deck = [...doctrine.deck];
  deck[deck.lastIndexOf(concept.swap)] = concept.lead;
  if (draft >= 5) {
    const kind = cutReplaces[doctrine.id];
    const at = deck.lastIndexOf(kind);
    if (at > deck.indexOf(kind)) deck[at] = 'quickCut';
  }
  return deck;
}

function conceptDraftRewards(run, signature, alternate, tier) {
  const rng = createCursor(seedFrom(`draft:2:${run.seed}:${run.index}`));
  const owned = new Set(run.deck.map(deckEntryKind));
  const core = DECK_CONCEPTS[run.doctrine];
  const other = DECK_CONCEPTS[alternate?.id];
  const ownedCards = (idea) => Number(owned.has(idea.lead)) + Number(owned.has(idea.payoff));
  const pivoted = other && ownedCards(other) > ownedCards(core);
  const focus = pivoted ? other : core;
  const side = pivoted ? core : other;
  const technique = pivoted ? alternate.technique : signature;
  const needsTechnique = !owned.has(technique) && (run.index <= 1 || run.index % 2 === 0 || tier === 'elite' || tier === 'boss');
  const flexible = kinds.filter((kind) => !focus.support.includes(kind));
  const picks = [];
  const offer = (kind, trained = false) => {
    if (kind && !picks.some((pick) => pick.kind === kind)) picks.push({ kind, ...(trained ? { entry: `${kind}+` } : {}) });
  };
  const cardFor = (idea) => !idea ? null : [idea.lead, idea.payoff].find((kind) => !owned.has(kind));
  const poolCard = (pool) => {
    const open = pool.filter((kind) => !picks.some((pick) => pick.kind === kind));
    const fresh = open.filter((kind) => !owned.has(kind));
    const source = fresh.length ? fresh : open;
    return source.length ? source[rng.int(source.length)] : null;
  };
  if (needsTechnique) offer(technique);
  offer(cardFor(focus) ?? poolCard(focus.support), tier === 'boss');
  // There is one flexible branch in every offer. Midway through an act, a seed or payoff from the other
  // build can take that slot, letting later decks change direction despite their initial doctrine.
  const cross = run.index > 0 && (run.index % 2 === 1 || tier === 'elite');
  if (cross) offer(cardFor(side), tier === 'elite');
  if (picks.length < 3 && tier === 'boss' && alternate && alternate.technique !== technique && !owned.has(alternate.technique)) {
    offer(alternate.technique);
  }
  if (picks.length < 3 && (run.index === 0 || picks.length === 1)) offer(poolCard(focus.support), tier === 'elite');
  if (picks.length < 3) offer(poolCard(flexible), tier === 'boss' || tier === 'elite');
  if (picks.length < 3) offer(poolCard(kinds), tier === 'elite');
  return picks;
}

function variationDraftRewards(run, signature, alternate, tier) {
  const rng = createCursor(seedFrom(`draft:3:${run.seed}:${run.index}`));
  const owned = new Set(run.deck.map(deckEntryKind));
  const idea = (id, technique) => ({ ...DECK_CONCEPTS[id], technique });
  const core = idea(run.doctrine, signature);
  const side = idea(alternate.id, alternate.technique);
  const investment = ({ lead, payoff, technique }) => 2 * Number(owned.has(lead)) + 2 * Number(owned.has(payoff)) + Number(owned.has(technique));
  const [focus, pivot] = investment(side) > investment(core) ? [side, core] : [core, side];
  const specialty = Object.keys(FIGHTER_DRAFT_CARDS).filter((kind) => FIGHTER_DRAFT_CARDS[kind].owner === run.fighter);
  const trained = tier === 'boss' || (tier === 'elite' && rng.int(2) === 0);
  const picks = [];
  const add = (kind, lane, train = false) => {
    if (kind && picks.every((pick) => pick.kind !== kind)) picks.push({ kind, lane, ...(train ? { entry: `${kind}+` } : {}) });
  };
  const sample = (pool, freshOnly = false) => {
    const remaining = pool.filter((kind) => picks.every((pick) => pick.kind !== kind));
    const fresh = remaining.filter((kind) => !owned.has(kind));
    const source = fresh.length || freshOnly ? fresh : remaining;
    return source.length ? source[rng.int(source.length)] : null;
  };
  if (run.index === 0) {
    add(signature, 'build');
    add(core.payoff, 'build');
    add(sample(specialty), 'tactic');
    return picks;
  }
  const anchor = [focus.payoff, focus.technique, focus.lead].find((kind) => !owned.has(kind));
  add(anchor ?? sample(focus.support), 'build', trained && !anchor);
  const tactical = sample(specialty, true) ?? sample(kinds.filter((kind) => !focus.support.includes(kind)));
  add(tactical, specialty.includes(tactical) ? 'tactic' : 'adapt', trained);
  const bridge = [pivot.lead, pivot.payoff, pivot.technique].find((kind) => !owned.has(kind));
  const flexible = [...new Set([...pivot.support, ...specialty, ...kinds])];
  add(bridge ?? sample(flexible), bridge ? 'pivot' : 'adapt', trained && bridge !== pivot.technique);
  return picks;
}

const RARITY_ORDER = Object.keys(RARITIES);

/** A rarity for one offer: weighted, and never below `floor` (elite and boss offers start at 고급). */
function rollRarity(rng, floor) {
  const open = RARITY_ORDER.slice(Math.max(0, RARITY_ORDER.indexOf(floor)));
  const total = open.reduce((sum, id) => sum + RARITIES[id].weight, 0);
  let roll = rng.int(total);
  return open.find((id) => (roll -= RARITIES[id].weight) < 0) ?? open.at(-1);
}

/** Every card a fighter can be offered in a depth draft besides the deck concepts: generic and the fighter's own. */
export function depthPool(fighter, draft = DRAFT_VERSION) {
  const own = Object.keys(FIGHTER_DRAFT_CARDS).filter((kind) => FIGHTER_DRAFT_CARDS[kind].owner === fighter);
  return { own: [...own, ...depthCardsFor(fighter).filter((kind) => (CARD_DEFS[kind].since ?? 4) <= draft)], generic: [...kinds, ...GENERIC_DEPTH, ...(draft >= 5 ? newGuards : [])] };
}

function depthDraftRewards(run, signature, alternate, tier) {
  const rng = createCursor(seedFrom(`draft:4:${run.seed}:${run.index}`));
  const owned = new Set(run.deck.map(deckEntryKind));
  const idea = (id, technique) => ({ ...DECK_CONCEPTS[id], technique });
  const core = idea(run.doctrine, signature);
  const side = idea(alternate.id, alternate.technique);
  const investment = ({ lead, payoff, technique }) => 2 * Number(owned.has(lead)) + 2 * Number(owned.has(payoff)) + Number(owned.has(technique));
  const [focus, pivot] = investment(side) > investment(core) ? [side, core] : [core, side];
  const pool = depthPool(run.fighter, run.draft);
  // A payoff that spends the axis is offered only once the deck holds a card that builds it (no dead picks).
  const building = run.deck.some((entry) => buildsAxis(deckEntryDef(entry)));
  const hasStrike = run.deck.some((entry) => deckEntryDef(entry).strike);
  const live = (kind) => {
    const def = CARD_DEFS[kind];
    if ((def.combo === 'linkedStrike' || def.echo || def.strikeNext) && !hasStrike) return false;
    return building || !def.spend || buildsAxis(def);
  };
  const own = pool.own.filter(live);
  const generic = pool.generic.filter(live);
  const floor = tier === 'elite' || tier === 'boss' ? 'uncommon' : 'common';
  const trained = tier === 'boss' || (tier === 'elite' && rng.int(2) === 0);
  const picks = [];
  const add = (kind, lane, train = false) => {
    if (kind && picks.every((pick) => pick.kind !== kind)) picks.push({ kind, lane, ...(train ? { entry: `${kind}+` } : {}) });
  };
  // Pick by rarity from a pool; if the pool has none of that rarity, step down, then take anything left.
  const draw = (pool, rarity) => {
    const open = pool.filter((kind) => picks.every((pick) => pick.kind !== kind));
    const fresh = open.filter((kind) => !owned.has(kind));
    const source = fresh.length ? fresh : open;
    for (const id of RARITY_ORDER.slice(0, RARITY_ORDER.indexOf(rarity) + 1).reverse()) {
      const match = source.filter((kind) => cardRarity(CARD_DEFS[kind]) === id);
      if (match.length) return match[rng.int(match.length)];
    }
    return source.length ? source[rng.int(source.length)] : null;
  };
  if (run.index === 0) {
    add(signature, 'build');
    add(core.payoff, 'build');
    add(draw(own, 'common'), 'tactic');
    return picks;
  }
  const anchor = [focus.payoff, focus.technique, focus.lead].find((kind) => !owned.has(kind));
  add(anchor ?? draw([...focus.support, ...own], rollRarity(rng, floor)), 'build', trained && !anchor);
  // The fighter's own card is the deck's spine; a generic one is the flexible slot.
  add(draw(own, rollRarity(rng, floor)), 'tactic', trained);
  const bridge = [pivot.lead, pivot.payoff, pivot.technique].find((kind) => !owned.has(kind));
  const change = bridge && (run.index % 2 === 1 || tier === 'elite');
  if (change) add(bridge, 'pivot', trained && bridge !== pivot.technique);
  else {
    const rarity = rollRarity(rng, 'common');
    // Only the flexible common slot is biased. Keep the build and the
    // fighter's tactic, the elite rarity floor, and the first gate intact.
    const guards = generic.filter(kind => CARD_DEFS[kind].role === 'cover' && CARD_DEFS[kind].cost === 2);
    const preferGuard = run.draft >= 5 && rarity === 'common' && rng.int(2) === 0;
    add((preferGuard && draw(guards, rarity)) || draw(generic, rarity), 'adapt');
  }
  if (picks.length < 3) add(draw([...own, ...generic], 'rare'), 'adapt');
  return picks;
}

export function draftRewards(run, signature, alternate, tier) {
  if (usesDeckDepth(run)) return depthDraftRewards(run, signature, alternate, tier);
  if (usesFieldPreparation(run)) return variationDraftRewards(run, signature, alternate, tier);
  return usesDeckConcept(run) ? conceptDraftRewards(run, signature, alternate, tier)
    : firstDraftRewards(run, signature, alternate?.technique, tier);
}
