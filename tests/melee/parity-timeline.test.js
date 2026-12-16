import { describe, expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';
import { createBattle, commitTurn, emptyPlan } from '../../src/melee/engine/index.js';
import { createEncounter } from '../../src/melee/engine/encounter.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { techniqueDrillEncounter } from '../../src/melee/campaign/technique-drills.js';
import {
  buildExchangeReview, EXCHANGE_REVIEW_DECK, NINE_ZONE_REVIEW_DECK, prepareNineZoneReview,
} from '../../src/melee/campaign/exchange-review.js';
import burst from '../../assets/melee/ash-shield-burst/manifest.json';
import original from '../../docs/melee/enemy-roster/production/ASH-E02/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';

const by = (script, type) => script.cues.filter(c => c.type === type);
const poses = script => by(script, 'pose').filter(c => c.actor === 'hero');
const shot = (index, zone, kind, extra) => ({
  type: 'shot', index, zone, kind, enemyDamage: kind === 'parry' ? 8 : 0, enemyHp: 40, playerHp: 100, ...extra,
});
const volley = (fighter, distance) => ({
  type: 'volley', distance, defense: { fighter, links: [[4, 7]], cards: [
    { kind: 'cut', center: 4, shape: 'cross', cells: [1, 3, 4, 5, 7], trained: true },
    { kind: 'assist', center: 7, shape: 'point', cells: [7] },
  ] },
});
const scriptFor = (events, reducedMotion = false) => {
  const { exchangeMoves, liveDefense, masteryMotion } = FIGHTER_ART[events[0].defense.fighter];
  return compileTurn(events, { doctrineArt: true, exchangeMoves, liveDefense, masteryMotion, reducedMotion });
};
const clocks = script => ({
  duration: script.duration, hp: by(script, 'hp'), freezes: script.freezes,
  contacts: by(script, 'contact').map(({ t, kind, zone }) => [t, kind, zone]),
});

function heavyTurn(fighter, zones, followup = false, hp) {
  const source = createEncounter(ENEMIES['ASH-E02'], original, display['ASH-E02']);
  const battle = createBattle(18, {
    fighter, startDistance: 'close', fatigue: false, encounter: techniqueDrillEncounter(source, { zones }),
    expeditionDeck: ['precise', 'assist', 'heavy', ...(followup ? ['emberHew'] : [])],
    run: followup ? { techniqueIndex: 3 } : undefined,
  });
  if (hp != null) battle.enemy.hp = hp;
  const draw = kind => battle.hand.find(id => battle.cards[id].kind === kind);
  return commitTurn(battle, { ...emptyPlan(), covers: [{ source: draw('precise'), zone: 4 }],
    mods: [draw('heavy')], followup: followup ? battle.pilot.technique : null });
}

describe('per-zone live defense', () => {
  it.each(Object.keys(FIGHTER_ART))('%s holds the real pre-counter HP through a lethal close volley', fighter => {
    for (const zones of [[4, 7, 5], [7, 4, 5]]) {
      const { events, state } = heavyTurn(fighter, zones, false, 2);
      expect(state.phase).toBe('won');
      expect(events.find(e => e.heavy).enemyDamage).toBeGreaterThan(2);
      for (const reduced of [false, true]) {
        const script = scriptFor(events, reduced);
        const hp = by(script, 'hp');
        expect(hp.length).toBeGreaterThan(1);
        expect(hp.slice(0, -1).every(c => c.enemy === 2)).toBe(true);
        expect(hp.at(-1)).toMatchObject({ enemy: 0, player: state.player.hp });
        expect(hp.at(-1).t).toBe(by(script, 'number').find(c => c.actor === 'archer').t);
      }
    }
  });

  it.each(Object.keys(FIGHTER_ART))('%s leads with a different stance when the player reverses placements', fighter => {
    const source = createEncounter(ENEMIES['ASH-E02'], original, display['ASH-E02']);
    const battle = createBattle(18, {
      fighter, fatigue: false, encounter: techniqueDrillEncounter(source, { zones: [1, 4] }),
      expeditionDeck: ['precise', 'assist'],
    });
    const covers = ['precise', 'assist'].map((kind, i) => ({
      source: battle.hand.find(uid => battle.cards[uid].kind === kind), zone: i ? 4 : 1,
    }));
    const run = order => commitTurn(battle, { ...emptyPlan(), covers: order }).events;
    const a = run(covers), b = run(covers.slice().reverse());
    const one = scriptFor(a), two = scriptFor(b);
    expect(poses(one).some(c => c.pose === 'hero-transfer-high')).toBe(true);
    expect(poses(two).some(c => c.pose === 'hero-transfer-pivot')).toBe(true);
    expect(clocks(one)).toEqual(clocks(two));
    expect(poses(scriptFor(a, true)).some(c => c.pose.startsWith('hero-transfer-'))).toBe(false);
  });

  it.each(['hero', 'liv', 'karna', 'sera', 'ines'])('%s lands an isolated heavy counter on the same HP beat after one or three arrows', fighter => {
    for (const zones of [[4], [4, 7, 5]]) {
      const { events, state } = heavyTurn(fighter, zones);
      const script = scriptFor(events);
      expect(events.filter(e => e.type === 'shot' && e.heavy)).toHaveLength(1);
      expect(by(script, 'contact').map(c => c.kind)).toEqual(zones.length === 1 ? ['parry'] : ['parry', 'hit', 'hit']);
      const load = poses(script).find(c => c.pose === 'hero-heavy-counter');
      const strike = by(script, 'fx').find(c => c.fx === 'heavyCounterSlash');
      expect(strike.t - load.t).toBeCloseTo(.15, 3);
      const art = FIGHTER_ART[fighter], clip = art.clip(load.pose);
      const actorTime = t => t - frozenBefore(script, t);
      const index = fighter === 'hero' ? 2 : 1;
      expect(clip.frames).toHaveLength(fighter === 'hero' ? 5 : 3);
      expect(art.frameAt(clip, actorTime(strike.t) - actorTime(load.t))).toBe(clip.frames[index]);
      expect(art.frameAt(clip, .25).i).toBeGreaterThan(clip.frames[index].i);
      expect(by(script, 'hp').at(-1)).toMatchObject({ player: state.player.hp, enemy: state.enemy.hp, t: strike.t });
      expect(by(script, 'cardContact')[0]).toMatchObject({ heavy: true, modifiers: ['heavy'] });
      expect(by(script, 'fx').some(c => c.fx === 'counterSlash')).toBe(false);
      expect(clocks(script)).toEqual(clocks(compileTurn(events)));
    }
  });

  it('preserves the brace before an equipped signature instead of playing two axe swings', () => {
    const { events } = heavyTurn('karna', [4], true);
    const script = scriptFor(events);
    expect(by(script, 'cardEdge')[0]).toMatchObject({ kind: 'haftBrace', heavy: true });
    const sequence = poses(script).map(c => c.pose);
    expect(sequence).not.toContain('hero-heavy-counter');
    expect(sequence).toContain('hero-technique-haftBrace-2');
    expect(sequence.indexOf('hero-technique-emberHew-2')).toBeGreaterThan(sequence.indexOf('hero-technique-haftBrace-2'));
  });

  it.each(['karna', 'sera', 'ines'])('%s braces for a guard and turns the edge only on a parry', fighter => {
    const art = FIGHTER_ART[fighter];
    expect(art.liveDefense).toHaveLength(9);
    for (const [zone, move] of art.liveDefense.entries()) {
      expect(move).toMatchObject({
        regional: true, prepare: 'hero-brace-' + zone, contact: 'hero-ward-' + zone, recover: 'hero-release-' + zone,
      });
      for (const name of [move.prepare, move.contact, move.recover]) {
        expect(art.known(name)).toBe(true);
        expect(art.socketsStart(name)).toHaveLength(9);
        expect(art.contactMarks[name]).toHaveLength(2);
      }
      for (const kind of ['guard', 'parry']) {
        const events = [volley(fighter, 'mid'), shot(0, zone, kind), { type: 'turn' }];
        const script = scriptFor(events);
        const [impact] = by(script, 'contact');
        const [launch, back] = by(script, 'arrow');
        const parry = kind === 'parry';
        expect(launch.contactPose).toBe(move.contact);
        expect(impact.contactPose).toBe(move.contact);
        expect(poses(script).map(c => c.pose)).toEqual([
          'hero-ready', move.prepare, move.contact, move.recover, 'hero-ready', 'hero-idle-a',
        ]);
        expect(impact.t - poses(script)[1].t).toBeCloseTo(parry ? .12 : .18, 3);
        expect(poses(script)[2].t).toBe(impact.t);
        expect(by(script, 'wardWeight')[0].dx).toBe(parry ? -2 : 1);
        expect(by(script, 'bladeTurn')).toHaveLength(Number(parry));
        expect(back?.contactPose).toBe(parry ? move.contact : undefined);
        const reduced = scriptFor(events, true);
        expect(clocks(reduced)).toEqual(clocks(script));
        expect(poses(reduced).map(c => c.pose)).toEqual(['hero-ready', move.contact, 'hero-ready', 'hero-idle-a']);
        expect(by(reduced, 'bladeTurn')).toHaveLength(0);
        expect(by(reduced, 'wardWeight')).toHaveLength(0);
      }
    }
  });

  it('keeps the 4 → 7 → 5 knife crossings and both counters at close range', () => {
    const events = [volley('ines', 'close'), shot(0, 4, 'parry'), shot(1, 7, 'parry'), shot(2, 5, 'guard'), { type: 'turn' }];
    const { exchangeMoves } = FIGHTER_ART.ines;
    const legacy = compileTurn(events, { doctrineArt: true, exchangeMoves });
    const script = scriptFor(events);
    expect(clocks(script)).toEqual(clocks(legacy));
    const knives = s => poses(s).filter(c => c.pose.startsWith('hero-exchange-')).map(c => c.pose);
    expect(knives(script)).toEqual(knives(legacy));
    expect(knives(script)).toHaveLength(16);
    expect(by(script, 'wardSweep')).toHaveLength(0);
    expect(by(script, 'exchangeCut')).toEqual(by(legacy, 'exchangeCut'));
    expect(by(script, 'cardContact')[1]).toMatchObject({ linked: true, pose: 'hero-ward-7' });
    expect(knives(scriptFor(events, true))).toHaveLength(0);
  });

  it.each(['karna', 'sera', 'ines'])('%s resolves all nine real card catches without masking uncovered legs', fighter => {
    const encounter = createEncounter(ENEMIES['ASH-E02'], original, display['ASH-E02']);
    for (const count of [2, 3]) {
      const battle = prepareNineZoneReview(createBattle(18, { encounter: buildExchangeReview(encounter, 9),
        fighter, expeditionDeck: NINE_ZONE_REVIEW_DECK, startDistance: 'close', fatigue: false }));
      const covers = battle.hand.slice(0, count).map((source, i) => ({ source, zone: 1 + 3 * i }));
      const { events, state } = commitTurn(battle, { ...emptyPlan(), covers });
      const script = scriptFor(events);
      const legacy = compileTurn(events, { doctrineArt: true, exchangeMoves: FIGHTER_ART[fighter].exchangeMoves });
      expect(clocks(script)).toEqual(clocks(legacy));
      expect(by(script, 'hp').at(-1)).toMatchObject({ player: state.player.hp, enemy: state.enemy.hp });
      expect(by(script, 'contact')).toHaveLength(9);
      expect(by(script, 'cardContact')).toHaveLength(count * 3);
      const launches = by(script, 'ordnance').filter(c => !c.back);
      for (const { t, zone, shot, contactPose } of by(script, 'contact')) {
        const pose = zone < count * 3 ? FIGHTER_ART[fighter].liveDefense[zone].contact : undefined;
        expect(contactPose).toBe(pose);
        expect(launches.find(c => c.shot === shot).contactPose).toBe(pose);
        expect(poses(script).filter(p => p.t === t).map(p => p.pose)).toEqual([pose ?? 'hero-hit-low']);
      }
    }
  });

  it('hands a close parry to execution without playing a release over the finisher', () => {
    const events = [volley('sera', 'close'), shot(0, 4, 'parry', { finisher: true }), { type: 'turn' }];
    const script = scriptFor(events);
    expect(clocks(script)).toEqual(clocks(compileTurn(events)));
    expect(poses(script).slice(2, 6).map(c => c.pose)).toEqual([
      'hero-ward-4', 'hero-finisher-ready', 'hero-finisher-cut', 'hero-finisher-after',
    ]);
    expect(by(script, 'cardContact')).toHaveLength(0);
  });

  it.each(['mid', 'close'])('retains Ines’ alternate %s burst sockets for the actual projectile and card', distance => {
    const encounter = createEncounter(ENEMIES['ASH-E02'], burst, display['ASH-E02']);
    const battle = createBattle(18, { encounter: buildExchangeReview(encounter, 6),
      fighter: 'ines', expeditionDeck: EXCHANGE_REVIEW_DECK, startDistance: distance });
    const draw = kind => battle.hand.find(id => battle.cards[id].kind === kind);
    const { events } = commitTurn(battle, { ...emptyPlan(), covers: [
      { source: draw('precise'), zone: 7 }, { source: draw('cut'), zone: 4 },
    ] });
    const { exchangeMoves } = FIGHTER_ART.ines;
    const script = scriptFor(events);
    expect(clocks(script)).toEqual(clocks(compileTurn(events, { doctrineArt: true, exchangeMoves })));
    expect(by(script, 'contact')).toHaveLength(6);
    const frames = poses(script);
    for (let i = 1; i < frames.length; i++) expect(frames[i].t - frames[i - 1].t).toBeGreaterThan(.025);
    for (const { shot, zone, t, contactPose } of by(script, 'contact')) {
      const [take, recoil] = exchangeMoves[distance === 'close' && zone === 4 ? 'catch-close-4' : 'catch-' + zone];
      expect(contactPose).toBe(take);
      expect(by(script, 'ordnance').find(c => !c.back && c.shot === shot).contactPose).toBe(take);
      expect(by(script, 'cardContact').find(c => c.shot === shot).pose).toBe(take);
      expect(poses(script).filter(c => c.t >= t).slice(0, 3).map(c => c.pose)).toEqual([take, recoil, 'hero-ward-' + zone]);
    }
  });

  it.each([.042, .11, .17])('keeps ordered poses through a %s s burst and never rewards a miss', gap => {
    const [base] = createEncounter(ENEMIES['ASH-E02'], original, display['ASH-E02']).patterns;
    const pattern = { ...base, releases: base.releases.map((s, i) => ({ ...s, at: gap * i })) };
    const events = [volley('ines', 'mid'), ...[4, 7, 5].map((zone, i) =>
      shot(i, zone, ['guard', 'parry', 'hit'][i], { playerDamage: i === 2 ? 7 : 0,
        visual: { first: !i, pattern, socket: pattern.releases[i] } })), { type: 'turn' }];
    const script = scriptFor(events);
    expect(clocks(script)).toEqual(clocks(compileTurn(events)));
    const [guard, parry, hit] = by(script, 'contact');
    expect(poses(script).filter(p => p.t === guard.t || p.t === parry.t || p.t === hit.t).map(p => p.pose))
      .toEqual(['hero-ward-4', 'hero-ward-7', 'hero-hit-mid']);
    const middle = poses(script).filter(p => p.t > guard.t && p.t < parry.t);
    if (gap === .042) expect(middle).toHaveLength(0);
    if (gap === .17) {
      const crossing = FIGHTER_ART.ines.exchangeMoves['4-7'][1];
      expect(middle.map(p => p.pose)).toEqual(['hero-release-4', crossing]);
      expect(by(script, 'bladeTurn')[0]).toMatchObject({ from: crossing, to: 'hero-ward-7' });
    }
    expect(by(script, 'cardContact').map(c => c.shot)).toEqual([0, 1]);
    expect(by(script, 'bladeTurn').map(c => c.t)).toEqual([parry.t]);
    expect(poses(script).some(c => c.t > hit.t && c.pose.startsWith('hero-release-'))).toBe(false);
  });
});
