// Pure model for arena-specific atmosphere, weather, ember emitters, and vignette
// color grading across the six melee backdrops (gate, kiln, high, grave, ash, camp).
// No Pixi dependencies so every preset is deterministic and unit-tested.

import { BACKDROP_FX, BACKDROP_LIGHTS } from './ambient-model.js';
import { VALUE_MASS } from './value-mass-model.js';

/**
 * Per-arena atmospheric profile inspired by dense, living pixel stages:
 * - precipitation: 'rain' | 'drizzle' | 'soot' | 'gust' | 'ashfall' | 'sparks'
 * - color: hex pigment for airborne streaks/motes
 * - alpha: [far, mid, near] opacity tiers
 * - slant: horizontal drift ratio per vertical step (negative drifts left)
 * - splashes: whether falling streaks kick up floor splashes
 * - rising: whether particles drift upward from heat/wind
 * - vignetteColor: dark edge tint matched to the arena's value-mass frame
 * - vignetteAlpha: resting edge framing weight
 * - emberColor: hex tint for flame/brazier sparks
 * - emberRate: spawn probability per active tick
 * - burstDecalAmp: floor-scar intensity left when a ground burst erupts
 */
export const ARENA_ATMOSPHERE = Object.freeze({
  gate: Object.freeze({
    precipitation: 'rain',
    color: 0x9fc4d0,
    alpha: Object.freeze([0.16, 0.30, 0.42]),
    speed: Object.freeze([150, 230, 330]),
    len: Object.freeze([3, 5, 9]),
    slant: -0.18,
    splashes: true,
    rising: false,
    count: 120,
    vignetteColor: VALUE_MASS.gate.frame,
    vignetteAlpha: 0.72,
    emberColor: 0xffb04a,
    emberRate: 0.35,
    burstDecalAmp: 3.2,
    rimBoost: 0.08,
    rimTint: 0xa8d4e8,
    silhouetteGlow: 0.05,
  }),
  kiln: Object.freeze({
    precipitation: 'soot',
    color: 0xffa85e,
    alpha: Object.freeze([0.18, 0.34, 0.46]),
    speed: Object.freeze([24, 38, 56]),
    len: Object.freeze([1, 2, 2]),
    slant: -0.32,
    splashes: false,
    rising: true,
    count: 68,
    vignetteColor: VALUE_MASS.kiln.frame,
    vignetteAlpha: 0.76,
    emberColor: 0xff8c36,
    emberRate: 0.62,
    burstDecalAmp: 3.8,
    rimBoost: 0.12,
    rimTint: 0xffb978,
    silhouetteGlow: 0.08,
  }),
  high: Object.freeze({
    precipitation: 'gust',
    color: 0xdcc4d4,
    alpha: Object.freeze([0.14, 0.24, 0.34]),
    speed: Object.freeze([90, 140, 210]),
    len: Object.freeze([4, 7, 11]),
    slant: -0.58,
    splashes: false,
    rising: false,
    count: 72,
    vignetteColor: VALUE_MASS.high.frame,
    vignetteAlpha: 0.66,
    emberColor: 0xffc670,
    emberRate: 0.40,
    burstDecalAmp: 3.0,
    rimBoost: 0.04,
    rimTint: 0xf0c9d8,
    silhouetteGlow: 0.03,
  }),
  grave: Object.freeze({
    precipitation: 'drizzle',
    color: 0xb0c8d2,
    alpha: Object.freeze([0.12, 0.22, 0.30]),
    speed: Object.freeze([85, 130, 185]),
    len: Object.freeze([2, 4, 6]),
    slant: -0.10,
    splashes: true,
    rising: false,
    count: 76,
    vignetteColor: VALUE_MASS.grave.frame,
    vignetteAlpha: 0.74,
    emberColor: 0xffe29c,
    emberRate: 0.20,
    burstDecalAmp: 2.8,
    rimBoost: 0.16,
    rimTint: 0xb9d6e6,
    silhouetteGlow: 0.10,
  }),
  ash: Object.freeze({
    precipitation: 'ashfall',
    color: 0xe69878,
    alpha: Object.freeze([0.20, 0.32, 0.44]),
    speed: Object.freeze([20, 32, 46]),
    len: Object.freeze([1, 2, 2]),
    slant: -0.40,
    splashes: false,
    rising: true,
    count: 84,
    vignetteColor: VALUE_MASS.ash.frame,
    vignetteAlpha: 0.78,
    emberColor: 0xff6e42,
    emberRate: 0.56,
    burstDecalAmp: 3.6,
    rimBoost: 0.14,
    rimTint: 0xffb48a,
    silhouetteGlow: 0.09,
  }),
  camp: Object.freeze({
    precipitation: 'sparks',
    color: 0xffd286,
    alpha: Object.freeze([0.16, 0.28, 0.40]),
    speed: Object.freeze([16, 26, 38]),
    len: Object.freeze([1, 1, 2]),
    slant: 0.14,
    splashes: false,
    rising: true,
    count: 42,
    vignetteColor: VALUE_MASS.camp.frame,
    vignetteAlpha: 0.68,
    emberColor: 0xffb858,
    emberRate: 0.45,
    burstDecalAmp: 2.6,
    rimBoost: 0.04,
    rimTint: 0xffdca2,
    silhouetteGlow: 0.03,
  }),
});

