import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { it, expect } from 'vitest';
import { CARD_DEFS } from '../../src/melee/engine/content.js';
import { decodePNG } from '../../scripts/lib/png.mjs';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { techTreeFor } from '../../src/melee/campaign/tech-trees.js';
import { cardIllustration, paintedCard } from '../../src/melee/art/premiere.js';
import { DRAFT_CARDS } from '../../src/melee/engine/draft-cards.js';
import { DEPTH_CARDS } from '../../src/melee/engine/depth-cards.js';

const dir = 'assets/melee/hand-painted/';
const records = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8')).cards;
const shared = Object.keys(DRAFT_CARDS).concat(Object.keys(DEPTH_CARDS).filter(id => !DEPTH_CARDS[id].owner));

it('uses one distinct neutral illustration per shared reward in both hands', () => {
  const files = shared.map(id => {
    const art = cardIllustration('hero', id);
    expect(art, id).toContain('/hand-painted/shared-' + id + '.png');
    expect(cardIllustration('liv', id)).toBe(art);
    return art;
  });
  expect(new Set(files).size).toBe(shared.length);
});

it.each(['hero','liv'])('gives every %s signature, technique and personal reward a specific picture', fighter => {
  const personal = Object.keys(CARD_DEFS).filter(id => CARD_DEFS[id].owner === fighter);
  const images = personal.map(id => {
    const art = cardIllustration(fighter,id);
    expect(art,id).toContain('/hand-painted/' + fighter + '-' + id + '.png');
    return art;
  });
  expect(new Set(images).size).toBe(personal.length);
});

it('selects eight distinct mastery scenes from live tree data, without changing an unselected technique', () => {
  const paths = [];
  for (const fighter of ['hero', 'liv']) {
    for (const doctrine of doctrinesFor(fighter)) {
      const base = cardIllustration(fighter, doctrine.technique);
      for (const node of techTreeFor(fighter, doctrine.id).nodes) {
        const cap = node.effects?.capstone;
        if (!cap) continue;
        const art = cardIllustration(fighter, doctrine.technique, cap.mode);
        expect(art).toContain('/hand-painted/' + records[cap.key].file);
        expect(records[cap.key].caption).toContain(' / ' + cap.name + ' / CARD');
        expect(art).not.toBe(base);
        paths.push(art);
      }
      expect(cardIllustration(fighter, doctrine.technique, 'unknown')).toBe(base);
    }
  }
  expect(new Set(paths).size).toBe(8);
  for (const archived of ['ines', 'sera', 'karna']) expect(paintedCard(archived, shared[0])).toBeUndefined();
});

it('keeps each native plate opaque, within the palette and separate even in grayscale', () => {
  const files = Object.values(records);
  const pictures = new Set();
  expect(files).toHaveLength(60);
  expect(readdirSync(dir).filter(path => path.endsWith('.png')).sort()).toEqual(files.map(f => f.file).sort());
  for (const { file, palette, focus } of files) {
    const { width, height, data } = decodePNG(readFileSync(dir + file));
    expect([width, height], file).toEqual([64, 48]);
    const colors = new Set();
    const light = [];
    for (let i = 0; i < data.length; i += 4) {
      const rgb = data[i] << 16 | data[i+1] << 8 | data[i+2];
      if (data[i+3] !== 255 || !rgb) throw Error(file + ' has a transparent or black pixel');
      colors.add(rgb);
      light.push((data[i] * 3 + data[i+1] * 6 + data[i+2]) / 10);
    }
    expect(colors.size, file).toBe(palette);
    expect(colors.size, file).toBeLessThanOrEqual(48);
    expect(focus[1], file).toBeLessThan(36);
    expect(light[focus[0] + 64 * focus[1]], file).toBeGreaterThan(88);
    pictures.add(createHash('sha256').update(Buffer.from(light)).digest('hex'));
  }
  expect(pictures.size).toBe(files.length);
});
