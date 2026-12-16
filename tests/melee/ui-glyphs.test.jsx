// @vitest-environment happy-dom
import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import relicIcons from '../../assets/melee/relics/icons.json';
import { RELICS } from '../../src/melee/campaign/deck-run.js';
import { CARD_DEFS } from '../../src/melee/engine/index.js';
import { DEPTH_CARDS, depthRoles } from '../../src/melee/engine/depth-cards.js';
import { GLYPH_AUTHORS, GLYPH_NAMES, RELIC_GLYPH, ROLE_GLYPH, glyphPaths } from '../../src/melee/ui/glyphs.js';
import { Glyph, RoleTags } from '../../src/melee/ui/Glyph.jsx';
import { SEAL_INK, SEAL_SIZE, sealPixels } from '../../src/melee/ui/relic-seal.js';
import { cardRoles } from '../../src/melee/ui/Expedition.jsx';

const ICONS = 'assets/melee/ui-icons';
const notice = readFileSync(join(ICONS, 'NOTICE.txt'), 'utf8');
const files = readdirSync(ICONS, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(ICONS, d.name)).map((f) => `${d.name}/${f.replace(/\.svg$/, '')}`)).sort();
afterEach(cleanup);

describe('각인 문양 sources', () => {
  it('loads every vendored SVG as path data without the black backdrop', () => {
    expect(GLYPH_NAMES).toEqual(files);
    for (const name of GLYPH_NAMES) {
      const paths = glyphPaths(name);
      expect(paths.length, name).toBeGreaterThan(0);
      expect(paths, name).not.toContain('M0 0h512v512H0z');
      for (const d of paths) expect(d, name).toMatch(/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/);
    }
  });

  it('ships only marks that are used, each credited with its author and pinned address', () => {
    const used = new Set([...Object.values(ROLE_GLYPH), ...Object.values(RELIC_GLYPH)]);
    expect([...used].sort()).toEqual(files);
    expect(notice).toMatch(/CC BY 3\.0/);
    expect(notice).toMatch(/game-icons\/icons @ 82d948812bfe3f269ef8f731dcdb07b08160edc4/);
    for (const name of files) {
      const author = GLYPH_AUTHORS[name.split('/')[0]];
      expect(author, name).toBeTruthy();
      expect(notice).toContain(`${name}.svg · ${author} · https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/${name}.svg`);
      expect(notice).toMatch(new RegExp(`Icons made by .*${author}`));
    }
    expect(readFileSync('NOTICE.md', 'utf8')).toMatch(/game-icons\.net[\s\S]*CC BY 3\.0[\s\S]*assets\/melee\/ui-icons\/NOTICE\.txt/);
  });
});

describe('role marks', () => {
  it('gives every word a depth card or a reward uses a mark', () => {
    const words = new Set([...Object.values(DEPTH_CARDS ?? {}), ...Object.values(CARD_DEFS)].flatMap((def) => [...depthRoles(def), ...cardRoles(def)]));
    expect(words.size).toBeGreaterThan(5);
    for (const word of words) expect(glyphPaths(ROLE_GLYPH[word]).length, word).toBeGreaterThan(0);
  });

  it('keeps each word readable beside its decorative mark', () => {
    const { container } = render(<RoleTags className="melee-card-role" roles={['베기', '기력']} />);
    const tags = container.querySelectorAll('.role-tag');
    expect([...tags].map((tag) => tag.textContent)).toEqual(['베기', '기력']);
    for (const tag of tags) expect(tag.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
    expect(container.textContent).toBe('베기 기력');
  });

  it('grows the hand role tag on PC landscape only', () => {
    const css = readFileSync('src/melee/ui/bell-fight.css', 'utf8');
    const pc = css.match(/@media \(orientation: landscape\) and \(min-width: 981px\) and \(min-height: 541px\) \{\s*\.melee-root \.melee-plan \.melee-card \.melee-card-role \{([^}]*)\}/);
    expect(pc, 'PC rule').toBeTruthy();
    const size = pc[1].match(/font-size: clamp\((\d+)px, [\d.]+vw, (\d+)px\)/);
    expect(Number(size[1])).toBeGreaterThanOrEqual(14);
    expect(Number(size[2])).toBeLessThanOrEqual(18);
  });

  it('draws nothing for no roles or an unknown mark', () => {
    expect(render(<RoleTags roles={[]} />).container.innerHTML).toBe('');
    expect(render(<Glyph name="nobody/none" />).container.innerHTML).toBe('');
  });
});

describe('규칙 유물 seals', () => {
  it('gives every relic without a drawn icon its own mark', () => {
    const rule = Object.keys(RELICS).filter((id) => !relicIcons[id]);
    expect(rule.length).toBeGreaterThan(0);
    expect(Object.keys(RELIC_GLYPH).sort()).toEqual(rule.sort());
    expect(new Set(Object.values(RELIC_GLYPH)).size).toBe(rule.length);
  });

  it('paints a lit rim, a cut shadow and three tones of mark', () => {
    const mask = new Uint8Array(SEAL_SIZE * SEAL_SIZE);
    for (let y = 12; y < 20; y++) for (let x = 12; x < 20; x++) mask[y * SEAL_SIZE + x] = 1;
    const px = sealPixels(mask);
    const at = (x, y) => [...px.slice((y * SEAL_SIZE + x) * 4, (y * SEAL_SIZE + x) * 4 + 4)];
    expect(at(0, 0)[3]).toBe(0);
    expect(at(12, 12).slice(0, 3)).toEqual(SEAL_INK.markLit);
    expect(at(15, 15).slice(0, 3)).toEqual(SEAL_INK.mark);
    expect(at(19, 19).slice(0, 3)).toEqual(SEAL_INK.markShade);
    expect(at(20, 20).slice(0, 3)).toEqual(SEAL_INK.cut);
    const rim = (x, y) => at(x, y).slice(0, 3);
    expect(rim(6, 6)).toEqual(SEAL_INK.rimLit);
    expect(rim(25, 25)).toEqual(SEAL_INK.rimShade);
    expect(new Set([...Array(SEAL_SIZE * SEAL_SIZE).keys()].filter((p) => px[p * 4 + 3]).map((p) => px.slice(p * 4, p * 4 + 3).join())).size)
      .toBeGreaterThanOrEqual(8);
  });
});
