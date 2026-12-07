import { describe, expect, it } from 'vitest';
import manifest from '../../docs/melee/enemy-roster/production/ASH-E02/manifest.json';
import burstManifest from '../../assets/melee/ash-shield-burst/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import { EXCHANGE_LENGTHS, EXCHANGE_REVIEW_DECK, buildExchangeReview, RIPOSTE_REVIEW_DECK, RIPOSTE_REVIEWS } from '../../src/melee/campaign/exchange-review.js';
import { chooseRunReward, createRun, equipRunTechnique, finishRunStop, runBattleMods } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createEncounter } from '../../src/melee/engine/encounter.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { defenseBeats } from '../../src/melee/stage/defense-flow.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const encounter = createEncounter(ENEMIES['ASH-E02'], manifest, display['ASH-E02']);
const deck = EXCHANGE_REVIEW_DECK;
const draw = (battle, kind) => battle.hand.find((id) => battle.cards[id].kind === kind);
const play = (length, center = 4, precise = 7, source = encounter, startDistance = 'close') => {
  const battle = createBattle(18, {
    encounter: buildExchangeReview(source, length), fighter: 'ines', startDistance, expeditionDeck: deck,
  });
  const cut = draw(battle, 'cut');
  return commitTurn(battle, { ...emptyPlan(), covers: [{ source: draw(battle, 'precise'), zone: precise }, { source: cut, zone: center }] });
};

const take = (script, type) => script.cues.filter((cue) => cue.type === type);
const burst = createEncounter(ENEMIES['ASH-E02'], burstManifest, display['ASH-E02']);

it('scores all eight actual contacts in a long authored exchange in their screen order', () => {
  const { events } = play(8, 4, 7, burst, 'mid');
  const script = compileTurn(events);
  const beats = script.score.filter(({ kind }) => ['hit', 'guard', 'parry', 'precise'].includes(kind));
  expect(beats).toHaveLength(8);
  expect(beats.map(({ t }) => t)).toEqual(take(script, 'contact').map(({ t }) => t));
});

