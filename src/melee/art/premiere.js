import { handImage } from './hand.js';

const images = import.meta.glob('../../../assets/melee/premiere/*.png', { eager: true, import: 'default', query: '?url' });
const image = (name) => images[`../../../assets/melee/premiere/${name}.png`];
const supportIllustration = { oathEdge: 'stance', emberSet: 'heavy', shaftGuard: 'cut' };

export const fighterPortrait = (id) => image(`${id}-portrait`);
export function cardIllustration(id, kind) {
  const support = supportIllustration[kind];
  return image(`${id}-${kind}`) ?? (support ? image(`${id}-${support}`) ?? handImage('card', support) : handImage('card', kind));
}
