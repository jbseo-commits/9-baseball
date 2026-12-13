import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/ines-erased-distance/erased-distance.json' with { type: 'json' };

export const erasedDistanceFoot = art.anchor;

export const {
  lead: erasedDistanceLeadSeconds,
  preparation: erasedDistancePreparation,
  impact: erasedDistanceImpact,
} = authoredEffect(art);
