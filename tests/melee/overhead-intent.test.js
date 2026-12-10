import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { createGatePractice, gatePracticeTasks, reviewGatePractice } from '../../src/melee/campaign/gate-prologue.js';
import { ENEMIES, REGIONS } from '../../src/melee/campaign/route.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';
import { CARD_DEFS, analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { recommendZone, shotTags, zoneThreat } from '../../src/melee/engine/suggest.js';
import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { OverheadIntent, ParryOdds } from '../../src/melee/ui/OverheadIntent.jsx';

// The fight screen shows the enemy's intent as one small 3x3 over its head (no side panel, no pad), and a tapped
// card lands where it helps most. These pin what the player reads and where a tap puts a card.

const render = (state, plan) => renderToStaticMarkup(createElement(OverheadIntent, { battle: state, analysis: analysePlan(state, plan), at: { x: 1000, y: 420 } }));
const cellsOf = (html) => html.match(/<i class="[^"]*"[^>]*>.*?<\/i>/g).filter((cell) => !cell.includes('melee-overhead-tail'));
const numbersOf = (html) => [...html.matchAll(/<span>([\d·]+)<\/span>/g)].map((m) => m[1]);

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
  it('shows the live pilot volley’s public parry odds and omits interrupted shots', () => {
    const battle = createGatePractice(2, 'hero');
    const analysis = analysePlan(battle, emptyPlan());
    const display = (value) => renderToStaticMarkup(createElement(ParryOdds, { analysis: value }))
      .split('</b>')[1].split('</div>')[0];
    const chances = analysis.shots.map((shot, i) => `<span>${i + 1}번 ${Math.round(100 * shot.parry)}%</span>`);
    expect(display(analysis)).toBe(chances.join(''));
    expect(display({ ...analysis, interrupt: true })).toBe(chances[0]);
    expect(display({ ...analysis, shots: [{ ground: true }, analysis.shots[1]] })).toBe(chances[1]);
    expect(renderToStaticMarkup(createElement(ParryOdds, { analysis: { shots: [{ ground: true }] } }))).toBe('');
  });

  it('places a wide foe’s first-turn intent clear of both its body and the planning hint', async () => {
    const state = await foe('BELL-B01');
    const html = renderToStaticMarkup(createElement(OverheadIntent, {
      battle: state, analysis: analysePlan(state, emptyPlan()), keepTipClear: true,
      at: { x: 1050, y: 210, left: 870, right: 1290 },
    }));
    expect(html).toContain('is-side is-left');
    expect(html).toContain('style="left:861px;top:289px"');
  });

  it('draws one 3x3 with the shot order, a red piercing cell and the expected damage', () => {
    const state = createGatePractice(2, 'hero'); // a piercing shot on zone 2, then a normal one on zone 5
    const html = render(state, emptyPlan());
    const cells = cellsOf(html);
    expect(cells).toHaveLength(9);
    expect(cells[2]).toContain('is-red');
    expect(cells[2]).toContain('<span>1</span>');
    expect(cells[5]).toContain('is-aimed');
    expect(cells[5]).toContain('<span>2</span>');
    expect(html).toMatch(/무방비 2발 · 예상 <strong>−\d+<\/strong>/);
    const half = render(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }] });
    expect(half).toMatch(/무방비 1발 · 예상/);
    const answered = render(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 2 }, { source: 'lesson-2', zone: 5 }] });
    expect(cellsOf(answered)[2]).toContain('is-covered');
    expect(answered).toContain('모두 막음');
    const steel = render(state, { ...emptyPlan(), covers: [{ source: 'lesson-2', zone: 2 }] });
    expect(cellsOf(steel)[2]).toContain('is-red is-mitigated');
    expect(steel).toContain('무방비 1발 · 관통 완화 1발 · 예상 <strong>−16</strong>');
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
    expect(open).toContain('is-ground');
    expect(open).toContain('바닥');
    const evaded = render(state, { ...emptyPlan(), evade: true });
    expect(evaded).toContain('is-ground is-evaded');
  });

  it('keeps a shared cell un-teal until every attack on it is answered', async () => {
    const base = await foe('NAIL-N03');
    const ground = { ground: true, zone: 6, profile: 'drop', red: null, weights: {}, visual: { pattern: { zones: [6] } } };
    withPrecise(base);
    const mixed = { ...base, intent: { ...base.intent, special: undefined, shots: [ground, { weights: { 6: 1 }, profile: 'rush', red: null }] } };
    const guard = mixed.hand.find((uid) => ['wide', 'cut', 'assist'].includes(mixed.cards[uid].kind)) ?? PRECISE_SOURCE;
    const cover = { source: guard, zone: 6 };
    const at6 = (plan) => cellsOf(render(mixed, { ...emptyPlan(), ...plan }))[6];
    expect(at6({ covers: [cover] })).not.toContain('is-covered'); // guarded, but the ground attack still lands
    expect(at6({ evade: true })).not.toContain('is-covered'); // evaded, but the normal shot still lands
    expect(at6({ evade: true })).not.toContain('is-evaded');
    expect(at6({ covers: [cover], evade: true })).toContain('is-covered');
    const piercing = { ...mixed, intent: { ...mixed.intent, shots: [ground, { weights: {}, profile: 'heavy', red: 6 }] } };
    const evadedOnly = cellsOf(render(piercing, { ...emptyPlan(), evade: true }))[6];
    expect(evadedOnly).toContain('is-red');
    expect(evadedOnly).not.toContain('is-covered');
  });

  it('only marks the sixth shot as piercing when the first and sixth share an arm', async () => {
    const base = await foe('ASH-B01');
    const state = { ...base, pilot: { pressure: 2 }, enemy: { ...base.enemy, phase: 2 }, turn: 8,
      intent: { draws: { lastSpecialTurn: 7, lastSpecialPhase: 2 } } };
    state.intent = encounterIntent(state);
    const html = render(state, emptyPlan());
    const cells = cellsOf(html);
    expect(cells).toHaveLength(9);
    expect(cells[3]).toContain('<span class="melee-intent-mixed-order">1·<u>6</u></span>');
    expect(cells[8]).toContain('<span>3·5</span>');
    expect(html).toContain('<b>가드 관통 6번</b>');
    expect(html).toMatch(/1번 ([^,]+), 6번 \1 가드 관통/);
    expect(html).not.toContain('1·6번');
  });

  it('holds a tapped card instead of spending it where it helps nowhere', async () => {
    const state = await foe('NAIL-N03');
    expect(state.intent.shots.every((shot) => shot.ground)).toBe(true);
    for (const source of state.hand.filter((uid) => CARD_DEFS[state.cards[uid].kind].role !== 'mod')) {
      expect(recommendZone(state, emptyPlan(), source), source).toBeNull();
    }
  });

  it('lets the gate tutorial be cleared with the same taps every fight uses', () => {
    // the lessons ask for the cover cards (tapped, each placed by the suggestion) plus the step or finisher toggle
    const toggles = [{}, { move: true }, { move: true }, { finisher: true }];
    let checkpoint = null;
    for (const [index, extra] of toggles.entries()) {
      const battle = createGatePractice(index, 'hero', checkpoint);
      let plan = { ...emptyPlan(), ...extra };
      for (const source of battle.hand) {
        const zone = recommendZone(battle, plan, source);
        if (zone != null) plan = { ...plan, covers: [...plan.covers, { source, zone }] };
      }
      const analysis = analysePlan(battle, plan);
      expect(gatePracticeTasks(index, analysis).every((task) => task.done), `lesson ${index + 1}`).toBe(true);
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
    expect(numbersOf(before).join('·').split('·')).toHaveLength(shots.length);
    const met = render(state, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: shots[0].zone }] });
    expect(met).toContain('조건 충족 · 후속 공격 차단');
    expect(numbersOf(met)).toEqual(['1']);
  });
});
