import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The board is a 1440×810 layout scaled by --s (≈0.4 on a 658×320 phone). Text the player must read keeps a
// floor in real pixels: font-size: max(<board px>, calc(<floor px> / var(--s))).
const css = readFileSync(new URL('../../src/melee/ui/melee.css', import.meta.url), 'utf8');
const floors = {
  '.melee-hp-name': 12, '.melee-hp-bar span': 10, '.melee-turn': 11, '.melee-distance li': 11,
  '.melee-range-note': 11, '.melee-intent-foot': 11, '.melee-tip': 12,
};

describe('melee HUD readability on small landscape phones', () => {
  for (const [selector, floor] of Object.entries(floors)) {
    it(`${selector} keeps at least ${floor}px`, () => {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rule = css.match(new RegExp(`^${escaped} \\{[^}]*font-size: max\\(\\d+px, calc\\((\\d+)px / var\\(--s\\)\\)\\)`, 'm'));
      expect(rule, selector).not.toBeNull();
      expect(Number(rule[1])).toBeGreaterThanOrEqual(floor);
    });
  }

  it('keeps the enlarged tip on the hero half of small landscape screens', () => {
    expect(css).toMatch(/max-width: 980px\) \{\s*\/\*[^*]*\*\/\s*\.melee-tip \{ left: 130px; transform: none;/);
  });
});
