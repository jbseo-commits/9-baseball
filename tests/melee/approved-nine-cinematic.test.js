import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import manifest from '../../docs/melee/enemy-roster/production/ASH-E02/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createEncounter } from '../../src/melee/engine/encounter.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import {
  buildExchangeReview, NINE_ZONE_REVIEW_DECK, prepareNineZoneReview,
} from '../../src/melee/campaign/exchange-review.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import {
  APPROVED_NINE_FRAME_COUNT, hasEarnedFullNine,
} from '../../src/melee/stage/approved-nine-cinematic.js';

import { FIGHTER_ART } from '../../src/melee/art/fighters.js';

const hero = FIGHTER_ART.hero;
const encounter = buildExchangeReview(
  createEncounter(ENEMIES['ASH-E02'], manifest, display['ASH-E02']), 9);
const create = () => prepareNineZoneReview(createBattle(18, {
  encounter, fighter: 'hero', expeditionDeck: NINE_ZONE_REVIEW_DECK, startDistance: 'close', fatigue: false,
}));
const play = (cards = 3) => {
  const battle = create();
  const covers = battle.hand.slice(0, cards).map((source, i) => ({ source, zone: [1, 4, 7][i] }));
  const plan = { ...emptyPlan(), covers };
  expect(analysePlan(battle, plan).valid).toBe(true);
  return commitTurn(battle, plan);
};
const cues = (timeline, type) => timeline.cues.filter((event) => event.type === type);

describe('approved original nine-zone animation integration', () => {
  it('preserves the 16 approved full-scene frames and stores a 4 by 4 atlas', () => {
    const bytes = readFileSync(new URL('../../assets/melee/final-nine/approved-nine-atlas.webp', import.meta.url));
    expect(bytes.length).toBeGreaterThan(550_000);
    expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
    expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
    expect(APPROVED_NINE_FRAME_COUNT).toBe(16);
    expect(createHash('sha256').update(bytes).digest('hex'))
      .toBe('2ebdbcfb572c2e493305029e32ddc8a6b7e398c14b14de506c534750d47313fa');
  });


  it.each([2, 3])('binds each real shot to the selected blade or hit pose on a %i-card turn', (cards) => {
    const { events, state } = play(cards);
    const script = compileTurn(events, { liveDefense: hero.liveDefense });
    const original = compileTurn(events);
    const shots = events.filter(e => e.type === 'shot');
    const contacts = cues(script, 'contact');
    expect(script.duration).toBe(original.duration);
    expect(contacts.map(c => c.t)).toEqual(cues(original, 'contact').map(c => c.t));
    expect(contacts).toHaveLength(9);
    expect(cues(script, 'approvedNine')).toHaveLength(0);
    expect(cues(script, 'hp').at(-1)).toMatchObject({ player: state.player.hp, enemy: state.enemy.hp });
    expect(hasEarnedFullNine(events)).toBe(cards === 3);
    for (const [index, shot] of shots.entries()) {
      const impact = contacts[index];
      const launch = cues(script, 'ordnance').find(c => !c.back && c.shot === shot.index);
      expect(launch.t + launch.dur).toBeCloseTo(impact.t, 3);
      expect(impact).toMatchObject({ shot: shot.index, kind: shot.kind, zone: shot.zone });
      if (shot.kind === 'hit') {
        expect(launch.contactPose).toBeUndefined();
        expect(cues(script, 'pose').some(c => c.t === impact.t && c.pose.startsWith('hero-hit-'))).toBe(true);
      } else {
        const { contact } = hero.liveDefense[shot.zone];
        expect(launch.contactPose).toBe(contact);
        expect(cues(script, 'pose').some(c => c.t === impact.t && c.pose === contact)).toBe(true);
        expect(cues(script, 'bladeTurn').some(c => c.t === impact.t)).toBe(shot.kind === 'parry');
        expect(hero.clip(contact)).toMatchObject({ row: 'wards', frames: [{ i: shot.zone }] });
        expect(hero.contactMarks[contact]).toEqual(hero.wards[shot.zone].contact);
        expect(hero.socketsFor(contact)).toHaveLength(9);
        expect(hero.contactMarks[contact]).toHaveLength(2);
      }
    }
  });

  it('responds in ordinary combat to the current target before the rest of the turn is known', () => {
    const { events } = play(3);
    const one = events.find(e => e.type === 'shot');
    const volley = events.find(e => e.type === 'volley');
    for (let zone = 0; zone < 9; zone++) {
      for (const kind of ['guard', 'parry', 'hit']) {
        const shot = { ...one, index: 0, zone, kind, visual: null };
        const turn = [{ ...volley, distance: 'far' }, shot];
        const script = compileTurn(turn, { liveDefense: hero.liveDefense });
        const launch = cues(script, 'arrow').find(c => !c.back);
        const [impact] = cues(script, 'contact');
        expect(cues(script, 'approvedNine')).toHaveLength(0);
        expect(launch.t + launch.dur).toBeCloseTo(impact.t, 3);
        expect(launch.contactPose).toBe(kind === 'hit' ? undefined : hero.liveDefense[zone].contact);
        expect(hasEarnedFullNine(turn)).toBe(false);
        if (kind === 'parry') expect(cues(script, 'arrow').find(c => c.back).contactPose).toBe(launch.contactPose);
      }
    }
  });

  it('keeps drawn contacts in reduced motion, with no sword trail or reward on an interrupted or piercing turn', () => {
    const { events } = play(3);
    const script = compileTurn(events, { reducedMotion: true, liveDefense: hero.liveDefense });
    expect(cues(script, 'bladeTurn')).toHaveLength(0);
    expect(cues(script, 'contact').every(c => c.contactPose === hero.liveDefense[c.zone].contact)).toBe(true);
    expect(hasEarnedFullNine([...events, { type: 'cancel' }])).toBe(false);
    const partial = events.map(e => e.type === 'shot' && e.index === 0
      ? { ...e, kind: 'hit', pierceGuard: true, playerDamage: 1 } : e);
    expect(hasEarnedFullNine(partial)).toBe(false);
    expect(cues(compileTurn(partial, { liveDefense: hero.liveDefense }), 'contact')[0].contactPose).toBeUndefined();
    for (const id of ['karna', 'sera', 'ines']) {
      const own = FIGHTER_ART[id].liveDefense;
      expect(own).toHaveLength(9);
      expect(own).not.toEqual(hero.liveDefense);
      const contacts = cues(compileTurn(events, { liveDefense: own, reducedMotion: true }), 'contact');
      expect(contacts.map(c => c.contactPose)).toEqual(contacts.map(c => own[c.zone].contact));
    }
  });
});
