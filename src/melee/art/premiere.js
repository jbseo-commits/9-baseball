import { handImage } from './hand.js';

const images = import.meta.glob('../../../assets/melee/premiere/*.png', { eager: true, import: 'default', query: '?url' });
const image = (name) => images[`../../../assets/melee/premiere/${name}.png`];

export const fighterPortrait = (id) => image(`${id}-portrait`);
export const cardIllustration = (id, kind) => image(`${id}-${kind}`) ?? handImage('card', kind);
