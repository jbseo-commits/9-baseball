import { describe, expect, it } from 'vitest';
import { GUIDE_MIN_WIDTH, placeGuide } from '../../src/melee/ui/guide-place.js';

// The gate lesson card must not hide the archer's head or the 3x3 over it (phone landscape, 780 wide).
const clear = (at, from, to) => at.left + at.width / 2 <= from || at.left - at.width / 2 >= to;

describe('gate lesson card placement', () => {
  it('sits between the fighters when they stand apart', () => {
    const at = placeGuide({ width: 780, hero: 210, enemy: 660, bubble: { left: 620, right: 700 } });
    expect(at.width).toBe(273);
    expect(clear(at, 0, 210 + 31)).toBe(true);
    expect(clear(at, 620 - 10, 780)).toBe(true);
  });

  it('narrows to fit the gap at middle range instead of covering the archer', () => {
    const at = placeGuide({ width: 780, hero: 210, enemy: 515, bubble: { left: 550, right: 680 } });
    expect(at.width).toBeGreaterThanOrEqual(GUIDE_MIN_WIDTH);
    expect(at.width).toBeLessThan(273);
    expect(clear(at, 0, 210 + 31)).toBe(true);
    expect(clear(at, 515 - 31, 780)).toBe(true);
  });

  it('moves past the intent bubble when the archer stands close', () => {
    const at = placeGuide({ width: 1280, hero: 250, enemy: 570, bubble: { left: 672, right: 885 } });
    expect(at.width).toBe(350);
    expect(at.left - at.width / 2).toBeGreaterThanOrEqual(885);
    expect(at.left + at.width / 2).toBeLessThanOrEqual(1280 - 12);
  });

  it('keeps clear of the badges on the hero\'s shoulder and arm, not just the head', () => {
    const at = placeGuide({ width: 780, hero: 210, heroReach: 250, enemy: 515, bubble: { left: 550, right: 680 } });
    expect(at.left - at.width / 2).toBeGreaterThanOrEqual(250 + 14);
    expect(clear(at, 515 - 31, 780)).toBe(true);
  });

  it('keeps the chest correction clear of Liv’s CONNECT badge on a small phone', () => {
    const at = placeGuide({ width: 658, hero: 160, heroReach: 212, enemy: 292, bubble: { left: 343, right: 460 } });
    expect(at.width).toBeGreaterThanOrEqual(168);
    expect(at.left - at.width / 2).toBeGreaterThanOrEqual(470);
  });

  it('leaves the stylesheet place when no stretch is wide enough', () => {
    expect(placeGuide({ width: 480, hero: 120, enemy: 260, bubble: { left: 280, right: 400 } })).toBeNull();
  });
});
