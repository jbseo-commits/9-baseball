import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/ines-twin-scars/twin-scars.json' with { type: 'json' };

export const {
  lead: twinScarsLead,
  preparation: twinScarsWindup,
  impact: twinScars,
} = authoredEffect(art, true);
