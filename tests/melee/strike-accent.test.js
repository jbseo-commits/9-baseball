import { describe, expect, it, vi } from 'vitest';
import { STATE_CUES, compileTurn } from '../../src/melee/stage/timeline.js';
import { drawAccent, showOutline, strikeInk } from '../../src/melee/stage/strike-accent.js';

function cues(event) {
  return compileTurn([
    { type: 'volley', turn: 1, distance: 'close', shots: 1, retreat: false },
    { type: 'shot', index: 0, zone: 4, kind: 'parry', covered: true, profile: 'rush',
      playerHp: 100, playerDamage: 0, enemyDamage: 15, enemyHp: 110, ...event },
  ]).cues;
}

describe('screen accents', () => {
  it.each([
    [{ precise: true }, 'precise', 'parryPrecise'],
    [{ heavy: true }, 'heavy', 'heavyCounter'],
    [{ finisher: true }, 'finisher', 'finisher'],
  ])('marks the actual %s contact, never the windup', (event, kind, sound) => {
    const turn = cues(event);
    const hit = turn.find(c => c.type === 'sfx' && c.id === sound);
    expect(turn.filter(c => c.type === 'accent')).toEqual([expect.objectContaining({ kind, t: hit.t })]);
    const outline = turn.find(c => c.type === 'outline');
    if (kind === 'precise') expect(outline.t).toBeGreaterThan(hit.t);
    else expect(outline).toMatchObject({ kind, t: hit.t });
  });

  it('keeps guard, hurt and normal counter small, and skips all visual accents', () => {
    for (const kind of ['guard', 'hit', 'parry']) {
      const turn = cues({ kind, enemyDamage: kind === 'parry' ? 5 : 0 });
      expect(turn.filter(c => c.type === 'accent')).toHaveLength(0);
      expect(turn.filter(c => c.type === 'outline')).toHaveLength(kind === 'parry' ? 1 : 0);
    }
    expect(STATE_CUES.has('accent')).toBe(false);
    expect(STATE_CUES.has('outline')).toBe(false);
  });

  it('clears all layers on the wall clock, even while animation time is frozen', () => {
    const graphics = () => Object.fromEntries(['clear', 'poly', 'moveTo', 'lineTo', 'arc', 'rect', 'fill', 'stroke']
      .map(key => [key, vi.fn().mockReturnThis()]));
    for (const [kind, duration] of [['precise', .1], ['heavy', .2], ['finisher', 7/60]]) {
      const back = graphics(), front = graphics();
      const draw = age => drawAccent(back, front, kind, 115, 109, age, 480, 270);
      expect(draw(0)).toBe(true);
      expect(draw(duration - .001)).toBe(true);
      if (kind === 'heavy') expect(front.lineTo).toHaveBeenCalledTimes(2);
      expect(draw(duration)).toBe(false);
      expect(back.clear).toHaveBeenCalledTimes(3);
      expect(front.clear).toHaveBeenCalledTimes(3);
    }
  });

  it('moves the outline to the recoil cel and releases it by 100ms', () => {
    const inks = ['hero', 'liv', 'ines', 'karna', 'sera'].map(f => strikeInk('mastery', f));
    expect(new Set(inks).size).toBe(5);
    const sprite = { scale: { copyFrom: vi.fn() }, skew: { copyFrom: vi.fn() } };
    const actor = { white: { texture: 'recoil' }, sprite: { rotation: .2 } };
    expect(showOutline([sprite], actor, inks[1], .01)).toBe(true);
    expect(sprite).toMatchObject({ texture: 'recoil', rotation: .2, tint: inks[1] });
    expect(showOutline([sprite], actor, inks[1], .10)).toBe(false);
    expect(sprite.visible).toBe(false);
  });
});
