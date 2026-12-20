import { CARD_DEFS } from '../engine/content.js';
import { CONCEPT_CARDS } from '../engine/deck-concepts.js';
import { DRAFT_CARDS, FIGHTER_DRAFT_CARDS } from '../engine/draft-cards.js';
const portraits = import.meta.glob('../../../assets/melee/portraits/*.webp', { eager: true, import: 'default', query: '?url' });

const firstCards = import.meta.glob('../../../assets/melee/first-cards/*.png', { eager: true, import: 'default', query: '?url' });
const images = import.meta.glob('../../../assets/melee/repertoire/cards/*.png', { eager: true, import: 'default', query: '?url' });
const image = (name) => images[`../../../assets/melee/repertoire/cards/${name}.png`];
const supportIllustration = { oathEdge: 'stance', emberSet: 'heavy', shaftGuard: 'cut' };

// The roster uses the complete silhouette. At hand and HUD scale use the separate face drawing.
export const fighterPortrait = (id, view = 'icon') => {
  const suffix = view === 'full' ? '' : '-' + view;
  return portraits[`../../../assets/melee/portraits/${id}${suffix}.webp`];
};
export function cardIllustration(id, kind) {
  const draft = DRAFT_CARDS[kind] ?? FIGHTER_DRAFT_CARDS[kind] ?? CONCEPT_CARDS[kind] ?? CARD_DEFS[kind];
  const source = draft?.strike ? 'heavy' : draft?.role === 'mod' ? 'stance' : { point: 'assist', row: 'wide', cross: 'cut' }[draft?.shape];
  const support = supportIllustration[kind] ?? source;
  return firstCards[`../../../assets/melee/first-cards/${id}-${kind}.png`] ?? image(`${id}-${kind}`) ?? image(`${id}-${support ?? 'stance'}`);
}
