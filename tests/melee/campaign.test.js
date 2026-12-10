import { describe, expect, it } from 'vitest';
import { ENEMIES, REGIONS, emptyRoute, openEncounters, readRoute, saveRoute, winEncounter } from '../../src/melee/campaign/route.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { RUN_TUNING, TUNING, analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { defenseBeats } from '../../src/melee/stage/defense-flow.js';
import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';

const precise = (zone) => ({ source: PRECISE_SOURCE, zone });
const next = (state, additions) => commitTurn(
  additions.covers?.some((card) => card.source === PRECISE_SOURCE) ? withPrecise(structuredClone(state)) : state,
  { ...emptyPlan(), ...additions },
);

async function foe(id, startDistance = 'far') {
  const region = REGIONS.find((region) => region.id === ENEMIES[id].family);
  const assets = await loadEncounter(id, region.backdrop);
  return { ...assets, state: createBattle(6, { startDistance, encounter: assets.encounter }) };
}

function withMove(state, index, special = false) {
  const track = special ? 'special' : 'normal';
  const turn = special ? 4 : 1;
  const prepared = { ...state, turn, intent: { draws: { [track]: { remaining: [index] } } } };
  return { ...prepared, intent: encounterIntent(prepared) };
}

function signature({ shots }) {
  return JSON.stringify(shots.map((shot) => [
    shot.zone, shot.red, shot.profile, shot.ground ? shot.visual.pattern.zones : [],
    !!shot.visual.returning,
  ]));
}

const shadeZones = [3, 5, 8, 4, 8, 3];

function ashOpening(state, options = {}) {
  const { phase = 2, turn = 8, pressure = 2, stagger = false, specials = { lastSpecialTurn: turn - 1, lastSpecialPhase: 2 } } = options;
  const prepared = { ...state, turn, pilot: { ...state.pilot, pressure }, enemy: { ...state.enemy, phase, techStagger: stagger },
    intent: { draws: { normal: { last: 1, remaining: [2] }, ...specials } } };
  return { ...prepared, intent: encounterIntent(prepared) };
}

