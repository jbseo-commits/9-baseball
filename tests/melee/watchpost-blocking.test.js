import { expect, it } from 'vitest';
import { ARCHER_ART } from '../../src/melee/art/assets.js';
import { paintOpening, watchpostAt } from '../../src/melee/art/opening-story.js';

const sizes = [[320, 360], [390, 530], [568, 165], [844, 256], [1280, 490]];
const loose = 1860;

it('uses a grounded backstep to take the ankle cord from slack to taut in both crops', () => {
  for (const [width, height] of sizes) {
    const before = watchpostAt(loose - 1, width, height);
    const release = watchpostAt(loose, width, height);
    const stepping = watchpostAt(loose + 650, width, height);
    const held = watchpostAt(loose + 1000, width, height);
    expect(before.pose).toBe('archer-draw-mid');
    expect(release.pose).toBe('archer-loose');
    expect(stepping.pose).toBe('archer-backstep');
    expect(held.pose).toBe('archer-idle');
    expect(stepping.x).toBeGreaterThan(release.x);
    expect(held.x).toBeGreaterThan(release.x);
    expect(before.slack).toBeGreaterThan(held.slack);
    expect(held.slack).toBe(0);
    expect(held.taut).toBe(true);
    expect(held.anchorX).toBeLessThan(held.tieX);
    expect(held.tieX - held.anchorX).toBeGreaterThan(release.tieX - release.anchorX);
    expect(held.x + 160 * held.scale).toBeLessThan(width - 10 * held.scale);
  }
});

it('launches the shaft from the authored attack release point while the loose pose is visible', () => {
  const [width, height] = [420, 240];
  const state = watchpostAt(loose + 100, width, height);
  const { release } = ARCHER_ART.pointsAt('attack', ARCHER_ART.data.events.attack);
  const calls = [];
  const g = {
    canvas: { width, height },
    clearRect() {},
    fillRect(...args) { calls.push(['fill', ...args, this.fillStyle]); },
    drawImage(...args) { calls.push(['image', ...args]); },
  };
  const sheet = {};
  paintOpening(g, 'road', {}, sheet, loose + 100, false);
  const sprite = calls.find(call => call[0] === 'image' && call[1] === sheet);
  expect(sprite).toBeDefined();
  expect(sprite[2]).toBe(ARCHER_ART.frameAt(ARCHER_ART.clip('archer-loose'), 0.1).x);
  const arrow = calls.filter(call => call[0] === 'fill' && call[5] === '#f9c77e');
  expect(arrow.length).toBeGreaterThan(0);
  const expectedHead = state.x + release.x * state.scale - 100 * 1.33;
  expect(arrow[0][1]).toBe(Math.round(expectedHead));
});
