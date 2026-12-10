import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/sera-open-gate-pursuit/open-gate-pursuit.json' with { type: 'json' };

export const {
  lead: openGatePursuitLead,
  preparation: openGatePursuitPreparation,
  impact: openGatePursuitImpact,
} = authoredEffect(art);
