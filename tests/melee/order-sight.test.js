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

it('uses a shared native palette and six original frames per gate detail', () => {
  expect([sheet.width, sheet.height]).toEqual([map.width, map.height]);
  const colors = new Set();
  for (let i = 0; i < sheet.data.length; i += 4) {
    if (sheet.data[i + 3]) colors.add(rgba.readUInt32BE(i));
  }
  expect(colors.size).toBeLessThanOrEqual(48);
  expect([...colors].every(c => (c & 255) === 255 && c !== 255)).toBe(true);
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

it('draws the broadhead toward the archer with the shaft still nocked, never in flight', () => {
  const tips = [];
  for (let n = 0; n < 6; n++) {
    const tip = Array.from({length: 62}, (_, i) => i).find(i => pixel('draw', n, i, 38) === 'f5e8c8ff');
    tips.push(tip);
    for (let x = tip + 42; x < tip + 94; x++) {
      expect(pixel('draw', n, x, 36)).toBe('d3995fff');
    }
  }
  expect(tips).toEqual([21, 29, 37, 43, 46, 46]);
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
      expect(image.readUInt32BE(at(69, 16))).toBe(j === 0 ? 0xdd5143ff : 0x91a45cff);
    }
    expect(hands.size).toBe(6);
    expect(colors.size - 1).toBeLessThanOrEqual(48);
  }
});
