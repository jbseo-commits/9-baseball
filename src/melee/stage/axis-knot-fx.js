import { authoredEffect } from './authored-effect.js';
import art from '../../../assets/melee/effects-v2/liv-axis-knot/axis-knot.json' with { type: 'json' };

export const {
  lead: axisKnotLead,
  preparation: axisKnotPreparation,
  impact: axisKnotImpact,
} = authoredEffect(art);
