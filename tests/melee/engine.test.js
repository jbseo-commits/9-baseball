import { describe, expect, it } from 'vitest';
import {
  ARCHER, CARD_DEFS, FIGHTERS, PATTERNS, RETREAT_PATTERNS, RUN_TUNING, TUNING, ZONE_IDS,
  analysePlan, commitTurn, createBattle, emptyPlan, hitDamage, piercingGuardDamage, isOrthogonal, shapeCells,
} from '../../src/melee/engine/index.js';
import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { STRATEGIES, candidatePlans } from '../../src/melee/engine/bots.js';

// Helpers -------------------------------------------------------------------------------------------
const clone = (v) => structuredClone(v);

/** A battle whose hand and intent are set by the test; the rest comes from a real seed. */
function staged({ hand = [], distance = 'far', shots, retreat = false, energy = TUNING.energy, aim = 0, seed = 7 } = {}) {
  const s = createBattle(seed, { fatigue: false });
  s.cards = {};
  hand.forEach((kind, i) => { s.cards[`h${i}`] = { uid: `h${i}`, kind }; });
  s.hand = hand.map((_, i) => `h${i}`);
  s.deck = [];
  s.discard = [];
  s.distance = distance;
  s.energy = energy;
  s.enemy.aim = aim;
  s.closeTurns = retreat ? 1 : 0;
  s.intent = {
    patternId: 'test', label: 'test', distance, retreat, aim,
    shots: shots ?? [{ weights: { 4: 1 }, profile: 'rush', red: null }],
  };
  return withPrecise(s);
}
const shot = (weights, red = null) => ({ weights: Object.fromEntries(Object.entries(weights).map(([k, v]) => [String(k), v])), profile: 'rush', red });
const plan = (p) => ({ ...emptyPlan(), ...p });

// Zones and shapes -------------------------------------------------------------------------------------
describe('melee zones', () => {
  it('clips shapes at the body edge instead of wrapping', () => {
    expect(shapeCells('row', 4)).toEqual([3, 4, 5]);
    expect(shapeCells('row', 0)).toEqual([0, 1, 2]);
    expect(shapeCells('cross', 4)).toEqual([1, 3, 4, 5, 7]);
    expect(shapeCells('cross', 0)).toEqual([0, 1, 3]);
    expect(shapeCells('cross', 8)).toEqual([5, 7, 8]);
    expect(shapeCells('point', 6)).toEqual([6]);
    expect(shapeCells('row', 9)).toEqual([]);
  });

  it('treats only orthogonal neighbours as CONNECT links', () => {
    expect(isOrthogonal(4, 1)).toBe(true);
    expect(isOrthogonal(4, 5)).toBe(true);
    expect(isOrthogonal(4, 0)).toBe(false);
    expect(isOrthogonal(2, 3)).toBe(false); // row wrap is not adjacency
    expect(isOrthogonal(4, 4)).toBe(false);
  });

  it('every pattern weight set sums to 1 and stays on the body', () => {
    const all = [...Object.values(PATTERNS).flat(), ...RETREAT_PATTERNS];
    for (const p of all) for (const s of p.shots) {
      const sum = Object.values(s.weights).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 6);
      for (const z of Object.keys(s.weights)) expect(ZONE_IDS).toContain(Number(z));
    }
  });

  it('closer ranges aim at fewer zones per volley (doc §5.1: far 7–9, mid 5, close 3)', () => {
    const per = (d) => PATTERNS[d].map((p) => new Set(p.shots.flatMap((s) => Object.keys(s.weights))).size);
    for (const n of per('far')) expect(n).toBeGreaterThanOrEqual(7);
    for (const n of per('mid')) expect(n).toBe(5);
    for (const n of per('close')) expect(n).toBe(3);
    expect(hitDamage('close', false)).toBeGreaterThan(hitDamage('mid', false));
    expect(hitDamage('mid', false)).toBeGreaterThan(hitDamage('far', false));
  });
});

