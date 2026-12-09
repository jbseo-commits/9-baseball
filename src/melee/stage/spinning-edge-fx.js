import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/liv-spinning-edge/spinning-edge.json' with { type: 'json' };

export const {
  lead: spinningEdgeLeadSeconds,
  preparation: spinningEdgePreparation,
  impact: spinningEdgeImpact,
} = authoredEffect(art);
