import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/hero-vigil-lockdown/vigil-lockdown.json' with { type: 'json' };

export const {
  lead: vigilLockdownLead,
  preparation: vigilLockdownPreparation,
  impact: vigilLockdownImpact,
} = authoredEffect(art);
