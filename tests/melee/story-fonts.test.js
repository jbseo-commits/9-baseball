import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';

// The two story faces carry only the syllables we draw. A new line with a
// missing one silently falls back to another typeface in mid-sentence.
function covered(file) {
  const font = readFileSync(file);
  let cmap;
  for (let i = 0; i < font.readUInt16BE(12); i++) {
    const at = 44 + i * 20;
    if (font.toString('latin1', at, at + 4) !== 'cmap') continue;
    const [offset, packed, full] = [4, 8, 12].map(n => font.readUInt32BE(at + n));
    const raw = font.subarray(offset, offset + packed);
    cmap = packed < full ? inflateSync(raw) : raw;
  }
  const points = new Set();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const table = cmap.readUInt32BE(4 + i * 8 + 4);
    if (cmap.readUInt16BE(table) !== 4) continue;
    const segments = cmap.readUInt16BE(table + 6) / 2;
    for (let s = 0; s < segments; s++) {
      const end = cmap.readUInt16BE(table + 14 + s * 2);
      const start = cmap.readUInt16BE(table + 16 + (segments + s) * 2);
      for (let c = start; c <= end && c < 0xffff; c++) points.add(c);
    }
  }
  return points;
}

it.each([
  ['story-voices', ['world-lore', 'gate-passage', 'gate-memories', 'road-lamp', 'road-voices', 'hearth', 'journey',
    'return-stories', 'return-traces', 'fire-stories', 'fire-talk']],
  ['gate-captions', ['gate-story', 'gate-fighter-stories', 'ego-gate']],
])('%s can draw every syllable it is asked to', (face, pages) => {
  const points = covered(`assets/melee/premiere/fonts/${face}.woff`);
  expect(points.size).toBeGreaterThan(150);
  const text = pages.map(page => readFileSync(`src/melee/campaign/${page}.js`, 'utf8')).join('');
  const missing = [...new Set(text)].filter(c => c >= '가' && c <= '힣' && !points.has(c.codePointAt(0)));
  expect(missing.join('')).toBe('');
});