// Plan analysis ---------------------------------------------------------------------------------------
describe('melee plan analysis', () => {
  it('orders the precise catch first and counts CONNECT once per orthogonal pair', () => {
    const s = staged({ hand: ['assist', 'assist'], energy: 3 });
    const a = analysePlan(s, plan({ covers: [{ source: 'h0', zone: 1 }, { source: PRECISE_SOURCE, zone: 4 }, { source: 'h1', zone: 7 }] }));
    expect(a.valid).toBe(true);
    expect(a.covers.map((c) => c.zone)).toEqual([4, 1, 7]); // precise main first, rest in placement order
    expect(a.connect).toBe(1); // 4-1 links, 1-7 is not adjacent
    expect(a.baseChance).toBeCloseTo(TUNING.baseParry + TUNING.connectBonus);
    expect(a.parryChance[4]).toBe(1);
    expect(a.parryChance[1]).toBeCloseTo(a.baseChance);
    expect(a.parryChance[0]).toBe(0);
  });

  it('never adds CONNECT for the same zone or a repeated pair', () => {
    const s = staged({ hand: ['assist', 'assist'], energy: 3 });
    const same = analysePlan(s, plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }, { source: 'h0', zone: 4 }] }));
    expect(same.connect).toBe(0);
    const back = analysePlan(s, plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }, { source: 'h0', zone: 5 }, { source: 'h1', zone: 4 }] }));
    expect(back.connect).toBe(1);
  });

  it('reports errors instead of throwing for illegal plans', () => {
    const s = staged({ hand: ['wide', 'cut', 'heavy'], energy: 3 });
    expect(analysePlan(s, plan({ covers: [{ source: 'h0', zone: 4 }, { source: 'h1', zone: 4 }] })).errors).toContain('기력이 부족합니다.');
    expect(analysePlan(s, plan({ covers: [{ source: 'zz', zone: 4 }] })).valid).toBe(false);
    expect(analysePlan(s, plan({ covers: [{ source: 'h0', zone: 4 }, { source: 'h0', zone: 1 }] })).errors).toContain('같은 카드를 두 번 놓을 수 없습니다.');
    expect(analysePlan(s, plan({ covers: [{ source: 'h2', zone: 4 }] })).valid).toBe(false); // a mod is not a cover
    expect(analysePlan(s, plan({ finisher: true })).errors).toContain('일섬은 밀착에서만 걸 수 있습니다.');
    const close = staged({ hand: [], distance: 'close', retreat: true, energy: 3 });
    expect(analysePlan(close, plan({ finisher: true, move: true })).errors).toContain('일섬과 추격은 함께 걸 수 없습니다.');
    const closeNoRetreat = staged({ hand: [], distance: 'close', energy: 3 });
    expect(analysePlan(closeNoRetreat, plan({ move: true })).valid).toBe(false);
  });

  it('caps the number of covers', () => {
    const s = staged({ hand: ['assist', 'assist', 'assist'], energy: 9 });
    const a = analysePlan(s, plan({ covers: [PRECISE_SOURCE, 'h0', 'h1', 'h2'].map((source, i) => ({ source, zone: i })) }));
    expect(a.errors.some((e) => e.includes(`최대 ${TUNING.maxCovers}장`))).toBe(true);
  });

  it('fully answers a red shot with precise and predicts reduced damage for a wide guard', () => {
    const s = staged({ hand: ['wide'], shots: [shot({ 4: 1 }, 4)] });
    const wide = analysePlan(s, plan({ covers: [{ source: 'h0', zone: 4 }] }));
    expect(wide.shots[0]).toMatchObject({ red: true, guard: 0, parry: 0, mitigated: true });
    const precise = analysePlan(s, plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }] }));
    expect(precise.shots[0]).toMatchObject({ red: true, guard: 1, parry: 1 });
  });

  it('draws precise instead of granting it and limits drawn catches to one per turn', () => {
    for (const fighter of FIGHTERS) {
      expect(fighter.startDeck).toHaveLength(10);
      expect(fighter.startDeck.filter((kind) => kind === 'precise')).toHaveLength(2);
    }
    const inventory = createBattle(1, { expeditionDeck: ['precise', 'precise+', 'wide'] });
    const [a, b] = inventory.hand.filter((uid) => inventory.cards[uid].kind === 'precise');
    expect(a && b).toBeTruthy();
    const both = plan({ covers: [{ source: a, zone: 4 }, { source: b, zone: 5 }] });
    expect(analysePlan(inventory, both).errors).toContain('정밀 받기는 한 턴에 한 장만 놓을 수 있습니다.');
    const plus = inventory.hand.find((id) => inventory.cards[id].plus);
    expect(analysePlan(inventory, plan({ covers: [{ source: plus, zone: 4 }] })).cost).toBe(0);
    inventory.hand = inventory.hand.filter((uid) => uid !== a);
    inventory.discard.push(a);
    expect(analysePlan(inventory, plan({ covers: [{ source: a, zone: 4 }] })).errors).toContain('손패에 없는 카드입니다.');
    expect(candidatePlans(inventory, { allowPrecise: false }).some(({ plan }) => plan.covers.some(({ source }) => source === b))).toBe(false);
  });
});

