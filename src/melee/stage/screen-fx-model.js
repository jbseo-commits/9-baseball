// Pure screen-space impact & atmosphere effect model:
// readability-safe flash ceiling, bounded multi-hit camera shake, hit-stop
// focus vignette, low-HP hurt ramp, and parry rim-light pulse.
// No Pixi dependencies so every curve is deterministic and unit-tested.

export const FLASH_CAP = Object.freeze({ normal: 0.28, reduced: 0.12 });
export const SHAKE_CAP = Object.freeze({ normal: 12, reduced: 4 });
export const BASE_VIGNETTE = 0.7;
import { lowHpPulse } from './arena-atmosphere-model.js';
export const HITSTOP_VIGNETTE = 0.8;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function softCap(value, cap) {
  if (cap <= 0) return 0;
  const abs = Math.abs(value);
  if (abs <= cap * 0.75) return value;
  const excess = (abs - cap * 0.75) / (cap * 0.25);
  return Math.sign(value) * (cap * 0.75 + cap * 0.25 * Math.tanh(excess));
}

/**
 * Aggregate active screen flashes with quadratic ease-out and a strict
 * readability ceiling so overlapping multi-shot parries never strobe.
 */
export function composeFlash(flashes, now, reducedMotion = false) {
  let peak = 0;
  let color = 0xffffff;
  for (const f of flashes) {
    if (!f || f.dur <= 0) continue;
    const age = now - f.t0;
    if (age < 0 || age >= f.dur) continue;
    const u = clamp01(age / f.dur);
    const v = f.alpha * (1 - u) ** 2;
    if (v > peak) {
      peak = v;
      color = f.color ?? 0xffffff;
    }
  }
  const cap = reducedMotion ? FLASH_CAP.reduced : FLASH_CAP.normal;
  return { alpha: Math.min(cap, peak), color };
}

/**
 * Aggregate active directional shakes and softly bound stacked amplitudes
 * so individual blows keep crisp weight while rapid volleys remain legible.
 */
export function composeShake(shakes, now, { hitFeel = false, reducedMotion = false } = {}) {
  let sx = 0;
  let sy = 0;
  const scale = reducedMotion ? 0.35 : 1;
  for (const s of shakes) {
    if (!s || s.dur <= 0) continue;
    const age = now - s.t0;
    if (age < 0 || age >= s.dur) continue;
    const u = clamp01(age / s.dur);
    const a = s.amp * scale * (1 - u) ** 2;
    const ph = age * 60;
    const push = hitFeel && !reducedMotion ? 1.05 * Math.max(0, 1 - u * 3) : 0;
    sx += a * (Math.sin(ph * 1.7 + (s.seed ?? 0)) * 0.7 + (s.dir || 0) * (push + 0.5 * Math.cos(ph * 0.9)));
    sy += a * Math.sin(ph * 2.3 + (s.seed ?? 0) * 2) * 0.6;
  }
  const cap = reducedMotion ? SHAKE_CAP.reduced : SHAKE_CAP.normal;
  return { sx: softCap(sx, cap), sy: softCap(sy, cap) };
}

/**
 * Subtle gold/teal rim-vignette pulse triggered by a parry or precise parry.
 * Stays well below full-screen blinding thresholds.
 */
export function parryPulseAlpha(pulse, now, reducedMotion = false) {
  if (!pulse) return { alpha: 0, color: 0xffe094, active: false };
  const dur = pulse.precise ? 0.32 : 0.24;
  const age = now - pulse.t0;
  if (age < 0 || age >= dur) return { alpha: 0, color: pulse.precise ? 0xffe094 : 0x7ef2df, active: false };
  const u = clamp01(age / dur);
  const env = u < 0.16 ? u / 0.16 : (1 - (u - 0.16) / 0.84) ** 1.7;
  const peak = reducedMotion ? 0.08 : pulse.precise ? 0.24 : 0.16;
  return {
    alpha: peak * env,
    color: pulse.precise ? 0xffe094 : 0x7ef2df,
    active: true,
  };
}

/**
 * Compute smoothly interpolated base, hurt and parry vignette opacities.
 */
export function vignetteOverlay({
  hpRatio = 1,
  hitstop = false,
  parryPulse = null,
  hurtPulse = null,
  now = 0,
  dt = 1 / 60,
  baseRest = BASE_VIGNETTE,
  prev = { base: BASE_VIGNETTE, hurt: 0 },
  reducedMotion = false,
} = {}) {
  const step = Math.min(1, Math.max(0, dt) * 12);
  const hitTarget = Math.min(0.88, baseRest + (reducedMotion ? 0.03 : 0.10));
  const baseTarget = hitstop ? hitTarget : baseRest;
  const base = prev.base + (baseTarget - prev.base) * step;

  const lowHp = lowHpPulse(hpRatio, now, reducedMotion);
  let hurtTarget = lowHp * 0.40;
  if (hurtPulse) {
    const age = now - hurtPulse.t0;
    if (age >= 0 && age < 0.26) {
      const env = (1 - age / 0.26) ** 1.8;
      hurtTarget = Math.min(0.46, hurtTarget + (reducedMotion ? 0.06 : 0.16) * env);
    }
  }
  const hurt = prev.hurt + (hurtTarget - prev.hurt) * step;
  const parry = parryPulseAlpha(parryPulse, now, reducedMotion);
  return { base, hurt, parry };
}
