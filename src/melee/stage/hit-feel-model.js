// Hit-feel trial (가안, 2026-12-15): measured against the Chrono Seoul trailers, ordinary blows there barely shake
// the frame and big moments swell a glow after the hold instead. So the trial halves every ordinary shake and keeps
// full shake only for the three big beats (강반격, 정밀 패링, 일섬), which also get a slow pixel bloom.

/** Ordinary shakes are scaled by this; big beats keep their amplitude. */
export const SHAKE_SMALL = 0.5;

/** Bloom timing in seconds: swell, then fade. Starts when the hit-stop ends. */
export const BLOOM_RISE = 0.15;
export const BLOOM_FALL = 0.35;

/** Look of each bloom tone: radius in internal px, peak light, colour as '#rrggbb'. */
export const BLOOM_TONES = {
  precise: { radius: 40, peak: 0.6, color: '#ffd98a' }, // 정밀 패링: gold, at the blade
  heavy: { radius: 46, peak: 0.55, color: '#fff0d8' }, // 강반격: warm white, on the archer
};

/** Light bands: the glow steps down in this many flat rings, a pixel light rather than a smooth blur. */
export const BLOOM_BANDS = 4;

/** Shake amplitude after the trial's tiering. */
export function tierShake(amp, big) {
  return big ? amp : amp * SHAKE_SMALL;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/**
 * Bloom envelope at t seconds after it starts: `level` 0..1 (light strength) and `scale` (radius factor).
 * Swells with an ease-out over `rise`, then fades with an ease-in over `fall`; the ring keeps growing a little as it fades.
 */
export function bloomCurve(t, rise = BLOOM_RISE, fall = BLOOM_FALL) {
  if (t <= 0) return { level: 0, scale: 0.6 };
  if (t < rise) {
    const u = t / rise;
    const e = 1 - (1 - u) ** 2;
    return { level: e, scale: 0.6 + 0.35 * e };
  }
  const u = clamp01((t - rise) / fall);
  return { level: (1 - u) ** 1.6, scale: 0.95 + 0.15 * u };
}

/** Light amount for a pixel at normalised distance d (0 centre .. 1 edge), stepped into BLOOM_BANDS flat rings. */
export function bloomBand(d, bands = BLOOM_BANDS) {
  if (d >= 1) return 0;
  const f = Math.ceil((1 - d) * bands) / bands;
  return f * f;
}
