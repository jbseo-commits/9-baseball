import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/ines-torn-veil/torn-veil.json' with { type: 'json' };

export const {
  lead: tornVeilLead,
  preparation: tornVeilPreparation,
  impact: tornVeilImpact,
} = authoredEffect(art);
