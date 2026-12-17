import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HEAD_ZONE_INDEX, aimDashClear, aimPathVisual } from '../../src/melee/stage/hud-readability-model.js';

const meleeCss = readFileSync(new URL('../../src/melee/ui/melee.css', import.meta.url), 'utf8');
const intentCss = readFileSync(new URL('../../src/melee/ui/intent-lane.css', import.meta.url), 'utf8');

describe('HUD layer separation and warning trajectory readability', () => {
  it('keeps a wider protective clearance halo around the head/face zone than limb zones', () => {
    const zones = [
      { x: 100, y: 120 },
      { x: 140, y: 120 }, // head zone (index 1)
      { x: 180, y: 120 },
    ];
    expect(HEAD_ZONE_INDEX).toBe(1);
    // 10px away from head is still blocked; 10px away from a limb zone is clear
    expect(aimDashClear({ x: 150, y: 120 }, zones, 1)).toBe(false);
    expect(aimDashClear({ x: 110, y: 120 }, zones, 1)).toBe(true);
    // Open air well outside sockets is clear
    expect(aimDashClear({ x: 240, y: 120 }, zones, 1)).toBe(true);
  });

  it('gives primary unanswered threats stronger contrast than secondary or answered trajectories', () => {
    const primaryRed = aimPathVisual({ active: true, answered: false, red: true });
    const secondary = aimPathVisual({ active: false, answered: false, red: false });
    const answered = aimPathVisual({ active: false, answered: true, red: false });
    expect(primaryRed.strength).toBe(1);
    expect(primaryRed.glowAlpha).toBeGreaterThan(0);
    expect(secondary.strength).toBeLessThan(primaryRed.strength);
    expect(answered.strength).toBeLessThan(secondary.strength);
    expect(secondary.glowAlpha).toBe(0);
  });

  it('defines a monotonic CSS z-index token stack for stage and HUD layers', () => {
    const tokens = ['--z-stage', '--z-hud-frame', '--z-hud-markers', '--z-hud-labels', '--z-hud-ghost', '--z-hud-modal'];
    const values = tokens.map((name) => {
      const m = meleeCss.match(new RegExp(`${name}:\\s*(\\d+)`));
      expect(m, name).not.toBeNull();
      return Number(m[1]);
    });
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
    expect(meleeCss).toContain('z-index: var(--z-stage)');
    expect(meleeCss).toContain('z-index: var(--z-hud-frame)');
  });

  it('recedes enemy overhead intent during active combat playback and strengthens intent contrast', () => {
    expect(meleeCss).toContain('.melee-root.is-playing:not(.is-gate-practice) .melee-overhead');
    expect(intentCss).toContain('text-shadow: 0 1px 0 #000');
  });

  it('guards portrait hand, details and stage clearance with safe-area-inset and dvh', () => {
    expect(meleeCss).toContain('left: max(9px, env(safe-area-inset-left)); right: max(9px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom));');
    expect(meleeCss).toContain('left: max(24px, env(safe-area-inset-left)); right: max(24px, env(safe-area-inset-right));');
    expect(meleeCss).toContain('--hand-clearance: min(24dvh, calc(100dvh - 56.25vw - 300px + env(safe-area-inset-bottom)));');
    expect(meleeCss).toContain('--hand-clearance: min(24dvh, calc(100dvh - 56.25vw - 256px + env(safe-area-inset-bottom)));');
  });

  it('adds a subtle pop-in on OverheadIntent without clashing with transform positioning', () => {
    expect(meleeCss).toContain('@keyframes melee-overhead-pop');
    expect(meleeCss).toContain('animation: melee-overhead-pop .18s');
    expect(meleeCss).toContain('.melee-root .melee-overhead, .melee-overhead .melee-intent-float');
  });
});
