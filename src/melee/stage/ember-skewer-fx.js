import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/karna-ember-skewer/ember-skewer.json' with { type: 'json' };

export const {
  lead: emberSkewerLead,
  preparation: emberSkewerPreparation,
  impact: emberSkewerImpact,
} = authoredEffect(art);
