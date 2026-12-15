// Camera snap trial (가안, 2026-12-15): in the Chrono Seoul trailers the camera jumps in on the contact frame of a
// big blow and lets go once the hold ends (Mini Trailer 42.13: the backdrop jumps 78px in one frame). The trial does
// that only on 강반격 and 정밀 패링; every other beat keeps the existing zoom punch.

/** Zoom on top of the battle view at full snap. */
export const SNAP_ZOOM = 1.25;
/** Share of the way the view centre moves toward the contact point at full snap. */
export const SNAP_FOCUS = 0.5;
/** Seconds to reach full snap: two frames at 60fps, a jump rather than a glide. */
export const SNAP_IN = 2 / 60;
/** Seconds to let go once the hold is over. */
export const SNAP_OUT = 0.25;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const inOutCubic = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);

/**
 * Snap at t seconds after contact. `s` 0..1 is how far in the camera is; it jumps in over SNAP_IN, holds until the
 * hit-stop (`hold`) ends, then eases out over SNAP_OUT. `from` is the snap already on screen when a new one lands, so
 * a second snap starts where the first one is instead of dropping back. `u` 0..1 is how far the jump in has got.
 */
export function snapCurve(t, hold = 0, from = 0) {
  if (t <= 0) return { s: from, u: 0 };
  if (t < SNAP_IN) {
    const u = t / SNAP_IN;
    const e = 1 - (1 - u) ** 2;
    return { s: from + (1 - from) * e, u: e };
  }
  const end = Math.max(SNAP_IN, hold);
  if (t < end) return { s: 1, u: 1 };
  return { s: 1 - inOutCubic(clamp01((t - end) / SNAP_OUT)), u: 1 };
}

/** True once a snap that started t seconds ago with this hold has fully let go. */
export const snapDone = (t, hold = 0) => t >= Math.max(SNAP_IN, hold) + SNAP_OUT;

/** Zoom factor for snap amount s. */
export const snapZoom = (s) => 1 + (SNAP_ZOOM - 1) * s;

/** The view centre {x, y} moved toward the contact point p by snap amount s. */
export function snapFocus(c, p, s) {
  const k = SNAP_FOCUS * s;
  return { x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k };
}