describe('melee expedition', () => {
  it('offers all 80 fighters across alternative branches and lets only a region boss unlock the next area', () => {
    let route = emptyRoute();
    const accessible = new Set();
    for (const [index, region] of REGIONS.entries()) {
      expect(openEncounters(route, index + 1)).toEqual([]);
      expect(winEncounter(route, index, region.rows[3][0])).toBe(route);
      for (const row of region.rows) {
        expect(openEncounters(route, index)).toEqual(row);
        row.forEach((id) => accessible.add(id));
        route = winEncounter(route, index, row[0]);
      }
      expect(route.region).toBe(index + 1);
      expect(openEncounters(route, index)).toEqual(region.rows.flat());
    }
    expect([...accessible].sort()).toEqual(Object.keys(ENEMIES).sort());
    expect(accessible.size).toBe(80);
  });

  it('loads all 80 ranged profiles with readable attacks and stable art cues at all three distances', async () => {
    for (const id of Object.keys(ENEMIES)) {
      const { encounter, art } = await foe(id);
      expect(ENEMIES[id].combatRole).toBe('ranged');
      expect(ENEMIES[id].status.playableApplied).toBe(true);
      expect(art.url).toBeTruthy();
      expect(art.clip('hurt').total).toBeGreaterThan(0);
      expect(art.clip('defeat').total).toBeGreaterThan(0);
      if (encounter.tier === 'boss') {
        expect(art.clip('transition').total).toBeGreaterThan(0);
        expect(art.clip('phase2Idle').loop).toBe(true);
        expect(encounter.patterns.some((pattern) => pattern.phase === 2)).toBe(true);
      }
      for (const startDistance of ['far', 'mid', 'close']) {
        const battle = createBattle(6, { encounter, startDistance });
        const shot = battle.intent.shots[0];
        const plan = shot.ground ? { evade: true } : { covers: [precise(shot.zone)] };
        const { events } = next(battle, plan);
        const impact = events.find((event) => event.type === 'shot');
        expect(impact, id).toMatchObject({ zone: shot.zone, kind: shot.ground ? 'evade' : 'parry' });
        const script = compileTurn(events);
        expect(script.cues.some((cue) => cue.type === 'ground' || cue.type === 'ordnance')).toBe(true);
        for (const cue of script.cues.filter((cue) => cue.actor === 'archer' && !cue.pose?.startsWith('archer-') && cue.type === 'pose')) {
          expect(art.clip(cue.pose), `${id}/${cue.pose}`).toBeDefined();
        }
      }
    }
  });

  it('restores only reachable stops from its namespaced route save', () => {
    let serialized;
    const storage = {
      getItem: (key) => { expect(key).toBe('melee:expedition:v1'); return serialized; },
      setItem: (key, value) => { expect(key).toBe('melee:expedition:v1'); serialized = value; },
    };
    const route = winEncounter(emptyRoute(), 0, 'BELL-N02');
    saveRoute(route, storage);
    expect(readRoute(storage)).toEqual(route);
    serialized = JSON.stringify({ BELL: ['BELL-N02', 'BELL-B01'], KITE: ['KITE-N01'] });
    expect(readRoute(storage)).toEqual(route);
    serialized = 'broken';
    expect(readRoute(storage)).toEqual(emptyRoute());
  });

  it('draws every standard move once per seeded cycle before reusing one', async () => {
    const { encounter } = await foe('BELL-N01');
    function play(seed) {
      let state = createBattle(seed, { encounter });
      const sequence = [];
      for (let turn = 1; turn <= 7; turn++) {
        state = { ...state, turn, intent: turn === 1 ? null : state.intent };
        state.intent = encounterIntent(state);
        sequence.push(state.intent.patternId);
      }
      return sequence;
    }
    const sequence = play(6);
    expect(sequence).toEqual(play(6));
    expect(new Set(sequence.slice(0, 3)).size).toBe(3);
    expect(new Set(sequence.slice(3, 6)).size).toBe(3);
    expect(sequence.slice(1).every((pattern, i) => pattern !== sequence[i])).toBe(true);
    expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => play(seed).join())).size).toBeGreaterThan(1);
  });

  it('clamps lethal phase-one counters until the boss changes stance, then resolves marked ground through evasion', async () => {
    const boss = await foe('BELL-B01', 'close');
    const state = withMove(boss.state, 0);
    state.enemy.hp = 56;
    const first = next(state, { covers: [precise(4)], finisher: true });
    expect(first.state.enemy).toMatchObject({ hp: 55, phase: 2 });
    expect(compileTurn(first.events).cues.some((cue) => cue.pose === 'transition')).toBe(true);
    const marked = withMove(first.state, 3);
    expect(marked.intent.shots[0]).toMatchObject({ ground: true, zone: 6 });
    const bad = next(marked, { covers: [precise(6)] });
    expect(bad.events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'hit', enemyDamage: 0 });
    const good = next(marked, { evade: true, covers: [precise(marked.intent.shots[1].zone)] });
    expect(good.analysis.shots[0]).toMatchObject({ evade: 1, guard: 0, parry: 0 });
    expect(good.state.player.hp).toBe(first.state.player.hp);
    expect(good.state.distance).toBe('close');
    expect(good.state.enemy.hp).toBeLessThan(first.state.enemy.hp);
    expect(good.events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'evade' });
    const close = withMove(good.state, 3);
    const sword = next(close, { evade: true });
    expect(compileTurn(sword.events).cues.some((cue) => cue.pose === 'hero-counter')).toBe(true);
  });

  it('forecasts clear movement when a parry forces the boss to cancel the second shot', async () => {
    const { state } = await foe('BELL-B01', 'mid');
    state.enemy.hp = Math.floor(state.enemy.maxHp / 2) + 1;
    state.intent.shots = [4, 5].map((zone) => ({ zone, weights: { [zone]: 1 }, profile: 'rush', red: null }));
    const choice = { ...emptyPlan(), move: true, covers: [precise(4)] };
    expect(analysePlan(withPrecise(state), choice).moveChance).toBe(1);
    const { state: after, events } = commitTurn(state, choice);
    expect(events).toContainEqual({ type: 'cancel', index: 1 });
    expect(after).toMatchObject({ distance: 'close', player: { hp: 100 }, enemy: { phase: 2 } });
  });

  it('announces a guard-piercing shot before commit and preserves the precise answer', async () => {
    let { state } = await foe('BELL-E02');
    state = next(next(state, {}).state, {}).state;
    const { red } = state.intent.shots[0];
    expect(red).toBe(state.intent.shots[0].zone);
    expect(analysePlan(state, emptyPlan()).shots[0]).toMatchObject({ guard: 0, parry: 0, target: red });
    expect(next(state, { covers: [precise(red)] }).events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'parry', red: true });
  });

  it('announces coming and returning contacts as distinct events and interrupts them on a finisher', async () => {
    const encounter = await foe('REEL-E01', 'close');
    const native = encounter.encounter.moves.findIndex(({ beats }) => beats.length === 1 && beats[0].kind === 'native');
    const state = withMove(encounter.state, native);
    expect(state.intent.shots.map(({ zone }) => zone)).toEqual([3, 5]);
    const finish = next(state, { covers: [precise(3)], finisher: true });
    expect(finish.events.some((event) => event.type === 'cancel' && event.index === 1)).toBe(true);
    const regular = next(state, { covers: [precise(3)] });
    const launches = compileTurn(regular.events).cues.filter((cue) => cue.type === 'ordnance');
    expect(launches.map(({ zone }) => zone)).toEqual([3, 5]);
    expect(launches[1].visual.returning).toBe(true);
    expect(launches[1].t - launches[0].t).toBeCloseTo(0.29);
    expect(launches[1].dur).toBeCloseTo(0.14);
  });

  it('keeps the live three-shot release intervals anchored to the authored frames', async () => {
    const encounter = await foe('ROOT-E02', 'mid');
    const native = encounter.encounter.moves.findIndex(({ beats }) => beats.length === 1 && beats[0].kind === 'native');
    const state = withMove(encounter.state, native);
    const { events } = next(state, { covers: [precise(1)] });
    const script = compileTurn(events);
    const launches = script.cues.filter((cue) => cue.type === 'ordnance' && !cue.back);
    expect(launches).toHaveLength(3);
    for (const shot of launches) expect(shot.t - launches[0].t).toBeCloseTo(shot.visual.socket.at);
  });

  it('offers the long shade once, on the first ordinary phase-two turn of the Ash expedition boss', async () => {
    const { state, encounter } = await foe('ASH-B01');
    const phaseOne = ashOpening(state, { phase: 1 });
    const standalone = ashOpening(state, { pressure: 0 });
    const special = ashOpening(state, { specials: { lastSpecialTurn: 4, lastSpecialPhase: 1 } });
    const stagger = ashOpening(state, { stagger: true });
    for (const battle of [phaseOne, standalone, special, stagger]) {
      expect(battle.intent.draws.ashShadeShown).toBeUndefined();
      expect(battle.intent.shots.length).toBeLessThan(6);
    }
    expect(special.intent.special?.tier).toBe('boss');
    expect(stagger.intent.shots).toHaveLength(1);
    const { intent } = ashOpening(state);
    expect(intent).toMatchObject({ patternId: 'ASH-B01:normal:2', label: '재등 그늘', special: null,
      draws: { ashShadeShown: true, normal: { last: 1, remaining: [2] } } });
    expect(intent.shots.map(({ zone }) => zone)).toEqual(shadeZones);
    expect(intent.shots.map(({ red }) => red)).toEqual([null, null, null, null, null, 3]);
    expect(ashOpening(state, { turn: 9 }).intent.shots.map(({ red }) => red)).toEqual([null, 5, null, null, null, 3]);
    const ordinary = ashOpening(state, { specials: { ...intent.draws, lastSpecialTurn: 7 } }).intent;
    expect(ordinary).toMatchObject({ label: '바람 탄 잿불', draws: { normal: { remaining: [] } } });
    expect(ordinary.shots).toHaveLength(3);
    expect(encounter.moves).toHaveLength(5);
    expect(encounter.specials).toHaveLength(2);
  });

  it('plays each long shade contact at its matching release, including a partial or cracked guard', async () => {
    const { art, encounter } = await foe('ASH-B01');
    const battle = ashOpening(createBattle(6, { fighter: 'sera', startDistance: 'mid', encounter,
      expeditionDeck: ['wide+8', 'assist', 'heavy'], run: { pressure: 2 } }));
    const wide = battle.hand.find((source) => battle.cards[source].kind === 'wide');
    const covered = next(battle, { covers: [precise(3), { source: wide, zone: 4 }] });
    const contacts = covered.events.filter(({ type }) => type === 'shot');
    expect(contacts.map(({ zone }) => zone)).toEqual(shadeZones);
    expect(contacts.map(({ playerDamage }) => playerDamage)).toEqual([0, 0, 0, 0, 0, 0]);
    expect([...defenseBeats(covered.events, covered.events[0].defense).values()].map(({ rhythm }) => rhythm))
      .toEqual(['quick', 'quick', 'plant', 'quick', 'quick', 'close']);

    const script = compileTurn(covered.events);
    const launches = script.cues.filter(({ type, back }) => type === 'ordnance' && !back);
    const impacts = script.cues.filter(({ type }) => type === 'contact');
    const releases = script.cues.filter(({ type, pose }) => type === 'pose' && pose === 'release2');
    const { bow: { x, y } } = art.pointsAt('release2', 0);
    const time = (seconds) => Math.round(seconds * 1000) / 1000;
    expect(launches.map(({ shot, zone, visual, t, dur }) => [shot, zone, visual.socket.point, time(t + dur)]))
      .toEqual(impacts.map(({ shot, zone, t }) => [shot, zone, [x, y], t]));
    expect(releases.map(({ t }) => t)).toEqual(launches.map(({ t }) => t));
    const reflected = script.cues.filter(({ type, back }) => type === 'ordnance' && back);
    expect(reflected.map(({ shot }) => shot)).toEqual(impacts.filter(({ kind }) => kind === 'parry').map(({ shot }) => shot));
    expect(script.cues.filter(({ type }) => type === 'hp').at(-1)).toMatchObject({ player: covered.state.player.hp, enemy: covered.state.enemy.hp });
    expect(script.duration).toBeGreaterThan(3);
    expect(script.duration).toBeLessThan(5);
    expect(compileTurn(covered.events, { reducedMotion: true }).cues.filter(({ type }) => type === 'contact')).toEqual(impacts);

    const cracked = next(battle, { covers: [{ source: wide, zone: 4 }] });
    const hit = cracked.events.filter(({ type }) => type === 'shot').at(-1);
    expect(hit).toMatchObject({ zone: 3, kind: 'hit', pierceGuard: true, playerDamage: 8 });
    expect(compileTurn(cracked.events).cues.some(({ fx }) => fx === 'guardHeavy')).toBe(true);
    const partial = next(battle, { covers: [precise(3)] });
    expect(partial.events.filter(({ type, kind }) => type === 'shot' && kind === 'hit').map(({ index }) => index)).toEqual([1, 2, 3, 4]);
  });

  it('does not launch the rest of the long shade after an ilseom or an early defeat', async () => {
    const { state } = await foe('ASH-B01', 'close');
    const battle = ashOpening(state);
    const finish = next(battle, { covers: [precise(3)], finisher: true });
    expect(finish.events.filter(({ type }) => type === 'cancel').map(({ index }) => index)).toEqual([1, 2, 3, 4, 5]);
    const lost = next({ ...battle, player: { ...battle.player, hp: 1 } }, {});
    expect(lost.state.phase).toBe('lost');
    for (const outcome of [finish, lost]) {
      const script = compileTurn(outcome.events);
      expect(script.cues.filter(({ type, back }) => type === 'ordnance' && !back).map(({ shot }) => shot)).toEqual([0]);
      expect(script.cues.filter(({ type }) => type === 'contact').map(({ shot }) => shot)).toEqual([0]);
      expect(script.cues.filter(({ type, pose }) => type === 'pose' && pose === 'release2')).toHaveLength(1);
    }
    expect(compileTurn(lost.events).cues.find(({ type }) => type === 'result')).toMatchObject({ result: 'lost' });
  });

  it('gives all 80 enemies distinct, playable attack sequences in every form', async () => {
    for (const id of Object.keys(ENEMIES)) {
      const { encounter, state, art } = await foe(id);
      expect(encounter.moves, id).toHaveLength(encounter.tier === 'normal' ? 3 : 5);
      expect(encounter.specials, id).toHaveLength(encounter.tier === 'boss' ? 2 : 0);
      for (const phase of encounter.tier === 'boss' ? [1, 2] : [1]) {
        const form = { ...state, enemy: { ...state.enemy, phase } };
        const standard = encounter.moves.map((_, i) => withMove(form, i).intent);
        const specials = encounter.specials.map((_, i) => withMove(form, i, true).intent);
        const intents = [...standard, ...specials];
        expect(new Set(intents.map(signature)).size, `${id} phase ${phase}`).toBe(intents.length);
        for (const intent of intents) {
          expect(intent.shots.length, intent.label).toBeGreaterThan(0);
          expect(intent.shots.filter((shot) => shot.red != null).length, intent.label).toBeLessThanOrEqual(1);
          for (const shot of intent.shots) {
            expect(Object.keys(shot.weights).map(Number)).toEqual([shot.zone]);
            expect(shot.zone).toBeGreaterThanOrEqual(0);
            expect(shot.zone).toBeLessThan(9);
            const { pattern } = shot.visual;
            expect(pattern.phase, intent.label).toBe(phase);
            for (const clip of [pattern.tell, pattern.release, pattern.recovery]) expect(art.clip(clip)).toBeDefined();
          }
        }
      }
    }
  });

  it('draws both boss specials with a regular turn between and preserves the standard bag', async () => {
    let { state } = await foe('BELL-B01');
    const pools = { normal: [], special: [] };
    let previousSpecial = false;
    for (let turn = 1; turn <= 14; turn++) {
      state = { ...state, turn, intent: turn === 1 ? null : state.intent };
      state.intent = encounterIntent(state);
      expect(previousSpecial && !!state.intent.special).toBe(false);
      const key = state.intent.special ? 'special' : 'normal';
      pools[key].push(state.intent.patternId);
      previousSpecial = !!state.intent.special;
    }
    expect(new Set(pools.normal.slice(0, 5)).size).toBe(5);
    expect(new Set(pools.special.slice(0, 2)).size).toBe(2);
    expect(new Set(pools.special.slice(2, 4)).size).toBe(2);
  });

  it('warns of a different boss special in the new form after its first interlude', async () => {
    let { state } = await foe('BELL-B01');
    const onTurn = (battle, turn) => {
      const prepared = { ...battle, turn };
      return { ...prepared, intent: encounterIntent(prepared) };
    };
    state = onTurn(state, 2);
    const first = state.intent.special.name;
    state = onTurn({ ...state, enemy: { ...state.enemy, phase: 2 } }, 3);
    expect(state.intent.special).toBeNull();
    state = onTurn(state, 4);
    expect(state.intent.special.name).not.toBe(first);
    expect(state.intent.shots.every((shot) => shot.visual.pattern.phase === 2)).toBe(true);
  });

  it('gives every elite a breakable turn-two signature drawn from its authored bag', async () => {
    for (const enemy of Object.values(ENEMIES).filter(({ tier }) => tier === 'elite')) {
      const { state } = await foe(enemy.id);
      const prepared = { ...state, turn: 2 };
      const intent = encounterIntent(prepared);
      const { rule, name, tier } = intent.special;
      const signatureIndex = prepared.encounter.signature[0];
      expect(tier).toBe('elite');
      expect(state.intent.label, enemy.id).not.toBe(name);
      expect(intent.draws.normal.remaining).not.toContain(signatureIndex);
      expect(intent.shots.length, enemy.id).toBeGreaterThanOrEqual(3);
      expect(intent.shots.at(-1)).toMatchObject({ red: intent.shots.at(-1).zone });
      expect(intent.shots[0].ground).toBe(rule === 'evade');
      if (rule === 'connect') expect(intent.shots[0].red).toBeNull();
      expect(encounterIntent(prepared)).toEqual(intent);
    }
  });

  it('requires CONNECT to touch the first attack and stages the failure without swallowing contacts', async () => {
    const { state } = await foe('BELL-E02');
    state.turn = 2;
    state.intent = encounterIntent(state);
    const lead = state.intent.shots[0].zone;
    const cover = Object.keys(state.cards).filter((uid) => state.cards[uid].kind === 'assist');
    state.hand = [...cover, PRECISE_SOURCE];
    const missed = next(state, { covers: [precise(lead), { source: cover[0], zone: 4 }, { source: cover[1], zone: 7 }] });
    expect(missed.analysis).toMatchObject({ connect: 1, interrupt: false });
    expect(missed.events.filter((event) => event.type === 'shot')).toHaveLength(state.intent.shots.length);
    const failureCues = compileTurn(missed.events).cues;
    expect(failureCues.some((cue) => cue.text === state.intent.special.name)).toBe(true);
    expect(failureCues.some((cue) => cue.text === '연계 격발')).toBe(true);
    const linked = next(state, { covers: [precise(lead), { source: cover[0], zone: lead + 1 }] });
    expect(linked.analysis.interrupt).toBe(true);
    expect(linked.events.filter((event) => event.type === 'cancel' && event.special)).toHaveLength(2);
    expect(linked.state.enemy.staggered).toBe(true);
    expect(analysePlan(linked.state, emptyPlan()).baseChance).toBeCloseTo(TUNING.baseParry + TUNING.staggerParry);
    expect(next(linked.state, {}).state.enemy.staggered).toBeUndefined();
  });

  it('gives the bell relic energy for an actual interruption, for one turn', async () => {
    const { encounter } = await foe('BELL-E01');
    const state = createBattle(6, { encounter, fighter: 'sera', expeditionDeck: Array(8).fill('assist'),
      run: { relics: ['fractured-bell'] } });
    state.turn = 2;
    state.intent = encounterIntent(state);
    expect(state.energy).toBe(TUNING.energy);
    const bent = next(state, { covers: [precise(state.intent.shots[0].zone)] }).state;
    expect(bent.energy).toBe(TUNING.energy + RUN_TUNING.bellEnergy);
    expect(next(bent, {}).state.energy).toBe(TUNING.energy);
  });

  it.each([
    ['BELL-B01', 0, 'parry'],
    ['BELL-B01', 1, 'evade'],
    ['SCRIPT-B01', 0, 'parry'],
  ])('interrupts later contacts with a successful special response from %s', async (id, index, kind) => {
    const boss = await foe(id);
    const state = withMove(boss.state, index, true);
    const lead = state.intent.shots[0];
    const plan = lead.ground ? { evade: true } : { covers: [precise(lead.zone)] };
    if (state.intent.special.rule === 'connect') {
      const assist = Object.keys(state.cards).find((key) => state.cards[key].kind === 'assist');
      if (!state.hand.includes(assist)) state.hand.push(assist);
      plan.covers.push({ source: assist, zone: lead.zone - 1 });
    }
    const failure = next(state, {});
    expect(failure.events.filter((event) => event.type === 'shot')).toHaveLength(state.intent.shots.length);
    expect(failure.events.some((event) => event.type === 'interrupt')).toBe(false);
    const success = next(state, plan);
    expect(success.analysis.interrupt).toBe(true);
    expect(success.events.filter((event) => event.type === 'shot')).toMatchObject([{ kind }]);
    expect(success.events.filter((event) => event.type === 'cancel')).toHaveLength(state.intent.shots.length - 1);
    expect(success.events.some((event) => event.type === 'interrupt')).toBe(true);
    expect(compileTurn(success.events).cues.some((cue) => cue.text === '연계 차단!')).toBe(true);
  });
});
