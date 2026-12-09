import { describe, expect, it } from 'vitest';
import { createFrame, createFx, hex } from '../../src/vendor/pixelfx/core/index.js';
import { ossuarySealImpact, ossuarySealPreparation } from '../../src/melee/stage/ossuary-seal-fx.js';
import { daggerEdge, forgeContact, shadowSkid, shieldFooting, shieldGuard } from '../../src/melee/stage/technique-fx.js';

describe('technique effects follow world anchors', () => {
  it.each([
    ['shield face', shieldGuard, { x: 166, y: 136, drive: true }],
    ['planted boots', shieldFooting, { x: 160, y: 222 }],
    ['enemy body', daggerEdge, { x: 346, y: 146, direction: 1, strong: true }],
    ['shadow at the feet', shadowSkid, { x: 194, y: 221 }],
  ])('renders next to the %s at playfield scale', (_label, effect, args) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, args);
    fx.update(0.12);
    fx.draw(frame);
    const pixels = [];
    for (const [i, color] of frame.color.entries()) {
      if (color) pixels.push([i % frame.w, Math.floor(i / frame.w)]);
    }
    expect(pixels.length).toBeGreaterThan(15);
    expect(pixels.every(([x, y]) => Math.abs(x - args.x) < 68 && Math.abs(y - args.y) < 32)).toBe(true);
  });
});

it('separates a low axe fracture from a raking strike at the same weapon contact', () => {
  const origin = { x: 240, y: 187 };
  const read = (mode) => {
    const frame = createFrame(480, 270);
    const fx = createFx(forgeContact, { ...origin, mode });
    fx.update(.092);
    fx.draw(frame);
    return Array.from(frame.color, (color, i) => color ? [i % frame.w, Math.floor(i / frame.w)] : null).filter(Boolean);
  };
  const crush = read('crush');
  const rip = read('rip');
  expect(crush.some(([x]) => x < origin.x - 10)).toBe(true);
  expect(crush.every(([, y]) => y >= origin.y - 2)).toBe(true);
  expect(rip.some(([, y]) => y <= origin.y - 17)).toBe(true);
  expect(rip.every(([x]) => x >= origin.x)).toBe(true);
});

it('locks the light along the shield face and clears before its pose changes', () => {
  const x = 185, y = 205;
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, { x, y });
    instance.update(age);
    instance.draw(frame);
    return Array.from(frame.color.entries()).filter(([, color]) => color);
  };
  const lead = draw(ossuarySealPreparation, .02);
  const peak = draw(ossuarySealImpact, .02);
  const tail = draw(ossuarySealImpact, .105);
  const hot = hex('#fff3d8') >>> 0;
  expect(peak).toContainEqual([y * 480 + x, hot]);
  expect(lead.some(([, color]) => color === hot)).toBe(false);
  expect(peak.every(([index]) => Math.abs(index % 480 - x) <= 11)).toBe(true);
  expect(peak.length).toBeGreaterThan(lead.length);
  expect(tail.length).toBeGreaterThan(0);
  expect(tail.length).toBeLessThan(lead.length);
  expect(draw(ossuarySealImpact, .12)).toHaveLength(0);
});
