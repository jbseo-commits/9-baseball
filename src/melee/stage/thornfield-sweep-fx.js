import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/liv-thornfield-sweep/thornfield-sweep.json' with { type: 'json' };

export const {
  lead: thornfieldSweepLead,
  preparation: thornfieldSweepPreparation,
  impact: thornfieldSweepImpact,
} = authoredEffect(art);
