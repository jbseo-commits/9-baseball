import { describe, expect, it } from 'vitest';
import { createFrame, createFx, hex } from '../../src/vendor/pixelfx/core/index.js';
import { unbreakableBraceImpact, unbreakableBracePreparation } from '../../src/melee/stage/unbreakable-brace-fx.js';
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

it('splits the haft impact horizontally and lets the ash settle below it', () => {
  const origin = { x: 201, y: 196 };
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, origin);
    instance.update(age);
    instance.draw(frame);
    return Array.from(frame.color.entries()).filter(([, color]) => color);
  };
  const lead = draw(unbreakableBracePreparation, .02);
  const peak = draw(unbreakableBraceImpact, .02);
  const tail = draw(unbreakableBraceImpact, .13);
  const hot = hex('#fff4d7') >>> 0;
  expect(peak).toContainEqual([origin.y * 480 + origin.x, hot]);
  expect(lead.some(([, color]) => color === hot)).toBe(false);
  expect(peak.length).toBeGreaterThan(lead.length);
  expect(tail.length).toBeGreaterThan(0);
  expect(tail.length).toBeLessThan(lead.length);
  expect(tail.every(([index]) => Math.floor(index / 480) > origin.y)).toBe(true);
  expect(draw(unbreakableBraceImpact, .15)).toHaveLength(0);
});