describe('earned Ines riposte choreography', () => {
  it.each(RIPOSTE_REVIEWS)('lets a legal deck and CONNECT play the $id swing', (preset) => {
    const review = buildExchangeReview(burst, 6, preset);
    const battle = createBattle(18, {
      encounter: review, fighter: 'ines', startDistance: 'close', expeditionDeck: RIPOSTE_REVIEW_DECK,
      run: { techniqueIndex: RIPOSTE_REVIEW_DECK.indexOf('crossRiposte+') },
    });
    const fromHand = (kind) => draw(battle, kind);
    const plan = { ...emptyPlan(), followup: battle.pilot.technique, covers: [
      { source: fromHand('precise'), zone: 4 }, { source: fromHand('threadGuard'), zone: preset.thread },
      { source: fromHand('assist'), zone: preset.assist },
    ] };
    expect(battle.hand).not.toContain(plan.followup);
    expect(analysePlan(battle, plan)).toMatchObject({ valid: true, cost: 3, links: [[4, preset.thread]], followup: { possible: true } });
    const { events, state } = commitTurn(battle, plan);
    const results = events.filter(({ type }) => type === 'followup');
    const [fromZone, zone] = preset.lowFirst ? [7, 4] : [4, preset.thread];
    expect(results).toEqual([expect.objectContaining({ kind: 'crossRiposte', enemyDamage: 12, fromZone, zone })]);
    expect(state.player.hp).toBe(100);

    const { exchangeMoves, bladeTips } = FIGHTER_ART.ines;
    const oldMoves = Object.fromEntries(Object.entries(exchangeMoves).filter(([name]) => !name.startsWith('riposte-')));
    const script = compileTurn(events, { exchangeMoves });
    const original = compileTurn(events, { exchangeMoves: oldMoves });
    const first = take(script, 'label').find(({ text }) => text === '엇칼 반격+').t;
    expect(script.cues.filter(({ t }) => t < first)).toEqual(original.cues.filter(({ t }) => t < first));
    for (const type of ['contact', 'ordnance', 'hp', 'number', 'phase']) expect(take(script, type)).toEqual(take(original, type));
    expect(script.duration).toBe(original.duration);
    const frames = exchangeMoves[`riposte-${preset.id}`];
    const added = take(script, 'pose').filter(({ t, pose }) => t >= first && pose.startsWith('hero-exchange-'));
    expect(added.map(({ pose }) => pose)).toEqual(frames);
    for (const [fx, hand, frame] of [['daggerLead', 1, 2], ['crossRiposte', 0, 4]]) {
      const cut = take(script, 'fx').find((c) => c.fx === fx);
      expect(cut).toMatchObject({ at: 'dagger', hand, t: added[frame].t });
      expect(bladeTips[frames[frame]][hand]).toBeDefined();
    }
    expect(take(script, 'hp').at(-1)).toMatchObject({ player: state.player.hp, enemy: state.enemy.hp });
    const reduced = compileTurn(events, { reducedMotion: true, exchangeMoves });
    expect(take(reduced, 'pose').every(({ pose }) => !frames.includes(pose))).toBe(true);
    expect(take(reduced, 'hp')).toEqual(take(script, 'hp'));
  });

  it('uses the added frames from a real reward and preserves them for only a successful follow-up', () => {
    const schedule = expeditionBattles(18);
    const run = createRun('ines', 18);
    const pending = finishRunStop(run, 0, schedule, { player: { hp: 100 }, log: [] });
    const rewarded = chooseRunReward(pending, 0, schedule[0], { kind: 'crossRiposte' });
    const index = rewarded.deck.indexOf('crossRiposte');
    expect(index).toBeGreaterThan(-1);
    const equipped = equipRunTechnique(rewarded, index);
    const state = createBattle(1, { encounter: buildExchangeReview(burst, 6), fighter: 'ines', startDistance: 'close',
      expeditionDeck: equipped.deck, run: runBattleMods(equipped, schedule[1]) });
    const assist = state.hand.find((id) => state.cards[id].kind === 'assist');
    const plan = { ...emptyPlan(), followup: state.pilot.technique, covers: [{ source: draw(state, 'precise'), zone: 4 }, { source: assist, zone: 7 }] };
    const { exchangeMoves } = FIGHTER_ART.ines;
    const { events } = commitTurn(state, plan);
    expect(events).toContainEqual(expect.objectContaining({ type: 'followup', kind: 'crossRiposte', plus: false }));
    expect(take(compileTurn(events, { exchangeMoves }), 'pose').map(({ pose }) => pose)).toContain(exchangeMoves['riposte-drop'][4]);

    const failed = { ...plan, covers: [plan.covers[0], { source: assist, zone: 8 }] };
    expect(analysePlan(state, failed)).toMatchObject({ valid: true, followup: { possible: false } });
    const afterFailure = commitTurn(state, failed);
    expect(afterFailure.events.every(({ type }) => type !== 'followup')).toBe(true);
    const oldMoves = Object.fromEntries(Object.entries(exchangeMoves).filter(([name]) => !name.startsWith('riposte-')));
    expect(compileTurn(afterFailure.events, { exchangeMoves })).toEqual(compileTurn(afterFailure.events, { exchangeMoves: oldMoves }));
  });
});

