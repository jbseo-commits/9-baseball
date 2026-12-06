import { describe, expect, it } from 'vitest';
import { ENEMIES, REGIONS, emptyRoute, openEncounters, readRoute, saveRoute, winEncounter } from '../../src/melee/campaign/route.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { PRECISE_SOURCE, analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const precise = (zone) => ({ source: PRECISE_SOURCE, zone });
const next = (state, additions) => commitTurn(state, { ...emptyPlan(), ...additions });

async function foe(id, startDistance = 'far') {
  const region = REGIONS.find((region) => region.id === ENEMIES[id].family);
  const assets = await loadEncounter(id, region.backdrop);
  return { ...assets, state: createBattle(6, { startDistance, encounter: assets.encounter }) };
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

  it('keeps the authored opening and announces a different deterministic aim on later turns', async () => {
    const { encounter } = await foe('BELL-N01');
    const original = encounter.patterns[0].zones[0];
    function play(seed) {
      let state = createBattle(seed, { encounter });
      const aims = [];
      for (let i = 0; i < 4; i++) {
        const shot = state.intent.shots[0];
        aims.push(shot.zone);
        expect(Object.keys(shot.weights).map(Number)).toEqual([shot.zone]);
        expect(shot.visual.pattern.zones[0]).toBe(shot.zone);
        expect(shot.visual.socket).toEqual(encounter.patterns[0].releases[0]);
        const outcome = next(state, { covers: [precise(shot.zone)] });
        expect(outcome.events.find((event) => event.type === 'shot')).toMatchObject({ zone: shot.zone, kind: 'parry' });
        state = outcome.state;
      }
      return aims;
    }
    const aims = play(6);
    expect(aims[0]).toBe(original);
    expect(aims).toEqual(play(6));
    expect(aims.slice(1).every((zone, i) => zone !== aims[i])).toBe(true);
    expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => play(seed).join())).size).toBeGreaterThan(1);
  });

  it('clamps lethal phase-one counters until the boss changes stance, then resolves marked ground through evasion', async () => {
    const { state } = await foe('BELL-B01', 'close');
    state.enemy.hp = 56;
    const first = next(state, { covers: [precise(4)], finisher: true });
    expect(first.state.enemy).toMatchObject({ hp: 55, phase: 2 });
    expect(compileTurn(first.events).cues.some((cue) => cue.pose === 'transition')).toBe(true);
    expect(first.state.intent.shots[0]).toMatchObject({ ground: true, zone: 6 });
    const bad = next(first.state, { covers: [precise(6)] });
    expect(bad.events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'hit', enemyDamage: 0 });
    const good = next(first.state, { evade: true });
    expect(good.analysis.shots[0]).toMatchObject({ evade: 1, guard: 0, parry: 0 });
    expect(good.state.player.hp).toBe(first.state.player.hp);
    expect(good.state.distance).toBe('close');
    expect(good.state.intent.shots[0]).toMatchObject({ ground: false, visual: { pattern: { release: 'release2' } } });
    expect(analysePlan(good.state, { ...emptyPlan(), evade: true }).valid).toBe(false);
    const response = next(good.state, { covers: [precise(good.state.intent.shots[0].zone)] });
    expect(response.events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'parry' });
    expect(response.state.intent.shots[0].ground).toBe(true);
    const sword = next(response.state, { evade: true });
    expect(sword.state.enemy.hp).toBeLessThan(response.state.enemy.hp);
    expect(sword.events.find(({ type }) => type === 'shot')).toMatchObject({ kind: 'evade' });
    expect(compileTurn(sword.events).cues.some((cue) => cue.pose === 'hero-counter')).toBe(true);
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
    const { state } = await foe('REEL-E01', 'close');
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
    const { state } = await foe('ROOT-E02', 'mid');
    const { events } = next(state, { covers: [precise(1)] });
    const script = compileTurn(events);
    const launches = script.cues.filter((cue) => cue.type === 'ordnance' && !cue.back);
    expect(launches).toHaveLength(3);
    for (const shot of launches) expect(shot.t - launches[0].t).toBeCloseTo(shot.visual.socket.at);
  });
});
