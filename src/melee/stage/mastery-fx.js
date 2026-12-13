import { erasedDistanceFoot, erasedDistanceLeadSeconds, erasedDistancePreparation, erasedDistanceImpact } from './erased-distance-fx.js';
import { spinningEdgeLeadSeconds, spinningEdgePreparation, spinningEdgeImpact } from './spinning-edge-fx.js';
import { pitchBlackPierceLeadSeconds, pitchBlackPiercePreparation, pitchBlackPierceImpact } from './pitch-black-pierce-fx.js';
import { ashBraceOrbitLeadSeconds, ashBraceOrbitPreparation, ashBraceOrbitImpact } from './ash-brace-orbit-fx.js';
import { ironGateLeadSeconds, ironGatePreparation, ironGateImpact } from './iron-gate-fx.js';
import { twinScarsLead, twinScarsWindup, twinScars } from './twin-scars-fx.js';
import { thornfieldSweepLead, thornfieldSweepPreparation, thornfieldSweepImpact } from './thornfield-sweep-fx.js';
import { redWedgeLead, redWedgePreparation, redWedgeImpact } from './red-wedge-fx.js';
import { unbreakableBraceLead, unbreakableBracePreparation, unbreakableBraceImpact } from './unbreakable-brace-fx.js';
import { ossuarySealLead, ossuarySealPreparation, ossuarySealImpact } from './ossuary-seal-fx.js';
import { tornVeilLead, tornVeilPreparation, tornVeilImpact } from './torn-veil-fx.js';
import { whiteGapBulwarkLead, whiteGapBulwarkPreparation, whiteGapBulwarkImpact } from './white-gap-bulwark-fx.js';
import { openGatePursuitLead, openGatePursuitPreparation, openGatePursuitImpact } from './open-gate-pursuit-fx.js';
import { bloodlessStepLead, bloodlessStepPreparation, bloodlessStepImpact } from './bloodless-step-fx.js';
import { vigilLockdownLead, vigilLockdownPreparation, vigilLockdownImpact } from './vigil-lockdown-fx.js';
import { emberSkewerLead, emberSkewerPreparation, emberSkewerImpact } from './ember-skewer-fx.js';
import { hearthShatterLead, hearthShatterPreparation, hearthShatterImpact } from './hearth-shatter-fx.js';
import { footprintVeilLead, footprintVeilPreparation, footprintVeilImpact } from './footprint-veil-fx.js';
import { axisKnotLead, axisKnotPreparation, axisKnotImpact } from './axis-knot-fx.js';
import { brokenLatchLead, brokenLatchPreparation, brokenLatchImpact } from './broken-latch-fx.js';

// Authored contact effects for learned mastery variants, keyed `${kind}-${mode}` like the variant motions in
// actions-v2. The timeline cues `<fx>Lead` (the preparation cel, `lead` seconds before contact) and `<fx>` at the
// contact pose; the stage spawns both at that pose's contact socket. Add a variant here, not in timeline/stage.
export const MASTERY_FX = {
  'shadowStep-breach': { fx: 'erasedDistance', foot: erasedDistanceFoot, lead: erasedDistanceLeadSeconds, preparation: erasedDistancePreparation, impact: erasedDistanceImpact },
  'hookReap-rip': { fx: 'spinningEdge', lead: spinningEdgeLeadSeconds, preparation: spinningEdgePreparation, impact: spinningEdgeImpact },
  'ironPoint-rip': { fx: 'pitchBlackPierce', lead: pitchBlackPierceLeadSeconds, preparation: pitchBlackPiercePreparation, impact: pitchBlackPierceImpact },
  'haftBrace-tempo': { fx: 'ashBraceOrbit', lead: ashBraceOrbitLeadSeconds, preparation: ashBraceOrbitPreparation, impact: ashBraceOrbitImpact },
  'shieldRush-breach': { fx: 'ironGate', lead: ironGateLeadSeconds, preparation: ironGatePreparation, impact: ironGateImpact },
  'crossRiposte-retreat': { fx: 'twinScars', lead: twinScarsLead, preparation: twinScarsWindup, impact: twinScars },
  'hookReap-crush': { fx: 'thornfieldSweep', lead: thornfieldSweepLead, preparation: thornfieldSweepPreparation, impact: thornfieldSweepImpact },
  'scarfBreak-breach': { fx: 'redWedge', lead: redWedgeLead, preparation: redWedgePreparation, impact: redWedgeImpact },
  'haftBrace-guard': { fx: 'unbreakableBrace', lead: unbreakableBraceLead, preparation: unbreakableBracePreparation, impact: unbreakableBraceImpact },
  'shieldHold-guard': { fx: 'ossuarySeal', lead: ossuarySealLead, preparation: ossuarySealPreparation, impact: ossuarySealImpact },
  'crossRiposte-rip': { fx: 'tornVeil', lead: tornVeilLead, preparation: tornVeilPreparation, impact: tornVeilImpact },
  'shieldHold-tempo': { fx: 'whiteGapBulwark', lead: whiteGapBulwarkLead, preparation: whiteGapBulwarkPreparation, impact: whiteGapBulwarkImpact },
  'shieldRush-tempo': { fx: 'openGatePursuit', lead: openGatePursuitLead, preparation: openGatePursuitPreparation, impact: openGatePursuitImpact },
  'scarfBreak-tempo': { fx: 'bloodlessStep', lead: bloodlessStepLead, preparation: bloodlessStepPreparation, impact: bloodlessStepImpact },
  'ironPoint-crush': { fx: 'vigilLockdown', lead: vigilLockdownLead, preparation: vigilLockdownPreparation, impact: vigilLockdownImpact },
  'emberHew-rip': { fx: 'emberSkewer', lead: emberSkewerLead, preparation: emberSkewerPreparation, impact: emberSkewerImpact },
  'emberHew-crush': { fx: 'hearthShatter', lead: hearthShatterLead, preparation: hearthShatterPreparation, impact: hearthShatterImpact },
  'shadowStep-guard': { fx: 'footprintVeil', lead: footprintVeilLead, preparation: footprintVeilPreparation, impact: footprintVeilImpact },
  'hookBind-guard': { fx: 'axisKnot', lead: axisKnotLead, preparation: axisKnotPreparation, impact: axisKnotImpact },
  'hookBind-retreat': { fx: 'brokenLatch', lead: brokenLatchLead, preparation: brokenLatchPreparation, impact: brokenLatchImpact },
};

export const MASTERY_FX_CUES = new Map(Object.values(MASTERY_FX).flatMap(({ fx, preparation, impact }) => [
  [`${fx}Lead`, preparation],
  [fx, impact],
]));
