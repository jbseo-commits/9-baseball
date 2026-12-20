import { describe, expect, it, vi } from 'vitest';
import { Container } from 'pixi.js';
import {
  ROOT_LAYER, WORLD_LAYER, SCREEN_LAYER,
  placeLayer, resolveOrdnanceLayer, parallaxDepthShift,
} from '../../src/melee/stage/stage-layers.js';
import { EncounterEffects } from '../../src/melee/stage/encounter-effects.js';

describe('stage z-order and depth separation pipeline', () => {
  it('keeps ROOT_LAYER, WORLD_LAYER and SCREEN_LAYER strictly monotonic', () => {
    for (const table of [ROOT_LAYER, WORLD_LAYER, SCREEN_LAYER]) {
      const values = Object.values(table);
      for (let i = 1; i < values.length; i++) {
        expect(values[i]).toBeGreaterThan(values[i - 1]);
      }
    }
    expect(ROOT_LAYER.SUNSET_FRAME).toBeGreaterThan(ROOT_LAYER.WORLD);
    expect(ROOT_LAYER.SUNSET_FRAME).toBeLessThan(ROOT_LAYER.SCREEN);
    expect(WORLD_LAYER.FIELD_NEAR).toBeLessThan(WORLD_LAYER.AIM_GUIDE);
    expect(WORLD_LAYER.SHADOWS).toBeLessThan(WORLD_LAYER.GROUND_SEAL);
    expect(WORLD_LAYER.GROUND_SEAL).toBeLessThan(WORLD_LAYER.HERO);
    expect(WORLD_LAYER.PROJECTILE_BEHIND).toBeLessThan(WORLD_LAYER.HERO);
    expect(WORLD_LAYER.HERO).toBeLessThan(WORLD_LAYER.GROUND_BURST);
    expect(WORLD_LAYER.GROUND_BURST).toBeLessThan(WORLD_LAYER.PROJECTILE_FRONT);
    expect(WORLD_LAYER.PROJECTILE_FRONT).toBeLessThan(WORLD_LAYER.AIM_GUIDE);
    expect(WORLD_LAYER.AIM_GUIDE).toBeLessThan(WORLD_LAYER.OVERLAY);
  });

  it('enables sortableChildren and assigns deterministic zIndex via placeLayer', () => {
    const parent = new Container();
    const a = new Container();
    const b = new Container();
    placeLayer(parent, b, WORLD_LAYER.PROJECTILE_FRONT);
    placeLayer(parent, a, WORLD_LAYER.GROUND_SEAL);
    expect(parent.sortableChildren).toBe(true);
    expect(a.zIndex).toBe(WORLD_LAYER.GROUND_SEAL);
    expect(b.zIndex).toBe(WORLD_LAYER.PROJECTILE_FRONT);
    expect(a.zIndex).toBeLessThan(b.zIndex);
  });

  it('routes rear-ward non-hit shots behind the hero and keeps hits/ground/intercepts in front', () => {
    expect(resolveOrdnanceLayer({ rear: true, kind: 'parry' })).toBe('behind');
    expect(resolveOrdnanceLayer({ rear: true, kind: 'guard' })).toBe('behind');
    expect(resolveOrdnanceLayer({ rear: true, kind: 'hit' })).toBe('air');
    expect(resolveOrdnanceLayer({ rear: true, ground: true, kind: 'parry' })).toBe('air');
    expect(resolveOrdnanceLayer({ rear: true, intercept: true, kind: 'parry' })).toBe('air');
    expect(resolveOrdnanceLayer({ rear: false, kind: 'parry' })).toBe('air');
  });

  it('separates active ground burst shards onto burst layer rather than mixing them into air projectiles', () => {
    const stage = {
      script: true,
      reducedMotion: false,
      encounterAssets: { encounter: { id: 'NAIL-E03' } },
      hero: { x: 140, y: 210 },
      wardPoint: () => ({ x: 150, y: 170 }),
      wardRear: () => false,
      zonePoint: () => ({ x: 150, y: 170 }),
      archerPoint: () => ({ x: 310, y: 184 }),
      archer: { world: (x, y) => ({ x, y }) },
    };
    const effects = new EncounterEffects(stage);
    const groundRect = vi.spyOn(effects.ground, 'rect');
    const burstRect = vi.spyOn(effects.burstLayer, 'rect');
    const airRect = vi.spyOn(effects.air, 'rect');
    const pattern = { travel: 'stamp', zones: [4] };
    effects.mark({ pattern, dur: 0.3 }, 0);
    effects.burst({ dur: 0.22 }, 0.3);
    effects.draw(0.38);
    expect(groundRect).toHaveBeenCalled();
    expect(burstRect).toHaveBeenCalled();
    expect(airRect).not.toHaveBeenCalled();
  });

  it('computes neutral parallax depth shift at rest or under reducedMotion and bounded boost on zoom', () => {
    const rest = { z: 1.0, x: 240, y: 135 };
    expect(parallaxDepthShift(rest, rest, false)).toEqual({ atmosAlphaScale: 1, frontDepthPush: 0 });
    expect(parallaxDepthShift({ z: 1.3, x: 240, y: 135 }, rest, true)).toEqual({ atmosAlphaScale: 1, frontDepthPush: 0 });
    const zoomed = parallaxDepthShift({ z: 1.25, x: 240, y: 135 }, rest, false);
    expect(zoomed.atmosAlphaScale).toBeGreaterThan(1);
    expect(zoomed.atmosAlphaScale).toBeLessThanOrEqual(1.16);
    expect(zoomed.frontDepthPush).toBeGreaterThan(0);
    expect(zoomed.frontDepthPush).toBeLessThanOrEqual(0.18);
  });
});
