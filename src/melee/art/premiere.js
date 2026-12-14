import { CONCEPT_CARDS } from '../engine/deck-concepts.js';
import { DRAFT_CARDS, FIGHTER_DRAFT_CARDS } from '../engine/draft-cards.js';
import { handImage } from './hand.js';
const portraits = import.meta.glob('../../../assets/melee/portraits/*.webp', { eager: true, import: 'default', query: '?url' });

const images = import.meta.glob([
  '../../../assets/melee/premiere/*.png',
  '!../../../assets/melee/premiere/*-portrait.png',
], { eager: true, import: 'default', query: '?url' });
const image = (name) => images[`../../../assets/melee/premiere/${name}.png`];
const supportIllustration = { oathEdge: 'stance', emberSet: 'heavy', shaftGuard: 'cut' };

// The roster uses the complete silhouette. At hand and HUD scale use the separate face drawing.
export const fighterPortrait = (id, view = 'icon') => {
  const suffix = view === 'full' ? '' : '-' + view;
  return portraits[`../../../assets/melee/portraits/${id}${suffix}.webp`];
};
export function cardIllustration(id, kind) {
  const draft = DRAFT_CARDS[kind] ?? FIGHTER_DRAFT_CARDS[kind] ?? CONCEPT_CARDS[kind];
  const source = draft?.role === 'mod' ? 'stance' : { point: 'assist', row: 'wide', cross: 'cut' }[draft?.shape];
  const support = supportIllustration[kind] ?? source;
  return image(`${id}-${kind}`) ?? (support ? image(`${id}-${support}`) ?? handImage('card', support) : handImage('card', kind));
}
