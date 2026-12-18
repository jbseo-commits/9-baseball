import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Living pixel UI (가안): the reward screen's chrome stays pixel-honest and scoped.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const css = read('src/melee/ui/pixel-ui.css');
const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('pixel UI skin', () => {
  it('draws with hard pixels: no blur and no rounded corners', () => {
    expect(rules).not.toMatch(/blur\(/);
    for (const [, value] of rules.matchAll(/border-radius\s*:\s*([^;]+);/g)) expect(value.trim()).toBe('0');
    // only flat single-colour layers: every gradient repeats one colour
    for (const [, a, b] of rules.matchAll(/linear-gradient\(([^,()]+(?:\([^()]*\))?),\s*([^,()]+(?:\([^()]*\))?)\)/g)) expect(a.trim()).toBe(b.trim());
  });

  it('moves in steps and stops for reduced motion', () => {
    const animations = [...rules.matchAll(/animation\s*:\s*([^;]+);/g)].map(([, value]) => value.trim()).filter((value) => !value.startsWith('none'));
    expect(animations.length).toBeGreaterThan(4);
    for (const value of animations) expect(value).toMatch(/steps\(\d+/);
    expect(rules).not.toMatch(/transition\s*:(?!\s*none)/);
    // every animation lives inside the no-preference block, so reduced motion gets none of them
    expect(rules).not.toMatch(/!important/);
    const motion = rules.slice(rules.indexOf('prefers-reduced-motion: no-preference'), rules.indexOf('@keyframes'));
    expect(motion.match(/animation\s*:/g).length).toBe(animations.length);
  });

  it('draws Galmuri only at its 11px grid or 2x', () => {
    for (const [, block] of rules.matchAll(/\{([^{}]*var\(--pix-font\)[^{}]*)\}/g)) {
      expect(block, block).toMatch(/font-size:\s*(11|22)px/);
    }
  });

  it('stands camp choices on the road instead of boxing them', () => {
    const block = rules.match(/\.bell-run\[data-ui=pixel\] \.route-camp \.camp-trails \.camp-option \{([^}]*)\}/)[1];
    expect(block).toMatch(/background:\s*none/);
    expect(block).toMatch(/border:\s*0/);
    expect(block).toMatch(/box-shadow:\s*none/);
    // the sprite is drawn at whole multiples of its 16px grid
    for (const [, size] of rules.matchAll(/\.camp-mark \{[^}]*?width:\s*(\d+)px/g)) expect(Number(size) % 16).toBe(0);
  });

  it('stays scoped to the expedition pixel skin', () => {
    const selectors = [...rules.matchAll(/(^|})\s*([^{}@]+)\{/g)].map(([, , sel]) => sel.trim())
      .filter((sel) => sel && !/^(from|to|\d+%)/.test(sel));
    expect(selectors.length).toBeGreaterThan(20);
    for (const sel of selectors) for (const part of sel.split(/,(?![^()]*\))/)) {
      expect(part.trim(), part).toMatch(/^\.bell-run\[data-ui=pixel\]/);
    }
    expect(rules).not.toMatch(/(^|[\s,}])(html|body|#root)\b/);
  });

  it('ships its effect strip, fonts and notices', () => {
    for (const path of ['assets/melee/ui-fx/collect-burst.png', 'assets/melee/ui-fx/NOTICE.txt',
      'assets/melee/fonts/galmuri/Galmuri11.woff2', 'assets/melee/fonts/galmuri/Galmuri11-Bold.woff2',
      'assets/melee/fonts/galmuri/OFL.txt', 'assets/melee/fonts/galmuri/NOTICE.txt']) expect(existsSync(resolve(root, path)), path).toBe(true);
    const png = readFileSync(resolve(root, 'assets/melee/ui-fx/collect-burst.png'));
    // 34 frames of 90px in one row; the CSS walks the same 34 cells
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([34 * 90, 90]);
    expect(rules).toMatch(/calc\(var\(--cell\) \* 34\)/);
    expect(rules).toMatch(/steps\(33/);
  });

  it('is on by default and ?ui=classic turns it off', () => {
    const expedition = read('src/melee/ui/Expedition.jsx');
    expect(expedition).toMatch(/import '\.\/pixel-ui\.css'/);
    expect(expedition).toMatch(/get\('ui'\) === 'classic' \? 'classic' : 'pixel'/);
    expect(expedition).toMatch(/<main className="melee-campaign deck-run bell-run"[^>]*\n?\s*data-ui=\{UI_SKIN\}/);
  });
});
