import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/karna-unbreakable-brace/unbreakable-brace.json' with { type: 'json' };

export const {
  lead: unbreakableBraceLead,
  preparation: unbreakableBracePreparation,
  impact: unbreakableBraceImpact,
} = authoredEffect(art);
