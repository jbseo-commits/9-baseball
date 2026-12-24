import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { it, expect } from 'vitest';
import { CARD_DEFS } from '../../src/melee/engine/content.js';
import { decodePNG } from '../../scripts/lib/png.mjs';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { techTreeFor } from '../../src/melee/campaign/tech-trees.js';
import { cardIllustration, cardLook, paintedCard, showsFighter } from '../../src/melee/art/premiere.js';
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
  expect(files).toHaveLength(64);
  expect(readdirSync(dir).filter(path => path.endsWith('.png')).sort()).toEqual(files.map(f => f.file).sort());
  for (const { file, palette, focus } of files) {
    const { width, height, data } = decodePNG(readFileSync(dir + file));
    expect([width, height], file).toEqual([128, 96]);
    const colors = new Set();
    const light = [];
    for (let i = 0; i < data.length; i += 4) {
      const rgb = data[i] << 16 | data[i+1] << 8 | data[i+2];
      if (data[i+3] !== 255 || !rgb) throw Error(file + ' has a transparent or black pixel');
      colors.add(rgb);
      light.push((data[i] * 3 + data[i+1] * 6 + data[i+2]) / 10);
    }
    expect(colors.size, file).toBe(palette);
    expect(colors.size, file).toBeLessThanOrEqual(72);
    // A phone shows the middle square. What the eye lands on stays inside it, above the role label.
    expect(focus[0], file).toBeGreaterThan(16);
    expect(focus[0], file).toBeLessThan(112);
    expect(focus[1], file).toBeLessThan(72);
    expect(light[focus[0] + 128 * focus[1]], file).toBeGreaterThan(88);
    pictures.add(createHash('sha256').update(Buffer.from(light)).digest('hex'));
  }
  expect(pictures.size).toBe(files.length);
});

it.each(['hero', 'liv'])('keeps the exact source pixels in every %s basic scene', fighter => {
  const base = 'assets/melee/repertoire/cards/';
  const kinds = ['precise', 'wide', 'cut', 'assist', 'stance', 'heavy', 'advance', 'finisher', 'evade'];
  const { cards } = JSON.parse(readFileSync(base + 'scenes.json', 'utf8'));
  for (const kind of kinds) {
    const key = fighter + '-' + kind;
    expect(cardIllustration(fighter, kind)).toContain('/repertoire/cards/' + key + '-scene.png');
    const { origin: [left, top], focus, file, source, caption } = cards[key];
    expect(caption).toContain(' / ' + CARD_DEFS[kind].name + ' / CARD');
    expect(source).toBe(key + '.png');
    const player = decodePNG(readFileSync(base + source));
    expect([player.width, player.height]).toEqual([108, 108]);
    const plate = decodePNG(readFileSync(base + file));
    expect([plate.width, plate.height]).toEqual([128, 96]);
    const rgba = Buffer.from(plate.data);
    const pixels = Buffer.from(player.data);
    const palette = new Set();
    let seen = 0, kept = 0;
    for (let j = 0; j < 96; j++) for (let i = 0; i < 128; i++) {
      const x = left + i, y = top + j, a = (i + j * 128) * 4;
      if (rgba[a + 3] !== 255) throw Error(key + ': alpha');
      palette.add(rgba.readUInt32BE(a));
      if (x < 0 || y < 0 || x >= 108 || y >= 108) continue;
      const b = (x + y * 108) * 4;
      if (pixels[b + 3] === 255) {
        seen++;
        if (rgba.readUInt32BE(a) === pixels.readUInt32BE(b)) kept++;
      }
    }
    // A few foreground sparks can cross the blade. No warping or resampling.
    expect(seen, key).toBeGreaterThan(1600);
    expect(kept / seen, key).toBeGreaterThan(.88);
    expect(palette.size, key).toBeLessThanOrEqual(96);
    expect(focus[1]).toBeLessThan(96);
    if (['precise', 'wide', 'cut', 'assist', 'heavy', 'finisher'].includes(kind)) {
      const [x, y] = focus;
      expect(pixels[(left+x + (top+y)*108)*4 + 3], key + ' contact').toBe(255);
    }
  }
});

it('keeps the contact in the narrow band a sideways hand shows', () => {
  const basics = JSON.parse(readFileSync('assets/melee/repertoire/cards/scenes.json', 'utf8')).cards;
  const starters = JSON.parse(readFileSync('assets/melee/first-cards/manifest.json', 'utf8')).cards;
  for (const [key, { focus: [, y], look }] of Object.entries(basics)) {
    const [fighter, kind] = key.split('-');
    expect(cardLook(fighter, kind)).toEqual({ '--look': look + '%' });
    // 126 × 44 on a 915px phone and 91 × 39 on a 568px one.
    for (const [w, h] of [[126, 44], [91, 39]]) {
      const rows = 128 * h / w, top = (96 - rows) * look / 100;
      expect(y, key).toBeGreaterThanOrEqual(top);
      expect(y, key).toBeLessThanOrEqual(top + rows);
    }
  }
  for (const card of [...Object.values(records), ...Object.values(starters)]) {
    expect(card.look, card.file).toBeGreaterThanOrEqual(0);
    expect(card.look, card.file).toBeLessThanOrEqual(100);
  }
  expect(cardLook('liv', 'laneProbe')).toEqual({ '--look': records.laneProbe.look + '%' });
  expect(cardLook('sera', 'shieldLine')).toBeUndefined();
});

it('draws one person per reward, and keeps the actor on the growth screen', () => {
  for (const kind of ['heroFocus', 'ironSet', 'precise', 'evade']) expect(showsFighter('hero', kind), kind).toBe(true);
  for (const kind of ['heroOath', 'redLine', 'laneProbe']) expect(showsFighter('hero', kind), kind).toBe(false);
  expect(showsFighter('hero', 'ironPoint', 'rip')).toBe(false);
});
