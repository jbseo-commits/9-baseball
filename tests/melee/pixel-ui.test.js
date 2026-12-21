import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Living pixel UI (가안): the reward screen's chrome stays pixel-honest and scoped.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const rules = strip(read('src/melee/ui/pixel-ui.css'));
const campRules = strip(read('src/melee/ui/camp-fire.css'));

describe.each([['pixel-ui.css', rules, 4], ['camp-fire.css', campRules, 2]])('%s stays pixel-honest', (_, rules, minAnimations) => {
  it('parses: every block opens and closes', () => {
    let depth = 0;
    for (const ch of rules) { depth += ch === '{' ? 1 : ch === '}' ? -1 : 0; expect(depth).toBeGreaterThanOrEqual(0); }
    expect(depth).toBe(0);
  });

  it('draws with hard pixels: no blur and no rounded corners', () => {
    expect(rules).not.toMatch(/blur\(/);
    for (const [, value] of rules.matchAll(/border-radius\s*:\s*([^;]+);/g)) expect(value.trim()).toBe('0');
    // only flat single-colour layers: every gradient repeats one colour
    for (const [, a, b] of rules.matchAll(/linear-gradient\(([^,()]+(?:\([^()]*\))?),\s*([^,()]+(?:\([^()]*\))?)\)/g)) expect(a.trim()).toBe(b.trim());
  });

  it('moves in steps and stops for reduced motion', () => {
    const animations = [...rules.matchAll(/animation\s*:\s*([^;]+);/g)].map(([, value]) => value.trim()).filter((value) => !value.startsWith('none'));
    expect(animations.length).toBeGreaterThan(minAnimations - 1);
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

  it('stays scoped to the expedition pixel skin', () => {
    const selectors = [...rules.matchAll(/(^|})\s*([^{}@]+)\{/g)].map(([, , sel]) => sel.trim())
      .filter((sel) => sel && !/^(from|to|\d+%)/.test(sel));
    expect(selectors.length).toBeGreaterThan(10);
    for (const sel of selectors) for (const part of sel.split(/,(?![^()]*\))/)) {
      expect(part.trim(), part).toMatch(/^\.bell-run\[data-ui=pixel\]/);
    }
    expect(rules).not.toMatch(/(^|[\s,}])(html|body|#root)\b/);
  });

});

describe('camp as one campfire place', () => {
  it('puts the three services on the painted objects instead of boxes or roads', async () => {
    const { CAMP_SPOTS, campView } = await import('../../src/melee/ui/CampFire.jsx');
    expect(Object.keys(CAMP_SPOTS).sort()).toEqual(['remove', 'rest', 'upgrade']);
    const boxes = Object.values(CAMP_SPOTS);
    for (const a of boxes) for (const b of boxes) if (a !== b) {
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    }
    const block = campRules.match(/\.camp-fire \.camp-fire-scene \.camp-option:is\(:disabled, \[aria-pressed=true\], :hover\) \{([^}]*)\}/)[1];
    expect(block).toMatch(/background:\s*none/);
    expect(block).toMatch(/border:\s*0/);
    expect(block).not.toMatch(/camp-roads/);
    // whole-pixel scale and integer offsets so the backdrop is never resampled
    for (const [w, h, compact, short] of [[384, 280, false, false], [851, 202, false, false], [384, 112, true, false]]) {
      const view = campView(w, h, compact, short);
      expect([1, 2]).toContain(view.scale);
      expect(Number.isInteger(view.x) && Number.isInteger(view.y)).toBe(true);
      expect(view.x <= 0 && view.y <= 0).toBe(true);
    }
    // a window wider than the art centres it on whole pixels
    expect(campView(528, 150, false, true)).toEqual({ scale: 1, x: 24, y: -115 });
  });

  it('keeps every object label inside a landscape phone window (915×412 단련 was cut at the top)', async () => {
    const { CAMP_SPOTS, campView } = await import('../../src/melee/ui/CampFire.jsx');
    // a 2× label on a landscape phone: 22px name ×1.1 + 11px effect ×1.4 + 2×2px gap, pennant beside the name
    const room = 44;
    // landscape phones at 2×: the frame is clamp(150px, 100dvh - 230px, 220px) tall, 386–559px viewports
    for (const height of [156, 170, 182, 200, 220]) for (const width of [568, 700, 851]) {
      const { scale, y } = campView(width, height, false, false);
      expect(scale).toBe(2);
      for (const [id, spot] of Object.entries(CAMP_SPOTS)) {
        const where = `${id} in ${width}×${height}`;
        if (spot.label === 'above') expect(spot.y * scale + y - room, where).toBeGreaterThanOrEqual(0);
        else expect((spot.y + spot.h) * scale + y + room, where).toBeLessThanOrEqual(height);
      }
    }
    // the 추천 pennant rides beside the name on every landscape phone, not under it
    const landscape = campRules.slice(campRules.indexOf('(orientation: landscape) and (max-height: 559px)'));
    expect(landscape.slice(0, landscape.indexOf('@media', 10))).toMatch(/\.camp-option-advice \{[^}]*position: absolute;[^}]*left: calc\(100% \+/);
  });

  it('quotes each fighter campfire line word for word from the approved scenarios', async () => {
    const { CAMP_ACTION_LINES, CAMP_LINES } = await import('../../src/melee/ui/CampFire.jsx');
    expect(Object.keys(CAMP_LINES).sort()).toEqual(['hero', 'liv']);
    const sources = { hero: 'docs/narrative/black-swordsman-scenario.md', liv: 'docs/narrative/riv-scenario.md' };
    for (const [fighter, { line }] of Object.entries(CAMP_LINES)) {
      const doc = read(sources[fighter]);
      const chapterOne = doc.slice(doc.indexOf('## 1장'), doc.indexOf('## 2장'));
      expect(chapterOne).toContain(`모닥불`);
      expect(chapterOne).toContain(`“${line}”`);
      expect(Object.keys(CAMP_ACTION_LINES[fighter]).sort()).toEqual(['remove', 'rest', 'upgrade']);
    }
  });

  it('keeps the classic three-road fork behind ?ui=classic', () => {
    const expedition = read('src/melee/ui/Expedition.jsx');
    expect(expedition).toMatch(/const CampChoice = UI_SKIN === 'classic' \? CampFork : CampFire;/);
  });
});

describe('reward screen without boxes (작가 피드백: "네모네모한 UI가 AI 느낌")', () => {
  const block = (selector) => {
    const at = rules.indexOf(`${selector} {`);
    expect(at, selector).toBeGreaterThan(-1);
    return rules.slice(at, rules.indexOf('}', at));
  };
  it('opens the inspect panel into a band on the scene: one brass rule on top, no frame', () => {
    const inspect = block('.bell-run[data-ui=pixel] .deck-reward-card-layout .deck-card-inspect');
    expect(inspect).toMatch(/border:\s*0;/);
    expect(inspect).toMatch(/border-top:\s*var\(--px\) solid/);
    expect(inspect).toMatch(/clip-path:\s*none/);
    expect(inspect).toMatch(/box-shadow:\s*none/);
    expect(inspect).not.toMatch(/pix-notch|inset/);
  });
  it('lays the deck out on the camp floor: no cell boxes, picked card gets the camp corners', () => {
    const cell = block('.bell-run[data-ui=pixel] .deck-pick button');
    expect(cell).toMatch(/border:\s*0;/);
    expect(cell).toMatch(/border-radius:\s*0;/);
    expect(cell).toMatch(/background:\s*none;/);
    const picked = block('.bell-run[data-ui=pixel] .deck-pick button[aria-pressed=true]');
    expect(picked).toMatch(/background:\s*none;/);
    expect(picked).toMatch(/outline:\s*0;/);
    expect(rules).toMatch(/\.deck-pick button\[aria-pressed=true\]::before[^{]*\{[^}]*linear-gradient\(var\(--pix-brass-hi\)/);
    // the floor continues from the camp frame and the decision line sits on it, not in its own box
    expect(block('.bell-run[data-ui=pixel] :is(.deck-pick, .camp-decision)')).toMatch(/background:\s*var\(--pix-ink\)/);
    // each card slot paints its card artwork directly on the floor (pixel skin only; ?ui=classic unchanged)
    expect(read('src/melee/ui/Expedition.jsx')).toMatch(/UI_SKIN !== 'classic' && <ChoiceArt fighter=\{run\.fighter\} kind=\{def\.kind\}/);
    const art = block(".bell-run[data-ui=pixel] .deck-pick button .deck-choice-art[data-portrait='true']");
    expect(art).toMatch(/background:\s*none;/);
    expect(art).toMatch(/border:\s*0;/);
  });
});

describe('pixel UI wiring', () => {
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
