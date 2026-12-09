import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/hero-red-wedge/red-wedge.json' with { type: 'json' };

export const {
  lead: redWedgeLead,
  preparation: redWedgePreparation,
  impact: redWedgeImpact,
} = authoredEffect(art);
