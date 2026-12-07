import { CARD_DEFS, deckEntryKind } from '../engine/content.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { DRAFT_CARDS, DRAFT_FAMILIES } from '../engine/draft-cards.js';
import { createCursor, seedFrom } from '../engine/rng.js';

export const DRAFT_VERSION = 2;
export const usesCardDraft = (run) => run.draft === 1 || run.draft === DRAFT_VERSION;
export const usesDeckConcept = (run) => run.draft === DRAFT_VERSION;

const preferredFamily = {
  'red-oath': 'advance', 'iron-point': 'counter', 'ember-hew': 'counter', 'haft-brace': 'ward',
  'ossuary-wall': 'ward', 'shield-march': 'advance', 'veil-knives': 'cycle', 'shadow-trail': 'advance',
  'thorn-reap': 'counter', 'hinge-hook': 'ward',
};
const kinds = Object.keys(DRAFT_CARDS);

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


export function conceptDeck(doctrine) {
  const concept = DECK_CONCEPTS[doctrine.id];
  const deck = [...doctrine.deck];
  deck[deck.lastIndexOf(concept.swap)] = concept.lead;
  return deck;
}

export function draftRewards(run, signature, alternate, tier) {
  if (!usesDeckConcept(run)) return firstDraftRewards(run, signature, alternate?.technique, tier);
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
