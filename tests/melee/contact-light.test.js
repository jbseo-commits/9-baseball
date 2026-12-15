import { describe, expect, it } from 'vitest';
import { contactShade, frameContact, shadows } from '../../src/melee/stage/contact-light.js';
import { STAGE_LIFE, keyTint } from '../../src/melee/stage/stage-life-model.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';

describe('contact framing and stage light', () => {
  it('uses distinct scene keys and shadows while keeping the base colours legible', () => {
    const tints = Object.entries(STAGE_LIFE).map(([name, p]) => {
      expect(shadows[name]).toBeDefined();
      const shade = keyTint(0xffffff, p.key, p.keyMix, 0x99);
      for (const shift of [0, 8, 16]) expect((shade >> shift) & 255).toBeGreaterThanOrEqual(215);
      return shade;
    });
    expect(new Set(tints).size).toBe(6);
  });
  it('keeps a soft shadow without painting a false contact under a flying enemy', async () => {
    const { art } = await loadEncounter('KITE-E01', 'high');
    const [l, t, r, b] = art.idleBounds;
    expect([art.idleWidth, art.idleHeight]).toEqual([r - l, b - t]);
    expect(contactShade(b).core).toBe(0);
    expect(contactShade(b).soft).toBeLessThan(contactShade().soft);
    expect(contactShade().core).toBeGreaterThan(.5);
  });
  it('fits a tall opponent and the planted foot without magnifying a smaller shot', () => {
    const b = { left: 75, right: 397, top: 38, bottom: 246 };
    const v = frameContact({ z: 1.4625, x: 155, y: 182 }, 1, b, 480, 270);
    expect(v.z).toBeLessThan(1.4625);
    expect(v.y - 135 / v.z).toBeCloseTo(b.top);
    expect(v.y + 135 / v.z).toBeCloseTo(b.bottom);
    expect(v.x + 240 / v.z).toBeGreaterThanOrEqual(b.right);
    const wide = { z: 1.08, x: 240, y: 142 };
    expect(frameContact(wide, 1, b, 480, 270)).toEqual(wide);
  });
});
