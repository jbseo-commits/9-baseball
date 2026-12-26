// Explicit Z-order constants and depth-separation helpers for the melee stage.
// Every container (root, world, screen) uses sortableChildren with these monotonic
// layer values so ground seals, crouching hit poses, erupting bursts, projectiles,
// aim guides and screen overlays keep a deterministic stacking order.

export const ROOT_LAYER = Object.freeze({
  PARALLAX_FAR: 10,
  PARALLAX_MID: 20,
  PARALLAX_ATMOS: 30,
  PLAN_WASH: 40,
  ACTION_SHADE: 42,
  STRIKE_BACK: 45,
  ACTION_BACK: 47,
  WORLD: 50,
  PARALLAX_FRONT: 60,
  SUNSET_FRAME: 65,
  DEPTH_NEAR: 70,
  ACTION_FRONT: 75,
  SCREEN: 80,
  CLIP: 90,
});

export const WORLD_LAYER = Object.freeze({
  REFLECTIONS: 10,
  POOLS: 14,
  FIELD_BACK: 15,
  LIFE_FLOOR: 16,
  STONE: 17,
  BATTLE_LIGHT_BACK: 18,
  SHADOWS: 20,
  GROUND_SEAL: 25,
  FX_BACK: 30,
  FX_BACK_LIGHT: 31,
  RULE_BACK: 33,
  RULE_BACK_LIGHT: 34,
  GHOST_BACK: 35,
  ENEMY: 40,
  GHOST_FRONT: 45,
  PROJECTILE_BEHIND: 48,
  HERO: 50,
  SHADES: 50.5,
  RULE_FRONT: 51,
  RULE_FRONT_LIGHT: 51.5,
  BATTLE_LIGHT_NEAR: 52,
  GROUND_BURST: 54,
  FX_FRONT: 60,
  FX_FRONT_LIGHT: 61,
  FIELD_NEAR: 62,
  PROJECTILE_FRONT: 65,
  AIM_GUIDE: 68,
  OVERLAY: 70,
  RAIN: 75,
  FOG_FRONT: 80,
  RELEASE_RING: 85,
});

export const SCREEN_LAYER = Object.freeze({
  DIM: 10,
  VIGNETTE: 20,
  HURT_VIGNETTE: 25,
  PARRY_VIGNETTE: 28,
  SCREEN_FX: 30,
  SCREEN_FX_LIGHT: 31,
  IMPACT_FX: 40,
  IMPACT_FX_LIGHT: 41,
  STRIKE_FRONT: 50,
  FLASH: 60,
});

/** Assign an explicit zIndex and attach a child to a sortable container. */
export function placeLayer(parent, child, zIndex) {
  if (!parent || !child) return child;
  parent.sortableChildren = true;
  child.zIndex = zIndex;
  if (child.parent !== parent) parent.addChild(child);
  return child;
}

/**
 * Resolve whether an airborne projectile belongs behind the hero silhouette
 * ('behind') or in front of it ('air'). Intercepted shots, ground attacks and
 * direct body hits stay in front so contact remains legible.
 */
export function resolveOrdnanceLayer({ intercept = false, ground = false, kind = '', rear = false } = {}) {
  return !intercept && !ground && kind !== 'hit' && rear ? 'behind' : 'air';
}

/**
 * Subtle camera-zoom depth separation between the background atmosphere and
 * foreground framing. Neutral at rest and under reduced motion.
 */
export function parallaxDepthShift(cam, restCam, reducedMotion = false) {
  if (reducedMotion || !cam || !restCam) return { atmosAlphaScale: 1, frontDepthPush: 0 };
  const dz = Math.max(0, (cam.z ?? 1) - (restCam.z ?? 1));
  if (dz <= 1e-4) return { atmosAlphaScale: 1, frontDepthPush: 0 };
  return {
    atmosAlphaScale: 1 + Math.min(0.16, dz * 0.48),
    frontDepthPush: Math.min(0.18, dz * 0.55),
  };
}
