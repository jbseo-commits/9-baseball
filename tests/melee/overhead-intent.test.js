import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { createGatePractice, gatePracticeTasks, reviewGatePractice } from '../../src/melee/campaign/gate-prologue.js';
import { ENEMIES, REGIONS } from '../../src/melee/campaign/route.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';
import { CARD_DEFS, analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { landedDamage } from '../../src/melee/engine/content.js';
import { recommendZone, shotTags, zoneThreat } from '../../src/melee/engine/suggest.js';
import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { OverheadIntent, intentChips, intentLane } from '../../src/melee/ui/OverheadIntent.jsx';

// The fight screen shows the enemy's intent as only a small 3x3 over its head (as the baseball pitcher's: pale = weak, deep red = strong), and a tapped
// card lands where it helps most. These pin what the player reads and where a tap puts a card.

const render = (state, plan) => renderToStaticMarkup(createElement(OverheadIntent, { battle: state, analysis: analysePlan(state, plan), at: { x: 1000, y: 420 } }));
// the volley by kind, as the bubble says it aloud: class-like 'is-<kind> is-<state>', damage per hit and hits
const chipsOf = (state, plan = emptyPlan()) => intentChips(state, analysePlan(state, plan))
  .map((c) => ({ cls: `is-${c.kind} is-${c.state}`, damage: c.damage, count: c.count }));
const cellsOf = (html) => html.match(/<div class="melee-intent-grid"[^>]*>(.*?)<\/div>/)[1].match(/<i[^>]*><\/i>/g);
const chip = (state, plan, kind) => chipsOf(state, plan).find((c) => c.cls.startsWith(`is-${kind} `));

async function foe(id) {
  const region = REGIONS.find((entry) => entry.id === ENEMIES[id].family);
  const { encounter } = await loadEncounter(id, region.backdrop);
  return createBattle(6, { encounter });
}
function special(state, index) {
  const prepared = { ...state, turn: 4, intent: { draws: { special: { remaining: [index] } } } };
  return { ...prepared, intent: encounterIntent(prepared) };
}

describe('melee overhead intent and tap-to-place', () => {
  const bossAt = { x: 1030, y: 95, left: 750, right: 1140, clearTop: 154,
    lane: { hero: 550, end: 1590, top: 94, strip: 880, scale: .51 } };

  it('keeps the boss tell beyond the nine guard sockets and below any overlapping damage line', () => {
    const wide = intentLane(bossAt);
    expect(wide.left).toBeGreaterThan(bossAt.right);
    expect(wide.left + wide.width).toBeLessThanOrEqual(bossAt.lane.end);
    expect(wide.top).toBe(bossAt.lane.top);
    const lane = { ...bossAt.lane, end: 1414, scale: .395, strip: 1240 };
    const narrow = intentLane({ ...bossAt, lane });
    expect(narrow.top).toBe(bossAt.clearTop);
    expect(narrow.left).toBeGreaterThan(lane.hero);
    expect(narrow.width).toBeGreaterThan(80);
    expect(narrow.left + narrow.width).toBeLessThanOrEqual(lane.end);
    expect(intentLane({ ...bossAt, outside: true })).toBeNull();
  });

  it('keeps the nine cells while separating the interrupt and CONNECT feedback on either orientation', async () => {
    const battle = withPrecise(special(await foe('BELL-B01'), 0));
    const { shots } = battle.intent;
    const plan = { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: shots[0].zone }] };
    const analysis = { ...analysePlan(battle, plan), connect: 1 };
    for (const outside of [true, false]) {
      const html = renderToStaticMarkup(createElement(OverheadIntent, { battle, analysis, at: { ...bossAt, outside } }));
      expect(cellsOf(html)).toHaveLength(9);
      expect(html.includes('is-docked')).toBe(!outside);
      expect(html.includes('melee-portrait-details')).toBe(outside);
      expect(html).toContain(`후속 ${shots.length - 1}타 차단`);
      expect(html.match(/CONNECT ×1/g)).toHaveLength(1);
      expect(html).not.toContain('melee-overhead-tail');
    }
  });

  it('moves a close-range grid to the side of the head below the measured damage line', () => {
    const state = createGatePractice(2, 'hero');
    const html = renderToStaticMarkup(createElement(OverheadIntent, {
      battle: state, analysis: analysePlan(state, emptyPlan()),
      at: { x: 700, y: 184, left: 450, right: 1010, clearTop: 152 },
    }));
    expect(html).toContain('is-bare is-red is-side is-right');
    // The extra portrait translation leaves 5 board pixels for the floating grid.
    expect(html).toContain('style="left:770px;top:203px;--intent-lift:-8px"');
  });

  it('places a wide foe’s first-turn intent clear of both its body and the planning hint', async () => {
    const state = await foe('BELL-B01');
    const html = renderToStaticMarkup(createElement(OverheadIntent, {
      battle: state, analysis: analysePlan(state, emptyPlan()), keepTipClear: true,
      at: { x: 1050, y: 210, left: 870, right: 1290 },
    }));
    // the small 3x3 now fits above the head, under the top bar, right of the hint
    expect(html).not.toContain('is-side');
    expect(html).toContain('style="left:1050px;top:210px;--intent-lift:-3px"');
  });

  it('shows only a small 3x3 of where it aims, strength by colour, and says the damage×hits aloud', () => {
    const state = createGatePractice(2, 'hero'); // a piercing shot on zone 2, then a normal one on zone 5
    const html = render(state, emptyPlan());
    const cells = cellsOf(html);
    expect(cells).toHaveLength(9);
    expect(cells[2]).toContain('is-red');
    expect(cells[5]).toContain('is-aimed');
    expect(cells[0]).toBe('<i class=""></i>');
    expect(html).not.toMatch(/<span>\d/); // no order numbers in the bubble: they sit on the hero's body
    expect(cellsOf(render(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }] }))[2]).toContain('is-covered');
    expect(cellsOf(render(state, { ...emptyPlan(), covers: [{ source: 'lesson-2', zone: 2 }] }))[2]).toContain('is-red is-mitigated');
    expect(html).not.toContain('melee-intent-chip');
    expect(html).toContain('melee-overhead is-bare'); // an intent over the head, not a framed indicator
    expect(html).not.toContain('melee-overhead-tail');
    expect(html).toContain('melee-intent-float');
    expect(html).not.toContain('melee-intent-foot');
    const chips = chipsOf(state);
    expect(chips.map((c) => c.cls)).toEqual(['is-piercing is-open', 'is-normal is-open']); // in the order they fly
    expect(chip(state, emptyPlan(), 'piercing').damage).toBe(landedDamage(state, true));
    expect(chip(state, emptyPlan(), 'normal').damage).toBe(landedDamage(state, false));
    expect(html).toMatch(/무방비 2발 · 예상 피해 \d+"/); // the verdict is spoken, not drawn
    const half = render(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }] });
    expect(chip(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }] }, 'piercing').cls).toContain('is-answered');
    expect(half).toMatch(/무방비 1발 · 예상/);
    const answered = render(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }, { source: 'lesson-2', zone: 5 }] });
    expect(chipsOf(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }, { source: 'lesson-2', zone: 5 }] }).every((c) => c.cls.includes('is-answered'))).toBe(true);
    expect(answered).toContain('모두 막음');
    const steel = render(state, { ...emptyPlan(), covers: [{ source: 'lesson-2', zone: 2 }] });
    expect(chip(state, { ...emptyPlan(), covers: [{ source: 'lesson-2', zone: 2 }] }, 'piercing').cls).toContain('is-mitigated');
    expect(steel).toContain('무방비 1발 · 관통 완화 1발 · 예상 피해 16');
  });

  it('counts repeated hits of one kind as damage×hits, the way the volley will land', () => {
    const state = createBattle(11);
    const shots = { ...state, intent: { ...state.intent, special: undefined, shots: [
      { weights: { 4: 1 }, profile: 'rush', red: null }, { weights: { 1: 1 }, profile: 'rush', red: null }, { weights: { 7: 1 }, profile: 'rush', red: null },
    ] } };
    const html = render(shots, emptyPlan());
    expect(chipsOf(shots)).toEqual([{ cls: 'is-normal is-open', damage: landedDamage(shots, false), count: 3 }]);
    expect(html).toContain('일반 ' + landedDamage(shots, false) + '×3 (1·2·3번)');
  });

  it('puts a tapped precise catch on the piercing target and a tapped guard where the volley is likeliest', () => {
    const pierce = createGatePractice(2, 'hero');
    expect(recommendZone(pierce, emptyPlan(), PRECISE_SOURCE)).toBe(2);
    const duel = createBattle(11);
    const threat = zoneThreat(duel);
    let plan = emptyPlan();
    for (const source of duel.hand.filter((uid) => CARD_DEFS[duel.cards[uid].kind].role !== 'mod')) {
      const zone = recommendZone(duel, plan, source);
      if (zone == null) break;
      const next = { ...plan, covers: [...plan.covers, { source, zone }] };
      if (!analysePlan(duel, next).valid) break;
      expect(threat[zone], `${source} → ${zone}`).toBeGreaterThan(0);
      plan = next;
    }
    expect(plan.covers.length).toBeGreaterThan(0);
    const guarded = analysePlan(duel, plan).shots.reduce((sum, shot) => sum + shot.guard, 0);
    expect(guarded).toBeGreaterThan(analysePlan(duel, emptyPlan()).shots.reduce((sum, shot) => sum + shot.guard, 0));
  });

  it('hatches a ground attack, leaves it off the body tags and turns it teal once the evade is planned', async () => {
    const state = await foe('NAIL-N03');
    const ground = state.intent.shots.findIndex((shot) => shot.ground);
    expect(ground).toBeGreaterThanOrEqual(0);
    expect(shotTags(state).some((tag) => tag.shots.includes(ground))).toBe(false);
    const open = render(state, emptyPlan());
    expect(cellsOf(open).some((c) => c.includes('is-ground'))).toBe(true);
    expect(chip(state, emptyPlan(), 'ground').cls).toBe('is-ground is-open');
    expect(open).toContain('바닥');
    const evaded = render(state, { ...emptyPlan(), evade: true });
    expect(chip(state, { ...emptyPlan(), evade: true }, 'ground').cls).toBe('is-ground is-answered');
  });

  it('keeps a shared cell un-teal until every attack on it is answered', async () => {
    const base = await foe('NAIL-N03');
    const ground = { ground: true, zone: 6, profile: 'drop', red: null, weights: {}, visual: { pattern: { zones: [6] } } };
    withPrecise(base);
    const mixed = { ...base, intent: { ...base.intent, special: undefined, shots: [ground, { weights: { 6: 1 }, profile: 'rush', red: null }] } };
    const guard = mixed.hand.find((uid) => ['wide', 'cut', 'assist'].includes(mixed.cards[uid].kind)) ?? PRECISE_SOURCE;
    const cover = { source: guard, zone: 6 };
    const of = (plan) => render(mixed, { ...emptyPlan(), ...plan });
    const guarded = of({ covers: [cover] }); // guarded, but the ground attack still lands
    expect(chip(mixed, { ...emptyPlan(), covers: [cover] }, 'ground').cls).toContain('is-open');
    expect(chip(mixed, { ...emptyPlan(), covers: [cover] }, 'normal').cls).not.toContain('is-open');
    const evaded = of({ evade: true }); // evaded, but the normal shot still lands
    expect(chip(mixed, { ...emptyPlan(), evade: true }, 'ground').cls).toContain('is-answered');
    expect(chip(mixed, { ...emptyPlan(), evade: true }, 'normal').cls).toContain('is-open');
    expect(chipsOf(mixed, { ...emptyPlan(), covers: [cover], evade: true }).every((c) => c.cls.includes('is-answered'))).toBe(true);
    const piercing = { ...mixed, intent: { ...mixed.intent, shots: [ground, { weights: {}, profile: 'heavy', red: 6 }] } };
    const evadedOnly = render(piercing, { ...emptyPlan(), evade: true });
    expect(cellsOf(evadedOnly)[6]).toContain('is-red');
    expect(cellsOf(evadedOnly)[6]).not.toContain('is-covered');
    expect(cellsOf(of({ covers: [cover] }))[6]).not.toContain('is-covered');
    expect(cellsOf(of({ covers: [cover], evade: true }))[6]).toContain('is-covered');
    expect(chip(piercing, { ...emptyPlan(), evade: true }, 'piercing').cls).toContain('is-open');
  });

  it('splits a boss volley into its kinds and names which shots pierce', async () => {
    const base = await foe('ASH-B01');
    const state = { ...base, pilot: { pressure: 2 }, enemy: { ...base.enemy, phase: 2 }, turn: 8,
      intent: { draws: { lastSpecialTurn: 7, lastSpecialPhase: 2 } } };
    state.intent = encounterIntent(state);
    const html = render(state, emptyPlan());
    const piercing = state.intent.shots.flatMap((shot, i) => shot.red != null ? [i + 1] : []);
    expect(piercing).toEqual([6]);
    expect(chip(state, emptyPlan(), 'piercing')).toMatchObject({ count: 1, damage: landedDamage(state, true) });
    expect(chip(state, emptyPlan(), 'normal').count).toBe(state.intent.shots.length - 1);
    expect(html).toContain('가드 관통 ' + landedDamage(state, true) + ' (6번)');
  });

  it('holds a tapped card instead of spending it where it helps nowhere', async () => {
    const state = await foe('NAIL-N03');
    expect(state.intent.shots.every((shot) => shot.ground)).toBe(true);
    for (const source of state.hand.filter((uid) => CARD_DEFS[state.cards[uid].kind].role !== 'mod')) {
      expect(recommendZone(state, emptyPlan(), source), source).toBeNull();
    }
  });

  it.each(['hero', 'liv'])('lets the %s gate tutorial be cleared with the same taps every fight uses', fighter => {
    // the lessons ask for the cover cards (tapped, each placed by the suggestion) plus the step or finisher toggle
    const toggles = [{}, { move: true }, { move: true }, { followup: 'lesson-3' }, { finisher: true }];
    let checkpoint = null;
    for (const [index, extra] of toggles.entries()) {
      const battle = createGatePractice(index, fighter, checkpoint);
      let plan = { ...emptyPlan(), ...extra };
      for (const source of battle.hand.filter(u => u !== extra.followup)) {
        const zone = recommendZone(battle, plan, source);
        if (zone != null) plan = { ...plan, covers: [...plan.covers, { source, zone }] };
      }
      const analysis = analysePlan(battle, plan);
      expect(gatePracticeTasks(index, analysis, fighter).every((task) => task.done), `lesson ${index + 1}`).toBe(true);
      const report = reviewGatePractice(index, commitTurn(battle, plan));
      expect(report.passed, `lesson ${index + 1}`).toBe(true);
      checkpoint = report.state;
    }
  });

  it('shows a boss special and, once its condition is met, numbers only the first shot', async () => {
    const state = withPrecise(special(await foe('BELL-B01'), 0));
    const { shots } = state.intent;
    expect(shots.length).toBeGreaterThan(1);
    const before = render(state, emptyPlan());
    expect(before).toContain('특수');
    expect(before).toContain('첫 발을 정밀 패링해 연계 차단');
    expect(before).not.toContain('is-bare'); // words need the framed bubble
    expect(chipsOf(state).reduce((sum, c) => sum + c.count, 0)).toBe(shots.length);
    const met = render(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: shots[0].zone }] });
    expect(met).toContain('조건 충족 · 후속 공격 차단');
    expect(chipsOf(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: shots[0].zone }] }).reduce((sum, c) => sum + c.count, 0)).toBe(1);
  });
});
