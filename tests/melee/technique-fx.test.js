import { describe, expect, it } from 'vitest';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { daggerEdge, shadowSkid, shieldFooting, shieldGuard } from '../../src/melee/stage/technique-fx.js';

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
