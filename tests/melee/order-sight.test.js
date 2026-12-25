import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import map from '../../assets/melee/prologue/string-at-gate.json';
import { warningFor } from '../../src/melee/ui/order-dialogue.js';

const sheet = decodePNG(readFileSync('assets/melee/prologue/string-at-gate.png'));
const rgba = Buffer.from(sheet.data);
function pixel(shot, frame, x, y) {
  const [left, top] = map.frames[shot][frame];
  const i = ((top + y) * sheet.width + left + x) * 4;
  return rgba.subarray(i, i + 4).toString('hex');
}

it('uses a small palette per place and six different frames per gate detail', () => {
  expect([sheet.width, sheet.height]).toEqual([map.width, map.height]);
  // Each row is one painted place with its own light.
  for (let row = 0; row < 5; row++) {
    const colors = new Set();
    for (let i = row * 76 * sheet.width * 4; i < (row + 1) * 76 * sheet.width * 4; i += 4) {
      if (sheet.data[i + 3]) colors.add(rgba.readUInt32BE(i));
    }
    expect(colors.size).toBeLessThanOrEqual(48);
    expect([...colors].every(c => (c & 255) === 255 && c !== 255)).toBe(true);
  }
  const frames = new Set();
  Object.entries(map.frames).forEach(([name, rects], row) => {
    expect(rects).toHaveLength(6);
    rects.forEach(([x, y, w, h], i) => {
      expect([x, y, w, h]).toEqual([i * 240, row * 76, 240, 76]);
      // Ignore the transparent edges, the background and the rain alone.
      const sample = [];
      for (let j = 12; j < 69; j++) {
        const k = ((y + j) * sheet.width + x + 72) * 4;
        sample.push(sheet.data.subarray(k, k + 100 * 4));
      }
      frames.add(Buffer.concat(sample).toString('hex'));
      expect(pixel(name, i, 0, 0)).toBe('00000000');
    });
  });
  expect(frames.size).toBe(30);
});

it('warns with the archer of the battle, reaching for the quiver and then holding the draw', () => {
  const battle = decodePNG(readFileSync('assets/melee/v1/archer.png'));
  const { frames } = JSON.parse(readFileSync('assets/melee/v1/archer.json', 'utf8')).rows.attack;
  // Never the released string: at this moment the arrow has not left yet.
  for (const [n, cell, left, top] of [[0, 0, 92, -34], [1, 1, 92, -34], [3, 2, 92, -34]]) {
    let body = 0, same = 0;
    for (let y = 8; y < 68; y++) for (let x = 100; x < 190; x++) {
      const i = ((frames[cell][1] + y - top) * battle.width + frames[cell][0] + x - left) * 4;
      if (battle.data[i + 3] < 128) continue;
      const j = ((map.frames.draw[n][1] + y) * sheet.width + map.frames.draw[n][0] + x) * 4;
      body++;
      if ([0, 1, 2].every(c => Math.abs(battle.data[i + c] - sheet.data[j + c]) < 28)) same++;
    }
    expect(body).toBeGreaterThan(1500);
    expect(same / body, 'frame ' + n).toBeGreaterThan(.9);
  }
});

it('does not turn an uncertain tell into a promise about the next hit', () => {
  expect(warningFor({ weights: { 0: 1, 5: 1 } })).toBe('화살이 온다!');
  expect(warningFor({ ground: true })).toBe('발밑을 봐!');
  expect(warningFor()).toBe('활시위가 팽팽해!');
});

it('preserves the two distinct grips and the gold cap where the third reply meets the bell', () => {
  const { data, width, height } = decodePNG(readFileSync('assets/melee/prologue/voice-grip.png'));
  expect([width, height]).toEqual([6 * 80, 2 * 48]);
  const image = Buffer.from(data);
  for (let j = 0; j < 2; j++) {
    const colors = new Set();
    const hands = new Set();
    for (let frame = 0; frame < 6; frame++) {
      const at = (x, y) => ((j * 48 + y) * width + frame * 80 + x) * 4;
      const samples = [];
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 80; x++) colors.add(image.readUInt32BE(at(x, y)));
        samples.push(image.subarray(at(26, y), at(60, y)));
      }
      hands.add(Buffer.concat(samples).toString('hex'));
      expect(image.readUInt32BE(at(77, 19))).toBe(0x1a1218ff);
      expect(image.readUInt32BE(at(78, 19))).toBe(0);
    }
    expect(hands.size).toBe(6);
    expect(colors.size - 1).toBeLessThanOrEqual(48);
  }
});
