import { CARD_DEFS } from '../engine/content.js';
import { CONCEPT_CARDS } from '../engine/deck-concepts.js';
import { DRAFT_CARDS, FIGHTER_DRAFT_CARDS } from '../engine/draft-cards.js';
import plates from '../../../assets/melee/hand-painted/manifest.json';
import starters from '../../../assets/melee/first-cards/manifest.json';
import basics from '../../../assets/melee/repertoire/cards/scenes.json';
const portraits = import.meta.glob('../../../assets/melee/portraits/*.webp', { eager: true, import: 'default', query: '?url' });

const paintings = import.meta.glob('../../../assets/melee/hand-painted/*.png', { eager: true, import: 'default', query: '?url' });
const firstCards = import.meta.glob('../../../assets/melee/first-cards/*.png', { eager: true, import: 'default', query: '?url' });
const images = import.meta.glob('../../../assets/melee/repertoire/cards/*.png', { eager: true, import: 'default', query: '?url' });
const image = (name) => images[`../../../assets/melee/repertoire/cards/${name}.png`];
const supportIllustration = { oathEdge: 'stance', emberSet: 'heavy', shaftGuard: 'cut' };

// The roster uses the complete silhouette. At hand and HUD scale use the separate face drawing.
export const fighterPortrait = (id, view = 'icon') => {
  const suffix = view === 'full' ? '' : '-' + view;
  return portraits[`../../../assets/melee/portraits/${id}${suffix}.webp`];
};
/** 지시 단추의 자세 그림(108×108 도트). 무기가 위쪽에 있어 아래를 가려도 뜻이 남는 두 자세다. 맡기는 지시에는 자세가 없다. */
export const orderPose = (id, order) => image(`${id}-${{ hold: id === 'liv' ? 'assist' : 'precise', press: 'heavy' }[order]}`);
// Full-bleed 128 × 96 scenes. A mastery replaces its follow-up
// only while actually selected. Other fighters keep their own repertoire.
const scene = key => paintings[`../../../assets/melee/hand-painted/${key}.png`];
export function paintedCard(id, kind, mode) {
  if (id !== 'hero' && id !== 'liv') return;
  const key = id + '-' + kind;
  const mastery = mode ? scene(key + '-' + mode) : undefined;
  return mastery ?? scene(key) ?? scene('shared-' + kind)
    ?? firstCards[`../../../assets/melee/first-cards/${key}.png`]
    ?? image(key + '-scene');
}

// These paintings already show her. A second figure in front would be the same person twice.
const FIGURES = new Set(['hero-heroFocus', 'hero-heroLunge', 'hero-ironPoint', 'hero-ironSet', 'hero-oathEdge',
  'hero-heroMoon', 'hero-heroLock', 'liv-livPetal', 'hero-heroShade', 'liv-livStorm', 'liv-livStake', 'liv-livCoil', 'liv-hookReap', 'liv-livBleed', ...Object.keys(basics.cards)]);
export const showsFighter = (id, kind, mode) => !mode && FIGURES.has(id + '-' + kind);

// A hand on a sideways phone shows less than half the height of a plate. Each card names the band to keep.
const LOOKS = new Map([...Object.values(plates.cards), ...Object.values(starters.cards), ...Object.values(basics.cards)]
  .map(card => [card.file, card.look]));
export function cardLook(id, kind, mode) {
  const look = [`${id}-${kind}-${mode}.png`, `${id}-${kind}.png`, `shared-${kind}.png`, `${id}-${kind}-scene.png`]
    .map(file => LOOKS.get(file)).find(value => value !== undefined);
  return look === undefined ? undefined : { '--look': look + '%' };
}

export function cardIllustration(id, kind, mode) {
  const painted = paintedCard(id, kind, mode);
  if (painted) return painted;
  const draft = DRAFT_CARDS[kind] ?? FIGHTER_DRAFT_CARDS[kind] ?? CONCEPT_CARDS[kind] ?? CARD_DEFS[kind];
  const source = draft?.strike ? 'heavy' : draft?.role === 'mod' ? 'stance' : { point: 'assist', row: 'wide', cross: 'cut' }[draft?.shape];
  const support = supportIllustration[kind] ?? source;
  return image(`${id}-${kind}`) ?? image(`${id}-${support ?? 'stance'}`);
}
