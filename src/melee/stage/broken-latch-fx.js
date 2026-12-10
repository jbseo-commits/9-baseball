import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/liv-broken-latch/broken-latch.json' with { type: 'json' };

export const {
  lead: brokenLatchLead,
  preparation: brokenLatchPreparation,
  impact: brokenLatchImpact,
} = authoredEffect(art);
