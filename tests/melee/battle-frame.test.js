import { describe, expect, it } from 'vitest';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { battleFrame, reflectionRow } from '../../src/melee/stage/battle-frame.js';

describe('battle composition', () => {
  it.each([
    [915, 412, 46], [568, 320, 46], [1280, 720, 46], [1920, 1080, 46],
    [437, 844, 176.25], [320, 568, 132], [412, 743, 178.31], [480, 270, 0],
  ])('preserves all nine touch targets and covers the viewport at %i × %i', (width, height, hand) => {
    const { scale, x, y, screen } = battleFrame(width, height, hand);
    expect(scale).toBeCloseTo(Math.min(width / 480, (height - hand) / 270));
    expect(screen.x * scale + x).toBeLessThanOrEqual(0);
    expect(screen.y * scale + y).toBeLessThanOrEqual(0);
    expect((screen.x + screen.w) * scale + x).toBeGreaterThanOrEqual(width);
    expect((screen.y + screen.h) * scale + y).toBeGreaterThanOrEqual(height);
    const zones = Array.from({ length: 9 }, (_, i) => ({
      x: 120 + (i % 3) * 17, y: 115 + Math.floor(i / 3) * 19, rx: 7, ry: 9,
    }));
    const stage = Object.assign(Object.create(MeleeStage.prototype), {
      app: { screen: { width, height }, canvas: { getBoundingClientRect: () => ({
        left: -23, top: 11, width: width * .97, height: height * .97,
      }) } },
      root: { position: { x, y }, scale: { x: scale, y: scale } },
      world: { position: { x: -58, y: -36 }, scale: { x: 1.25, y: 1.25 } },
      heroZones: () => zones,
    });
    zones.forEach((point, index) => {
      const px = stage.toClient(point);
      expect(stage.zoneAt(Math.round(px.x), Math.round(px.y))).toBe(index);
    });
    expect(stage.zoneAt(width / 2, height - 4)).toBeNull();
  });

  it('clears the desktop hand while leaving the height and width of every pose unchanged', () => {
    for (const [width, height] of [[1280, 720], [1440, 900], [1024, 768], [1920, 1080], [2560, 1080]]) {
      const regular = battleFrame(width, height, 0);
      const board = battleFrame(width, height, 0, 480, 270, true);
      expect(board.scale).toBe(regular.scale);
      expect(board.y + 230 * board.scale).toBeLessThan(regular.y + (270 - 55) * board.scale);
      expect(board.screen.y * board.scale + board.y).toBeLessThanOrEqual(0);
      expect((board.screen.y + board.screen.h) * board.scale + board.y).toBeGreaterThanOrEqual(height);
    }
  });

  it('keeps the lower extension inside the painted rows and fades to the arena shade', () => {
    for (let y = 0; y <= 180; y++) {
      const { source, drift, opacity } = reflectionRow(y, 270);
      expect(source).toBe(269 - y);
      expect(Number.isInteger(drift)).toBe(true);
      expect(opacity).toBeGreaterThanOrEqual(reflectionRow(y + 1, 270).opacity);
    }
    expect(reflectionRow(180, 270).opacity).toBe(0);
  });
});