// Resolution ------------------------------------------------------------------------------------------
describe('melee resolution', () => {
  it('a guard takes no damage and deals none; only a parry hurts the archer', () => {
    // CONNECT 0 → base chance; force guard by picking a seed path where the roll fails: use many seeds.
    let guards = 0, parries = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = staged({ hand: ['assist'], shots: [shot({ 1: 1 })], seed });
      s.rng = seed * 7919;
      const { events } = commitTurn(s, plan({ covers: [{ source: 'h0', zone: 1 }] }));
      const e = events.find((x) => x.type === 'shot');
      if (e.kind === 'guard') { guards++; expect(e.playerDamage).toBe(0); expect(e.enemyDamage).toBe(0); }
      if (e.kind === 'parry') { parries++; expect(e.playerDamage).toBe(0); expect(e.enemyDamage).toBe(ARCHER.counter.far); }
      expect(e.kind).not.toBe('hit');
    }
    expect(guards).toBeGreaterThan(0);
    expect(parries).toBeGreaterThan(0);
  });

  it('an uncovered zone is hit for distance damage plus aim', () => {
    const s = staged({ shots: [shot({ 4: 1 })], aim: 2 });
    const { events, state } = commitTurn(s, emptyPlan());
    const e = events.find((x) => x.type === 'shot');
    expect(e.kind).toBe('hit');
    expect(e.playerDamage).toBe(hitDamage('far', false, 2));
    expect(state.player.hp).toBe(TUNING.playerHp - e.playerDamage);
  });

  it('the precise catch always parries and adds its bonus', () => {
    const s = staged({ hand: ['stance', 'heavy'], distance: 'mid', shots: [shot({ 4: 1 })] });
    const { events } = commitTurn(s, plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }], mods: ['h0', 'h1'] }));
    const e = events.find((x) => x.type === 'shot');
    expect(e).toMatchObject({ kind: 'parry', precise: true, heavy: true });
    expect(e.enemyDamage).toBe(ARCHER.counter.mid + CARD_DEFS.stance.preciseBonus + CARD_DEFS.heavy.counterBonus);
  });

  it('a parry is marked heavy only when a 강반격 card is in play (the stage plays its own cut)', () => {
    const plain = commitTurn(staged({ hand: ['stance'], distance: 'mid', shots: [shot({ 4: 1 })] }),
      plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }], mods: ['h0'] })).events.find((x) => x.type === 'shot');
    expect(plain).toMatchObject({ kind: 'parry', heavy: false });
    const unguarded = commitTurn(staged({ hand: ['heavy'], shots: [shot({ 4: 1 })] }), plan({ mods: ['h0'] })).events.find((x) => x.type === 'shot');
    expect(unguarded).toMatchObject({ kind: 'hit', heavy: false });
  });

  it('a covered red shot hits through a wide guard at reduced damage', () => {
    const s = staged({ hand: ['wide'], shots: [shot({ 4: 1 }, 4)] });
    const e = commitTurn(s, plan({ covers: [{ source: 'h0', zone: 4 }] })).events.find((x) => x.type === 'shot');
    expect(e).toMatchObject({ kind: 'hit', red: true, pierceGuard: true, playerDamage: piercingGuardDamage(s), enemyDamage: 0 });
  });

  it('discards precise with the hand and adds fatigue at the first reshuffle in a standard battle', () => {
    let state = createBattle(7);
    state.enemy.hp = 999;
    state.player.hp = 999;
    const first = [...state.hand];
    for (let i = 0; i < 3; i++) {
      state.intent.shots = [shot({ 4: 1 })];
      const { state: next, events } = commitTurn(state, emptyPlan());
      const fatigue = events.find((event) => event.type === 'fatigue');
      if (i === 0) expect(next.discard).toEqual(first);
      if (i < 2) expect(fatigue).toBeUndefined();
      else expect(fatigue).toMatchObject({ count: 1, damage: RUN_TUNING.fatigue });
      state = next;
    }
  });

  it('preview odds match resolution frequencies (Monte Carlo)', () => {
    const shots = [shot({ 0: 0.25, 1: 0.25, 4: 0.5 }), shot({ 3: 0.5, 7: 0.5 })];
    const p = plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }, { source: 'h0', zone: 1 }] });
    const base = staged({ hand: ['assist'], shots });
    const a = analysePlan(base, p);
    const n = 6000;
    const counts = shots.map(() => ({ guard: 0, parry: 0 }));
    for (let i = 0; i < n; i++) {
      const s = clone(base);
      s.rng = (i * 2654435761) >>> 0;
      const ev = commitTurn(s, p).events.filter((x) => x.type === 'shot');
      ev.forEach((e) => {
        if (e.kind !== 'hit') counts[e.index].guard++;
        if (e.kind === 'parry') counts[e.index].parry++;
      });
    }
    a.shots.forEach((o, j) => {
      expect(counts[j].guard / n).toBeCloseTo(o.guard, 1);
      expect(counts[j].parry / n).toBeCloseTo(o.parry, 1);
    });
  });

  it('is deterministic for the same seed and plans', () => {
    const run = () => {
      let s = createBattle(424242);
      const all = [];
      while (s.phase === 'plan' && s.turn < 30) {
        const r = commitTurn(s, STRATEGIES.greedy(s));
        all.push(r.events);
        s = r.state;
      }
      return { all, s };
    };
    const a = run(), b = run();
    expect(JSON.stringify(a.all)).toBe(JSON.stringify(b.all));
    expect(a.s.log).toEqual(b.s.log);
  });

  it('does not mutate the input state', () => {
    const s = createBattle(5);
    const before = JSON.stringify(s);
    commitTurn(s, STRATEGIES.greedy(s));
    expect(JSON.stringify(s)).toBe(before);
  });

  it('stops the volley on a death and ends the battle', () => {
    const s = staged({ shots: [shot({ 4: 1 }), shot({ 4: 1 }), shot({ 4: 1 })] });
    s.player.hp = 1;
    const { events, state } = commitTurn(s, emptyPlan());
    expect(events.filter((e) => e.type === 'shot')).toHaveLength(1);
    expect(events.at(-1)).toEqual({ type: 'end', result: 'lost' });
    expect(state.phase).toBe('lost');
    expect(() => commitTurn(state, emptyPlan())).toThrow();
  });

  it('refuses an invalid plan', () => {
    const s = staged({ hand: [] });
    expect(() => commitTurn(s, plan({ finisher: true }))).toThrow(/invalid plan/);
  });
});

