import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/karna-hearth-shatter/hearth-shatter.json' with { type: 'json' };

export const {
  lead: hearthShatterLead,
  preparation: hearthShatterPreparation,
  impact: hearthShatterImpact,
} = authoredEffect(art);
