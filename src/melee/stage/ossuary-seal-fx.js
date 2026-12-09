import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/sera-ossuary-seal/ossuary-seal.json' with { type: 'json' };

export const {
  lead: ossuarySealLead,
  preparation: ossuarySealPreparation,
  impact: ossuarySealImpact,
} = authoredEffect(art);
