import { CARD_DEFS, deckEntryKind } from '../engine/content.js';
import { DRAFT_CARDS, DRAFT_FAMILIES } from '../engine/draft-cards.js';
import { createCursor, seedFrom } from '../engine/rng.js';

export const DRAFT_VERSION = 1;
export const usesCardDraft = (run) => run.draft === DRAFT_VERSION;

const preferredFamily = {
  'red-oath': 'advance', 'iron-point': 'counter', 'ember-hew': 'counter', 'haft-brace': 'ward',
  'ossuary-wall': 'ward', 'shield-march': 'advance', 'veil-knives': 'cycle', 'shadow-trail': 'advance',
  'thorn-reap': 'counter', 'hinge-hook': 'ward',
};
const kinds = Object.keys(DRAFT_CARDS);

export function draftRewards(run, signature, alternate, tier) {
  const rng = createCursor(seedFrom(`draft:${DRAFT_VERSION}:${run.seed}:${run.index}`));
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
  const anchor = !owned.has(signature) && (run.index === 0 || run.index % 2 === 0 || tier === 'elite' || tier === 'boss' || tier === 'elite' && anchor);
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