export function atmosphereFor(backdropKey) {
  return ARENA_ATMOSPHERE[backdropKey] ?? ARENA_ATMOSPHERE.gate;
}

/**
 * Derive exact flame/ember emitter positions from the arena's authored
 * backdrop FX and light definitions so sparks never float in empty air.
 */
export function emittersFor(backdropKey) {
  const fx = BACKDROP_FX[backdropKey] ?? BACKDROP_FX.gate;
  if (fx.flames?.length) {
    return fx.flames.map((f) => [f.x, f.y]);
  }
  const lights = BACKDROP_LIGHTS[backdropKey] ?? BACKDROP_LIGHTS.gate;
  return lights.map((l) => [l.x, l.y]);
}

/**
 * Slow, eerie low-HP pulse factor (0..1) for dark-fantasy tension.
 * Silent above 35% HP and steady (non-pulsing) under reducedMotion.
 */
export function lowHpPulse(hpRatio, now, reducedMotion = false) {
  const clamped = Math.max(0, Math.min(1, hpRatio));
  if (clamped >= 0.35) return 0;
  const severity = (0.35 - clamped) / 0.35;
  if (reducedMotion) return severity * 0.55;
  // ~1.05 Hz double-beat calm tension curve, no strobe
  const beat = 0.5 + 0.5 * Math.sin(now * 6.6);
  return severity * (0.45 + 0.55 * beat ** 2);
}

/**
 * Spawn descriptor for one atmospheric particle inside the 480x270 stage.
 */
export function makeParticle(atm, i, scatter = false, rand = Math.random, W = 480, H = 270) {
  const tier = i % 4 === 0 ? 2 : i % 3 === 0 ? 0 : 1;
  const y = scatter
    ? rand() * H
    : atm.rising
      ? H + 6 + rand() * 30
      : -10 - rand() * 40;
  return {
    x: rand() * (W + 60) - 30,
    y,
    v: atm.speed[tier],
    len: atm.len[tier],
    near: tier === 2,
    tier,
    ground: tier === 0 ? 130 + rand() * 30 : 160 + rand() * 105,
    phase: rand() * Math.PI * 2,
  };
}

/**
 * Restrained rim-light parameters for fighter silhouette separation in dark
 * arenas (value separation without neon halos).
 */
export function silhouetteRim(backdropKey, planMix = 0) {
  const atm = atmosphereFor(backdropKey);
  const mix = Math.max(0, Math.min(1, planMix));
  return {
    alpha: Math.min(0.68, 0.30 + atm.rimBoost + 0.24 * mix),
    ambientFloor: 0.15 + atm.silhouetteGlow,
    tint: atm.rimTint,
  };
}
