import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { chooseRunReward, createRun, equipRunTechnique, equippedTechnique, finishRunStop, nameRunRecipe, readDeckRun, readNamedRecipes, rewardOptions, runBattleMods, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { candidatePlans } from '../../src/melee/engine/bots.js';
import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const arrow = (zone) => ({ weights: { [zone]: 1 }, zone, red: null, profile: 'rush' });
const place = (source, zone) => ({ source, zone });
const cards = (...kinds) => kinds;
const plan = (followup, ...covers) => ({ ...emptyPlan(), followup, covers });
const shot = (zones, state) => { state.intent.shots = zones.map(arrow); return state; };
const followups = (events) => events.filter((e) => e.type === 'followup');

function pilot(fighter, expeditionDeck, options) {
  return createBattle(11, { fighter, expeditionDeck, ...options });
}

describe('expedition follow-up cards', () => {
  it('rushes on two actual contacts in a placed row and ignores repeat hits on the same zone', () => {
    const battle = shot([3, 5, 4], pilot('sera', cards('wide', 'shieldRush', 'wide')));
    const choice = plan('c2', place('c1', 4));
    expect(analysePlan(battle, choice)).toMatchObject({ cost: 3, followup: { possible: true } });
    const outcome = commitTurn(battle, choice);
    expect(outcome.state.distance).toBe('mid');
    expect(followups(outcome.events)).toEqual([expect.objectContaining({ kind: 'shieldRush', zone: 5 })]);
    const cues = compileTurn(outcome.events).cues;
    expect(cues).toContainEqual(expect.objectContaining({ type: 'dash', to: 'mid' }));
    expect(cues).toContainEqual(expect.objectContaining({ type: 'pose', pose: 'hero-shield-drive' }));
    expect(cues).toContainEqual(expect.objectContaining({ type: 'fx', fx: 'shieldDrive', at: 'shield' }));
    shot([3, 3], battle);
    expect(analysePlan(battle, choice).followup.possible).toBe(false);
    expect(followups(commitTurn(battle, choice).events)).toEqual([]);
    expect(analysePlan(battle, { ...choice, move: true }).valid).toBe(false);
  });

  it('gives one first-row discount on the immediately following turn', () => {
    const battle = shot([3, 5], pilot('sera', cards('wide', 'shieldHold', 'shieldLine')));
    const hold = commitTurn(battle, plan('c2', place('c1', 4)));
    expect(hold.state.pilot.opening).toBe('shieldHold');
    expect(hold.state.distance).toBe('far');
    const guard = { ...emptyPlan(), covers: [place('c1', 4), place('c3', 1)] };
    expect(analysePlan(hold.state, guard)).toMatchObject({ valid: true, cost: 3, parryChance: { 1: 0.65, 4: 0.5 } });
    expect(commitTurn(hold.state, guard).state.pilot.opening).toBe(null);
  });

  it('plants Sera after a single parry through a placed row', () => {
    const battle = shot([4], pilot('sera', cards('wide', 'shieldHold+', 'assist'), { run: { techniqueIndex: 1 } }));
    withPrecise(battle);
    const choice = plan('c2', place(PRECISE_SOURCE, 4), place('c1', 4));
    expect(analysePlan(battle, choice)).toMatchObject({ cost: 3, followup: { possible: true } });
    const outcome = commitTurn(battle, choice);
    expect(outcome.state.pilot.opening).toBe('shieldHold');
    const cues = compileTurn(outcome.events).cues;
    expect(cues).toContainEqual(expect.objectContaining({ type: 'fx', fx: 'shieldPlant' }));
    expect(cues.some((cue) => cue.type === 'dash')).toBe(false);
    expect(analysePlan(battle, plan('c2', place(PRECISE_SOURCE, 4))).followup.possible).toBe(false);
  });

  it('reserves exactly one equipped copy outside the hand at its upgraded cost', () => {
    const deck = ['shieldRush+', 'shieldRush+', ...Array(8).fill('wide')];
    const battle = shot([3, 5], pilot('sera', deck, { run: { techniqueIndex: 0 } }));
    expect(battle.pilot.technique).toBe('c1');
    expect(battle.hand).toHaveLength(3);
    expect([...battle.deck, ...battle.hand]).toContain('c2');
    expect([...battle.deck, ...battle.hand]).not.toContain('c1');
    const wide = battle.hand.find((uid) => battle.cards[uid].kind === 'wide');
    const choice = plan('c1', place(wide, 4));
    expect(analysePlan(battle, choice)).toMatchObject({ valid: true, cost: 2, followup: { possible: true } });
    expect(analysePlan(battle, { ...choice, move: true }).valid).toBe(false);
    expect(candidatePlans(battle).some(({ plan, a }) => plan.followup === 'c1' && a.followup.possible)).toBe(true);
    const outcome = commitTurn(battle, choice);
    expect(outcome.state.pilot.technique).toBe('c1');
    expect([...outcome.state.hand, ...outcome.state.deck, ...outcome.state.discard]).not.toContain('c1');
    expect(pilot('ines', deck, { run: { techniqueIndex: 0 } }).pilot.technique).toBeUndefined();
  });

  it('resolves a linked dual-dagger hit once, even with three defended contacts', () => {
    const battle = withPrecise(shot([4, 5, 5], pilot('ines', cards('threadGuard', 'crossRiposte', 'assist'), { startDistance: 'close' })));
    const choice = plan('c2', place(PRECISE_SOURCE, 4), place('c1', 5));
    const preview = analysePlan(battle, choice);
    expect(preview).toMatchObject({ cost: 3, followup: { possible: true }, parryChance: { 4: 1, 5: 0.65 } });
    const outcome = commitTurn(battle, choice);
    expect(followups(outcome.events)).toEqual([expect.objectContaining({ kind: 'crossRiposte', enemyDamage: 12 })]);
    const script = compileTurn(outcome.events);
    const lead = script.cues.find((cue) => cue.fx === 'daggerLead');
    const strike = script.cues.find((cue) => cue.fx === 'crossRiposte');
    expect(lead.t).toBeLessThan(strike.t);
    expect(lead.direction).toBe(-strike.direction);
    expect(script.cues.filter((cue) => cue.type === 'number' && cue.actor === 'archer')).toHaveLength(
      outcome.events.filter((e) => e.enemyDamage > 0).length,
    );
    expect(script.cues.findLast((cue) => cue.type === 'hp').enemy).toBe(outcome.state.enemy.hp);
    shot([4, 4], battle);
    expect(analysePlan(battle, choice).followup.possible).toBe(false);
    expect(followups(commitTurn(battle, choice).events)).toEqual([]);
    battle.pilot = undefined;
    expect(analysePlan(battle, choice).valid).toBe(false);
  });

  it('counts a genuine shadow dodge and applies its one-turn CONNECT bonus', async () => {
    const { encounter } = await loadEncounter('NAIL-N03', 'kiln');
    const battle = pilot('ines', cards('assist', 'shadowStep', 'threadGuard'), { encounter });
    expect(battle.intent.shots.some((entry) => entry.ground)).toBe(true);
    const choice = plan('c2');
    expect(analysePlan(battle, choice)).toMatchObject({ cost: 1, evade: true });
    const outcome = commitTurn(battle, choice);
    expect(followups(outcome.events)).toEqual([expect.objectContaining({ kind: 'shadowStep' })]);
    expect(outcome.state.pilot.opening).toBe('shadowStep');
    const cues = compileTurn(outcome.events).cues;
    expect(cues.find((cue) => cue.pose === 'hero-veil-slide').t).toBeLessThan(cues.find((cue) => cue.kind === 'evade' && cue.type === 'contact').t);
    const skid = cues.filter((cue) => cue.fx === 'shadowSkid');
    expect(skid).toHaveLength(1);
    expect(compileTurn(outcome.events, { reducedMotion: true }).cues.some((cue) => cue.type === 'afterimage' && cue.t === skid[0].t)).toBe(false);
    const linked = analysePlan(withPrecise(outcome.state), { ...emptyPlan(), covers: [place(PRECISE_SOURCE, 4), place('c3', 5)] });
    expect(linked.parryChance[5]).toBeCloseTo(0.8);
  });

  it('clamps the extra hit at a boss phase threshold and does not trigger from a cancelled second shot', async () => {
    const { encounter } = await loadEncounter('BELL-B01', 'gate');
    const battle = withPrecise(shot([4, 5], pilot('ines', cards('assist', 'crossRiposte', 'assist'), { encounter, startDistance: 'close' })));
    battle.enemy.hp = 81;
    battle.rng = 1;
    const choice = plan('c2', place(PRECISE_SOURCE, 4), place('c1', 5));
    const result = commitTurn(battle, choice);
    const [riposte] = followups(result.events);
    expect(riposte?.enemyDamage).toBe(10);
    expect(result.state.enemy).toMatchObject({ hp: 55, phase: 2 });
    expect(compileTurn(result.events).cues).toContainEqual(expect.objectContaining({ type: 'enemyPhase', value: 2 }));

    battle.intent.special = { rule: 'precise', name: '연계 차단 검증' };
    expect(analysePlan(battle, choice).followup.possible).toBe(false);
    expect(followups(commitTurn(battle, choice).events)).toEqual([]);
  });
});

describe('expedition deck checkpoint', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('carries the equipped index through saving, a preceding removal and training', () => {
    const data = new Map();
    vi.stubGlobal('localStorage', { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) });
    const schedule = expeditionBattles(11);
    const start = createRun('sera', 11);
    const run = { ...start, deck: [...start.deck.slice(0, 8), 'shieldRush', 'shieldHold'] };
    expect(equippedTechnique(run).index).toBe(8);
    const equipped = equipRunTechnique(run, 9);
    saveDeckRun(equipped);
    expect(equippedTechnique(readDeckRun('sera')).def.kind).toBe('shieldHold');
    const def = equipRunTechnique(run, null);
    expect(runBattleMods(def, schedule[0])).not.toHaveProperty('techniqueIndex');

    // 덜어내기·단련 open only at the camp before an act boss (보상 리듬 가안)
    const campAt = schedule.findIndex((stop, i) => schedule[i + 1]?.endOfAct);
    const thinned = chooseRunReward({ ...equipped, pending: true, index: campAt }, campAt, schedule[campAt], { remove: 0 });
    expect(equippedTechnique(thinned).index).toBe(8);
    const upgraded = chooseRunReward({ ...thinned, pending: true, index: campAt }, campAt, schedule[campAt], { upgrade: 8 });
    expect(equippedTechnique(upgraded).def).toMatchObject({ kind: 'shieldHold', cost: 0 });
    const replaced = chooseRunReward({ ...equipped, pending: true }, 0, schedule[0], { kind: 'shieldLine', replace: 9 });
    expect(equippedTechnique(replaced).def.kind).toBe('shieldRush');
  });

  it('restores the pending reward, applies one choice, and passes the chosen deck to the next fight', () => {
    const data = new Map();
    vi.stubGlobal('localStorage', { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) });
    const schedule = expeditionBattles(11);
    const run = createRun('sera', 11);
    const win = { player: { hp: 40 }, log: [] };
    const pending = finishRunStop(run, 0, schedule, win);
    saveDeckRun(pending);
    const restored = readDeckRun('sera');
    expect(restored).toEqual(pending);
    expect(rewardOptions(restored, schedule[0]).map((r) => r.kind)).toEqual(['shieldRush', 'shieldHold', 'shieldLine']);
    expect(finishRunStop(restored, 0, schedule, win)).toBe(restored);
    const next = chooseRunReward(restored, 0, schedule[0], { kind: 'shieldRush', replace: 0 });
    expect(next).toMatchObject({ index: 1, pending: false, hp: 40 }); // 체력 이월 (가안): a deck run keeps the fight's damage
    expect(next.deck).toHaveLength(10);
    expect(chooseRunReward(next, 0, schedule[0], { kind: 'shieldHold' })).toBe(next);
    expect(Object.values(pilot('sera', next.deck).cards).map(({ kind }) => kind)).toEqual(next.deck);
    const elite = { ...next, index: 2, pending: true };
    const improved = chooseRunReward(elite, 2, schedule[2], { kind: 'shieldLine' });
    expect(improved.deck).toContain('shieldLine');
    expect(improved.deck).toHaveLength(10);
    expect(readDeckRun('ines')).toBe(null);

    const recorded = finishRunStop(next, 1, schedule, { player: { hp: 30 },
      log: [{ plan: { followup: 'shieldRush', covers: ['wide@4'], mods: [] } }] });
    const named = nameRunRecipe(recorded, recorded.recipes[0].id, '두 번째 벽');
    saveDeckRun({ ...named, finished: true });
    expect(readNamedRecipes('sera')).toMatchObject([{ name: '두 번째 벽' }]);
    expect(readDeckRun('sera')).toBe(null);
  });
});
