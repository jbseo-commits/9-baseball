import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import packed from '../../assets/melee/actions-v2/masteries/manifest.json';
import { MASTERY_FX } from '../../src/melee/stage/mastery-fx.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';

// actions-v2/masteries/build.py packs every authored variant into one atlas per fighter. Each variant owns its two
// new cels; the base mastery cels stay in rows 0-1, so no variant may point another variant's slot.
describe('packed mastery variants', () => {
  const webpSize = (id) => {
    const bytes = readFileSync(new URL(`../../assets/melee/actions-v2/masteries/${id}.webp`, import.meta.url));
    const vp8l = bytes.indexOf('VP8L');
    const bits = bytes.readUInt32LE(vp8l + 9);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  };

  it.each(Object.entries(packed.fighters))('%s keeps every variant inside its own slots', (id, { rows, moves }) => {
    expect(webpSize(id)).toEqual({ width: 640, height: rows * packed.cell });
    const owners = new Map();
    for (const [kind, move] of Object.entries(moves)) {
      for (const { at: [x, y] } of move.frames) {
        expect(x % packed.cell).toBe(0);
        expect(y % packed.cell).toBe(0);
        expect(y).toBeLessThan(rows * packed.cell);
        if (y < 2 * packed.cell) continue;
        const key = `${x},${y}`;
        expect(owners.get(key) ?? kind).toBe(kind);
        owners.set(key, kind);
      }
      expect(FIGHTER_ART[id].masteryMotion[kind]).toBeDefined();
    }
  });

  it('plays the low and high Sera contacts from separate cels at the shield edge', () => {
    const { moves, rows } = packed.fighters.sera;
    expect(rows).toBe(6);
    const seal = moves['shieldHold-guard'];
    const gap = moves['shieldHold-tempo'];
    expect(seal.frames[seal.active]).toMatchObject({ at: [320, 640], contact: [120, 118] });
    expect(gap.frames[gap.active]).toMatchObject({ at: [480, 640], contact: [124, 75] });
  });

  it('plays a dedicated second-hand cut after the Torn Veil contact without retiming the hit', () => {
    const { moves } = packed.fighters.ines;
    const move = moves['crossRiposte-rip'];
    const first = move.frames[move.active];
    const middle = move.frames[move.active + 1];
    const second = move.frames[move.active + 2];
    expect(first.contact).toEqual([141, 46]);
    expect(first.seconds + middle.seconds).toBeCloseTo(0.12);
    expect(second.seconds).toBe(0.13);
    expect(second.at[1]).toBeGreaterThanOrEqual(2 * packed.cell);
    expect(second.at).not.toEqual(first.at);
    expect(move.frames).toHaveLength(7);
    expect(second.contact).toEqual([129, 96]);
    expect(middle.at).not.toEqual(second.at);
  });

  it('only cues authored contact effects for variants that have their own motion', () => {
    for (const key of Object.keys(MASTERY_FX)) {
      const fighter = Object.keys(packed.fighters).find((id) => packed.fighters[id].moves[key]);
      expect(fighter, key).toBeDefined();
    }
  });
});

describe('every mastery branch owns its contact cel', () => {
  it('gives all 20 branches a distinct contact cel and contact point within each fighter', () => {
    let branches = 0;
    for (const [fighter, { moves }] of Object.entries(packed.fighters)) {
      const cels = Object.entries(moves).map(([key, move]) => [key, move.frames[move.active].at.join(',')]);
      branches += cels.length;
      expect(new Set(cels.map(([, at]) => at)).size, `${fighter}: ${JSON.stringify(cels)}`).toBe(cels.length);
    }
    expect(branches).toBe(20);
  });
});
