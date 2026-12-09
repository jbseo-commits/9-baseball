import { describe, expect, it } from 'vitest';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { daggerEdge, forgeContact, shadowSkid, shieldFooting, shieldGuard } from '../../src/melee/stage/technique-fx.js';
import { thornfieldSweepImpact, thornfieldSweepPreparation } from '../../src/melee/stage/thornfield-sweep-fx.js';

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

it('cuts downward into the glaive contact and leaves smaller, low fragments', () => {
  const origin = { x: 259, y: 222 };
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, origin);
    instance.update(age);
    instance.draw(frame);
    return frame;
  };
  const lead = draw(thornfieldSweepPreparation, .02);
  const peak = draw(thornfieldSweepImpact, .02);
  const tail = draw(thornfieldSweepImpact, .13);
  const count = ({ color }) => color.reduce((sum, value) => sum + Number(!!value), 0);
  expect(peak.color[origin.y * peak.w + origin.x]).toBeTruthy();
  expect(count(peak)).toBeGreaterThan(count(lead));
  expect(count(lead)).toBeGreaterThan(count(tail));
  expect(count(tail)).toBeGreaterThan(0);
  expect(count(draw(thornfieldSweepImpact, .15))).toBe(0);
  expect(peak.color.some((color, index) => color && Math.floor(index / peak.w) > origin.y + 7)).toBe(true);
});
