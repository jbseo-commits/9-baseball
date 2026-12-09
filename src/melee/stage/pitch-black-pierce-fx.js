import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/hero-pitch-black-pierce/pitch-black-pierce.json' with { type: 'json' };

export const {
  lead: pitchBlackPierceLeadSeconds,
  preparation: pitchBlackPiercePreparation,
  impact: pitchBlackPierceImpact,
} = authoredEffect(art);
