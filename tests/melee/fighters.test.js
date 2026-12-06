import { describe, expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import {
  CARD_DEFS, FIGHTERS, START_DECK, createBattle, createRun, currentBattle, recordBattle,
} from '../../src/melee/engine/index.js';

describe('playable melee roster', () => {
  it('keeps the original deck and enemy sequence for legacy runs', () => {
    const battle = createBattle(34, { fighter: 'missing' });
    expect(battle.player.fighter).toBe('hero');
    expect(Object.values(battle.cards).map((card) => card.kind)).toEqual(START_DECK);
    const { fighter, ...oldRun } = createRun(34);
    expect(currentBattle(oldRun).fighter).toBe('hero');
    expect(fighter).toBe('hero');
  });

  it.each(FIGHTERS)('builds the displayed $name deck and carries the selection into the next battle', (fighter) => {
    const run = createRun(34, { fighter: fighter.id });
    const first = currentBattle(run);
    const battle = createBattle(first.seed, first);
    expect(battle.player.fighter).toBe(fighter.id);
    expect(Object.values(battle.cards).map((card) => card.kind)).toEqual(fighter.startDeck);
    expect(fighter.startDeck).toHaveLength(10);
    expect(fighter.startDeck.every((kind) => CARD_DEFS[kind] && !CARD_DEFS[kind].basic)).toBe(true);
    expect(currentBattle(recordBattle(run, 'won', 45).run).fighter).toBe(fighter.id);
    expect(run.acts).toEqual(createRun(34).acts);
  });

  it('assigns every fighter a different deck composition', () => {
    const combinations = FIGHTERS.map(({ startDeck }) => [...startDeck].sort().join(','));
    expect(new Set(combinations).size).toBe(FIGHTERS.length);
  });

  it.each(FIGHTERS.slice(1))('uses the authored $name wards and strike on the actual impact beats', ({ id }) => {
    const art = FIGHTER_ART[id];
    expect(art.id).toBe(id);
    expect(art.data.pivot).toEqual([80, 144]);
    expect(art.socketsStart('hero-idle-a')).toHaveLength(9);
    expect(art.wards).toHaveLength(9);
    art.wards.forEach((_, zone) => {
      const clip = art.clip(`hero-ward-${zone}`);
      expect(clip.row).toBe('wards');
      expect(clip.frames[0].i).toBe(zone);
    });
    expect(art.frameAt(art.clip('hero-counter'), 0.089).i).toBe(1);
    expect(art.frameAt(art.clip('hero-counter'), 0.090001).i).toBe(2);
    expect(art.frameAt(art.clip('hero-heavy-counter'), 0.150001).i).toBe(2);
    expect(art.clip('hero-finisher-cut').frames[0].i).toBe(2);
  });
});
