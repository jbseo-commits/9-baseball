import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/sera-iron-gate/iron-gate.json' with { type: 'json' };

export const {
  lead: ironGateLeadSeconds,
  preparation: ironGatePreparation,
  impact: ironGateImpact,
} = authoredEffect(art);