describe('long defense review', () => {
  it('pairs the revised shield releases to the authored knife frames and reflects damage on arrival', () => {
    const [original] = encounter.patterns;
    const [pattern] = burst.patterns;
    expect(pattern.releases.map(({ at }) => at)).toEqual(original.releases.map(({ at }) => at));
    expect(new Set(pattern.releases.map(({ point }) => `${point}`)).size).toBe(3);
    expect(pattern).toMatchObject({ flightMs: original.flightMs, tellSeconds: original.tellSeconds,
      releaseSeconds: original.releaseSeconds, recoverSeconds: original.recoverSeconds });
    const { events, state } = play(6, 4, 7, burst, 'mid');
    const { exchangeMoves, contactMarks } = FIGHTER_ART.ines;
    const script = compileTurn(events, { exchangeMoves });
    const outgoing = take(script, 'ordnance').filter((cue) => !cue.back);
    for (const [index, contact] of take(script, 'contact').entries()) {
      const pose = exchangeMoves[`catch-${contact.zone}`][0];
      expect(contactMarks[pose]).toBeDefined();
      expect(outgoing[index].contactPose).toBe(pose);
      const before = script.cues.slice(0, script.cues.indexOf(contact));
      expect(before.findLast((cue) => cue.type === 'pose' && cue.actor === 'hero')).toMatchObject({ t: contact.t, pose });
    }
    const back = take(script, 'ordnance').filter((cue) => cue.back);
    expect(back.map(({ shot }) => shot)).toEqual(take(script, 'contact').filter(({ kind }) => kind === 'parry').map(({ shot }) => shot));
    expect(back.length).toBeGreaterThan(0);
    for (const cue of back) {
      expect(take(script, 'fx').find((fx) => fx.at === 'archer' && Math.abs(fx.t - cue.t - cue.dur) < 0.001)).toBeDefined();
    }
    const health = take(script, 'hp');
    expect(health.every((cue, i) => !i || cue.enemy <= health[i - 1].enemy)).toBe(true);
    expect(health.at(-1)).toMatchObject({ player: state.player.hp, enemy: state.enemy.hp });
  });

  it('holds the real remaining HP during a lethal return flight', () => {
    const enemy = createEncounter(ENEMIES['ASH-E02'], burstManifest, display['ASH-E02']);
    const battle = createBattle(18, { encounter: buildExchangeReview(enemy, 6), fighter: 'ines', startDistance: 'mid', expeditionDeck: deck });
    battle.enemy.hp = 5;
    const { events, state } = commitTurn(battle, { ...emptyPlan(), covers: [{ source: draw(battle, 'precise'), zone: 4 }] });
    const script = compileTurn(events);
    const returning = take(script, 'ordnance').find((cue) => cue.back);
    const health = take(script, 'hp');
    expect(health[0]).toMatchObject({ enemy: 5, t: returning.t });
    expect(health[1].enemy).toBe(0);
    expect(health[1].t - returning.t).toBeCloseTo(returning.dur, 3);
    expect(state.phase).toBe('won');
  });
  it.each(EXCHANGE_LENGTHS)('plays %s real contacts, with a middle plant and one closing accent', (length) => {
    const { state, events } = play(length);
    const shots = events.filter((event) => event.type === 'shot');
    expect(shots).toHaveLength(length);
    expect(shots.every((shot) => ['guard', 'parry'].includes(shot.kind))).toBe(true);
    expect(shots.some((shot) => shot.kind === 'guard')).toBe(true);
    expect(shots.some((shot) => shot.kind === 'parry')).toBe(true);
    expect(state.player.hp).toBe(100);
    expect(state.phase).toBe('plan');
    const rhythms = [...defenseBeats(events, events[0].defense).values()];
    expect(rhythms[Math.ceil(length / 2) - 1].rhythm).toBe('plant');
    expect(rhythms.at(-1)).toMatchObject({ rhythm: 'close', count: length });
    expect(rhythms.filter((beat) => beat.rhythm === 'quick')).toHaveLength(length - 2);

    const script = compileTurn(events, { exchangeMoves: FIGHTER_ART.ines.exchangeMoves });
    const contacts = take(script, 'contact');
    const outgoing = take(script, 'ordnance').filter((cue) => !cue.back);
    expect(contacts.map((cue) => cue.zone)).toEqual(shots.map((shot) => shot.zone));
    expect(outgoing).toHaveLength(length);
    for (const [order, cue] of outgoing.entries()) expect(contacts[order].t - cue.t).toBeCloseTo(cue.dur, 3);
    expect(take(script, 'label').filter((cue) => cue.text.startsWith('연속 방어')).map((cue) => cue.text)).toEqual([`연속 방어 ×${length}`]);
    expect(take(script, 'pose').filter((cue) => cue.pose.startsWith('hero-exchange-')).length).toBeGreaterThanOrEqual(12);
    expect(take(script, 'hp').at(-1)).toMatchObject({ player: state.player.hp, enemy: state.enemy.hp });
    expect(take(script, 'phase').at(-1).phase).toBe('plan');

    const reduced = compileTurn(events, { reducedMotion: true, exchangeMoves: FIGHTER_ART.ines.exchangeMoves });
    for (const type of ['contact', 'ordnance', 'hp', 'phase']) expect(take(reduced, type)).toEqual(take(script, type));
  });

  it('uses original shield-soldier release sockets and holds before an unused third release', () => {
    const stock = JSON.stringify(encounter);
    const review = buildExchangeReview(encounter, 5);
    expect(JSON.stringify(encounter)).toBe(stock);
    const [full, partial] = review.patterns;
    expect(full.zones).toEqual([4, 7, 5]);
    expect(partial.zones).toEqual([7, 4]);
    expect(partial.releases).toEqual(full.releases.slice(0, 2));
    expect(partial.releaseHold).toBeLessThan(full.releases[2].at);
    const { events } = play(5);
    const script = compileTurn(events);
    const release = script.cues.findLast((cue) => cue.type === 'pose' && cue.actor === 'archer' && cue.pose === full.release);
    expect(release.hold).toEqual(partial.releaseHold);
  });

  it('draws a longer final strike when the actual fifth contact is a precise parry', () => {
    const { events } = play(5, 4, 4);
    const art = FIGHTER_ART.ines.exchangeMoves;
    const script = compileTurn(events, { exchangeMoves: art });
    expect(take(script, 'contact').at(-1)).toMatchObject({ zone: 4, kind: 'parry', precise: true });
    const cut = take(script, 'exchangeCut').at(-1);
    expect(cut.last).toBe(true);
    expect(take(script, 'lunge').at(-1)).toMatchObject({ drawn: true, dx: 15 });
    expect(take(script, 'pose').some((cue) => cue.t === cut.t && cue.pose === art['counter-4'][2])).toBe(true);
  });

  it('keeps the launch and second contact of a return projectile while starting a long phrase', () => {
    const { events } = play(6);
    const shots = events.filter((event) => event.type === 'shot').map((event) => ({ ...event, kind: 'guard', enemyDamage: 0 }));
    const original = shots[0].visual;
    const pattern = { ...original.pattern, releases: [original.socket], flightMs: 290, secondContactMs: 430, reattachMs: 650 };
    shots[0].visual = { pattern, socket: original.socket, first: true };
    shots[1].visual = { ...shots[0].visual, first: false, returning: true };
    const single = { ...shots[2].visual.pattern, index: 2, releases: [shots[2].visual.socket] };
    shots[2].visual = { ...shots[2].visual, pattern: single, first: true };
    const volley = [events[0], ...shots, events.at(-1)];
    const short = compileTurn(volley, { defenseFlow: false });
    const long = compileTurn(volley);
    for (const type of ['ordnance', 'contact']) expect(take(long, type).slice(0, 2)).toEqual(take(short, type).slice(0, 2));
    expect(take(long, 'contact')).toHaveLength(6);
    expect(take(long, 'label').some((cue) => cue.text === '연속 방어 ×6')).toBe(true);
  });

  it('breaks the long phrase on missed coverage and keeps the actual hit instead of a completion accent', () => {
    const { events, state } = play(6, 7);
    const script = compileTurn(events);
    expect(state.player.hp).toBeLessThan(100);
    expect(take(script, 'contact').some((cue) => cue.kind === 'hit')).toBe(true);
    expect(take(script, 'label').some((cue) => cue.text === '연속 방어 ×6')).toBe(false);
  });
});
