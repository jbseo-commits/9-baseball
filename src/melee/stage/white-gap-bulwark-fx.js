import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/sera-white-gap-bulwark/white-gap-bulwark.json' with { type: 'json' };

export const {
  lead: whiteGapBulwarkLead,
  preparation: whiteGapBulwarkPreparation,
  impact: whiteGapBulwarkImpact,
} = authoredEffect(art);
