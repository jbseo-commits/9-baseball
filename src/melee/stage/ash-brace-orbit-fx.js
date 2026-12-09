import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/karna-ash-brace-orbit/ash-brace-orbit.json' with { type: 'json' };

export const {
  lead: ashBraceOrbitLeadSeconds,
  preparation: ashBraceOrbitPreparation,
  impact: ashBraceOrbitImpact,
} = authoredEffect(art);
