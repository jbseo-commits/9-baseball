import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/ines-footprint-veil/footprint-veil.json' with { type: 'json' };

export const {
  lead: footprintVeilLead,
  preparation: footprintVeilPreparation,
  impact: footprintVeilImpact,
} = authoredEffect(art);