// Distance ----------------------------------------------------------------------------------------------
describe('melee distance', () => {
  const parryAll = (s) => plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }] });

  it('advance moves one step closer after a parry in a clean volley', () => {
    const s = staged({ shots: [shot({ 4: 1 })] });
    const ok = commitTurn(s, { ...parryAll(s), move: true });
    expect(ok.events.find((e) => e.type === 'move')).toMatchObject({ from: 'far', to: 'mid', reason: 'advance' });
    expect(ok.state.distance).toBe('mid');
    const fail = commitTurn(staged({ shots: [shot({ 1: 1 })] }), { ...parryAll(s), move: true });
    expect(fail.events.find((e) => e.type === 'move')).toMatchObject({ to: 'far', reason: 'advance-failed' });
    expect(fail.state.distance).toBe('far');
  });

  it.each(['far', 'close'])('blocks basic movement from %s when an uncovered shot lands after a parry', (distance) => {
    const state = staged({ hand: ['assist'], distance, retreat: distance === 'close', shots: [shot({ 4: 1 }), shot({ 5: 1 })] });
    const basic = { ...parryAll(state), move: true };
    expect(analysePlan(state, basic)).toMatchObject({ cost: 2, moveChance: 0 });
    const interrupted = commitTurn(state, basic);
    expect(interrupted.events.find((e) => e.type === 'move')).toMatchObject({ blockedByHit: true, to: distance === 'close' ? 'mid' : 'far' });
    const helped = { ...basic, covers: [...basic.covers, { source: 'h0', zone: 5 }] };
    expect(analysePlan(state, helped)).toMatchObject({ cost: 3, moveChance: 1 });
    expect(commitTurn(state, helped).state.distance).toBe(distance === 'close' ? 'close' : 'mid');
    state.intent.shots[1].red = 5;
    expect(analysePlan(state, helped).moveChance).toBe(0);
    const chip = commitTurn(state, helped).events;
    expect(chip.find((e) => e.type === 'shot' && e.index === 1)).toMatchObject({ pierceGuard: true });
    expect(chip.find((e) => e.type === 'move')).toMatchObject({ blockedByHit: true });
  });

  it('still advances after a precise special interrupt cancels the incoming follow-up', () => {
    const state = staged({ shots: [shot({ 4: 1 }, 4), shot({ 5: 1 })] });
    state.intent.shots[0].zone = 4;
    state.intent.special = { rule: 'precise', name: '시험' };
    const choice = { ...parryAll(state), move: true };
    expect(analysePlan(state, choice)).toMatchObject({ interrupt: true, moveChance: 1 });
    const { events, state: end } = commitTurn(state, choice);
    expect(events).toContainEqual({ type: 'cancel', index: 1, special: true });
    expect(end.distance).toBe('mid');
  });

  it('the archer retreats after one close turn unless chased with a parry', () => {
    const s = staged({ distance: 'close', retreat: true, shots: [shot({ 4: 1 })] });
    const chased = commitTurn(s, { ...parryAll(s), move: true });
    expect(chased.events.find((e) => e.type === 'move')).toMatchObject({ to: 'close', reason: 'chase' });
    expect(chased.state.distance).toBe('close');
    const left = commitTurn(s, parryAll(s));
    expect(left.events.find((e) => e.type === 'move')).toMatchObject({ to: 'mid', reason: 'retreat' });
    const failed = commitTurn(staged({ distance: 'close', retreat: true, shots: [shot({ 1: 1 })] }), { ...parryAll(s), move: true });
    expect(failed.events.find((e) => e.type === 'move')).toMatchObject({ to: 'mid', reason: 'chase-failed' });
  });

  it('the finisher lands on the first parry at close, cancels the rest and knocks the archer back', () => {
    const s = staged({ distance: 'close', shots: [shot({ 1: 1 }), shot({ 4: 1 }), shot({ 4: 1 })] });
    const r = commitTurn(s, { ...parryAll(s), finisher: true });
    const shots = r.events.filter((e) => e.type === 'shot');
    expect(shots[0].kind).toBe('hit');
    expect(shots[1]).toMatchObject({ kind: 'parry', finisher: true, enemyDamage: ARCHER.finisherDamage });
    expect(shots).toHaveLength(2);
    expect(r.events.find((e) => e.type === 'cancel')).toMatchObject({ index: 2 });
    expect(r.events.find((e) => e.type === 'move')).toMatchObject({ from: 'close', to: 'mid', reason: 'knockback' });
    expect(r.state.stats.finishers).toBe(1);
  });

  it('the archer settles its aim while the hero waits at range and loses it on approach', () => {
    let s = createBattle(3);
    const wait = (st) => commitTurn(withPrecise(st), plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }] })).state;
    s = wait(s); // turn 2
    expect(s.enemy.aim).toBe(0);
    s = wait(s); // turn 3
    expect(s.enemy.aim).toBe(1);
    expect(s.intent.aim).toBe(1);
    s.player.hp = 9999; // keep the hero standing while the aim builds
    for (let i = 0; i < 6 && s.phase === 'plan'; i++) s = wait(s);
    expect(s.phase).toBe('plan');
    expect(s.enemy.aim).toBe(ARCHER.aimMax);
    s.distance = 'mid';
    s.intent.shots = [shot({ 4: 1 })];
    const r = commitTurn(withPrecise(s), plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }] }));
    expect(r.state.phase).toBe('plan');
    expect(r.state.enemy.aim).toBe(0);
  });

  it('every third turn shows one red shot with its target fixed before planning', () => {
    let s = createBattle(11);
    while (s.turn < 3) s = commitTurn(withPrecise(s), plan({ covers: [{ source: PRECISE_SOURCE, zone: 4 }] })).state;
    const reds = s.intent.shots.filter((x) => x.red != null);
    expect(reds).toHaveLength(1);
    expect(Object.keys(reds[0].weights)).toEqual([String(reds[0].red)]);
  });
});

// Whole battles ---------------------------------------------------------------------------------------
describe('melee bot battles (provisional balance guard)', () => {
  const play = (name, seeds) => {
    let wins = 0, turns = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      let s = createBattle(seed);
      while (s.phase === 'plan' && s.turn <= 40) s = commitTurn(s, STRATEGIES[name](s)).state;
      expect(s.phase).not.toBe('plan');
      if (s.phase === 'won') wins++;
      turns += s.stats.turns;
    }
    return { rate: wins / seeds, turns: turns / seeds };
  };

  it('every bot plan is legal', () => {
    const s = createBattle(9);
    for (const { a } of candidatePlans(s)) expect(a.valid).toBe(true);
  });

  it('waiting at range is not a winning strategy and closing in is', () => {
    const turtle = play('turtle', 40);
    const greedy = play('greedy', 40);
    expect(turtle.rate).toBeLessThan(0.2);
    expect(greedy.rate).toBeGreaterThan(0.6);
    expect(greedy.turns).toBeGreaterThanOrEqual(4);
    expect(greedy.turns).toBeLessThanOrEqual(10);
  }, 60_000);
});
