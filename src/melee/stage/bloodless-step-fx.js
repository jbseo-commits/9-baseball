import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/hero-bloodless-step/bloodless-step.json' with { type: 'json' };

export const {
  lead: bloodlessStepLead,
  preparation: bloodlessStepPreparation,
  impact: bloodlessStepImpact,
} = authoredEffect(art);
