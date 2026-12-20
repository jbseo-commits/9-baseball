import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EGO_ORDERS, EGO_PERSONAS, TENDENCIES, egoCandidates, egoLink, egoDecide, egoRefusal, readerOrder, syncDelta } from '../../src/melee/engine/ego.js';
import { EGO_LINES, egoLine, egoSpeechKey, egoAfterTurn, egoBeat, egoDecoy, egoSteps, egoTimeline, egoModeOn, egoNoteFor, egoOrdersFor, egoStirring, ORDER_LABEL, TENDENCY_LABEL } from '../../src/melee/ui/ego-mode.js';
import { analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';

import { lastOrderReport } from '../../src/melee/ui/EgoOrders.jsx';

const hitBattle = (fighter, hp) => {
  const b = createBattle(7, { fighter });
  return { ...b, player: { ...b.player, hp }, log: [{ shots: ['1:hit'] }] };
};

it('keeps a second active tell in the previous exchange when the fighter rejects the order', () => {
  const before = hitBattle('hero', 95);
  const decision = egoDecide(before, { fighter: 'hero', order: 'guard' });
  expect(decision.refused?.tendency).toBe('bravado');
  expect(decision.active).toContain('berserk');
  const report = lastOrderReport({ before, decision, order: 'guard' }, 0, { sync: .05 }, before, []);
  expect(report.reply).toContain('한 장이면 충분해');
  expect(report.reply).toContain('맞자마자 달려든다');
  expect(report.reply).not.toContain('한 장으로 버틴다');
});

describe('에고 모드 엔진 (가안)', () => {
  it('decides a legal plan deterministically for every fighter and order', () => {
    for (const fighter of Object.keys(EGO_PERSONAS)) for (const order of Object.keys(EGO_ORDERS)) {
      const b = createBattle(11, { fighter });
      const a = egoDecide(b, { fighter, order });
      expect(analysePlan(b, a.plan).valid).toBe(true);
      expect(egoDecide(b, { fighter, order })).toEqual(a);
    }
  });

  it('refuses only from visible state, and trust lifts the refusal', () => {
    const proud = hitBattle('hero', 90); // 맞았지만 멀쩡하다 → 버텨 거부
    expect(egoRefusal(proud, 'hero', 'hold', 0)).toEqual({ reason: 'pride', tendency: 'berserk' });
    expect(egoRefusal(proud, 'hero', 'hold', 1)).toBeNull();
    expect(egoRefusal(proud, 'hero', 'free', 0)).toBeNull();
    const hurt = createBattle(7, { fighter: 'liv' });
    const scared = { ...hurt, player: { ...hurt.player, hp: 40 } }; // 다친 몸으로 파고들지 않는다
    expect(egoRefusal(scared, 'liv', 'press', 0)?.reason).toBe('fear');
    expect(egoRefusal(scared, 'liv', 'press', 1)).toBeNull();
  });

  it('a held order suppresses the firing habit; 합일 drops every habit', () => {
    const b = hitBattle('hero', 40); // 맞았고 약하다: 자존심 거부 없음
    const held = egoDecide(b, { fighter: 'hero', order: 'hold' });
    expect(held.refused).toBeNull();
    expect(held.held).toContain('berserk');
    expect(held.active.every((n) => TENDENCIES[n].kind !== 'urge')).toBe(true);
    expect(egoDecide(b, { fighter: 'hero', order: 'free', united: true })).toMatchObject({ active: [], held: [], refused: null });
  });

  it('an order that held nothing cannot build sync', () => {
    const b = createBattle(3, { fighter: 'liv' });
    const d = egoDecide(b, { fighter: 'liv', order: 'guard' });
    expect(d.held).toEqual([]);
    const after = commitTurn(b, d.plan).state;
    expect(syncDelta(b, after, d)).toBe(0);
    expect(egoAfterTurn(0.95, b, after, { refused: null, held: ['hesitate'] }).sync).toBeGreaterThanOrEqual(0.95);
  });

  it('자만 fires only while she is barely hurt, so she is not stuck on one guard all fight', () => {
    expect(TENDENCIES.bravado.when(hitBattle('hero', 90))).toBe(true);
    expect(TENDENCIES.bravado.when(hitBattle('hero', 60))).toBe(false);
    // 오만 거부는 거의 멀쩡할 때만: 굳혀가 먹히는 구간이 있다
    expect(egoRefusal(hitBattle('hero', 95), 'hero', 'guard', 0)?.reason).toBe('scorn');
    expect(egoRefusal(hitBattle('hero', 80), 'hero', 'guard', 0)).toBeNull();
  });

  it('the pattern reader names the order for the habit firing now', () => {
    expect(readerOrder(hitBattle('hero', 90), 'hero')).toBe('hold');
    expect(readerOrder(createBattle(7, { fighter: 'liv' }), 'liv')).toBe('press'); // 먼 거리 머뭇거림
  });

  it('notes use system words only and name the refused order', () => {
    const note = egoNoteFor({ refused: { reason: 'pride', tendency: 'berserk' } }, 'hold', '검은 검사');
    expect(note).toEqual({ tone: 'refuse', head: '거부 · 자존심', sub: `검은 검사 · ${TENDENCY_LABEL.berserk} — '${ORDER_LABEL.hold}' 무시` });
    expect(egoNoteFor({ refused: null, held: [], active: [] }, 'free', '리브')).toBeNull();
    expect(egoNoteFor({ refused: null, held: [], active: ['hesitate'] }, 'free', '리브').sub).toBe('리브 · 먼 거리에서 발을 안 뗀다');
  });
});

describe('에고 모드 화면 연결', () => {
  it('plays her hand one card at a time and ends on the exact plan', () => {
    const b = createBattle(11, { fighter: 'hero' });
    const { plan } = egoDecide(b, { fighter: 'hero', order: 'free' });
    const steps = egoSteps(plan);
    expect(steps.at(-1)).toEqual(plan);
    expect(steps.length).toBeGreaterThanOrEqual(Math.max(1, plan.covers.length + plan.mods.length));
    steps.slice(0, plan.covers.length).forEach((s, i) => expect(s.covers).toEqual(plan.covers.slice(0, i + 1)));
  });

  it('her cursor grabs each guard, carries it to its zone, and only commits after the last drop', () => {
    const plan = { covers: [{ source: 'a', zone: 4 }, { source: 'b', zone: 1 }], mods: ['m'], move: true, finisher: false };
    const { events, total } = egoTimeline(plan, { refused: true, decoy: 'x', think: 300, speed: 2 });
    const kinds = events.map((e) => e.kind);
    expect(kinds[0]).toBe('show');
    expect(kinds.indexOf('slap')).toBeLessThan(kinds.indexOf('grab')); // 거부: 지시부터 쳐낸다
    expect(events.filter((e) => e.kind === 'grab').map((e) => e.target.source)).toEqual(['a', 'b']);
    expect(events.filter((e) => e.kind === 'drop').map((e) => e.target.zone)).toEqual([4, 1]);
    expect(events.find((e) => e.kind === 'hover').target.source).toBe('x'); // 망설임
    const applied = events.filter((e) => e.plan).map((e) => e.plan);
    expect(applied.at(-1)).toEqual(plan); // 마지막에 실제 계획 그대로
    expect(events.at(-1)).toMatchObject({ kind: 'commit' });
    expect(events.every((e, i) => i === 0 || e.t >= events[i - 1].t)).toBe(true);
    expect(total).toBeGreaterThan(events.at(-1).t);
    expect(egoDecoy(['a', 'b', 'x'], plan, ['hesitate'])).toBe('x');
    expect(egoDecoy(['a', 'b', 'x'], plan, [])).toBeNull();
  });

  it('speaks the approved ★ lines, each once per battle, with a line for every refusal she can make', () => {
    const doc = readFileSync(new URL('../../docs/melee/EGO-LINES-CANDIDATES.ko.md', import.meta.url), 'utf8');
    for (const lines of Object.values(EGO_LINES)) for (const text of Object.values(lines)) expect(doc).toContain(`★ "${text}"`);
    expect(Object.keys(EGO_LINES.hero)).toEqual(expect.arrayContaining(['pride', 'scorn', 'slap', 'unite']));
    expect(Object.keys(EGO_LINES.liv)).toEqual(expect.arrayContaining(['fear', 'slap', 'unite']));
    const said = new Set();
    expect(egoLine('liv', 'fear', said)).toBe('지금 들어가면… 못 돌아와.');
    expect(egoLine('liv', 'fear', said)).toBeNull();
    expect(egoLine('hero', 'hesitate', new Set())).toBeNull(); // 그 인물에게 없는 버릇은 말이 없다
    expect(egoSpeechKey({ refused: { reason: 'pride' } })).toBeNull();
    expect(egoSpeechKey({ refused: null, held: ['hesitate'], active: [] })).toBe('obey');
    expect(egoSpeechKey({ refused: null, held: [], active: ['homeward'] })).toBe('homeward');
  });

  it('offers only orders that hold one of her habits, and warns before she decides', () => {
    expect(egoOrdersFor('hero')).toEqual(['free', 'hold', 'guard']);
    expect(egoOrdersFor('liv')).toEqual(['free', 'hold', 'press']);
    expect(egoStirring(createBattle(7, { fighter: 'liv' }))).toContain('hesitate');
    expect(egoBeat(2, true)).toBeGreaterThan(egoBeat(2, false));
  });

  it('is off unless ?ego=1', () => {
    expect(egoModeOn('')).toBe(false);
    expect(egoModeOn('?ego=8')).toBe(false);
    expect(egoModeOn('?fight=KILN-E01&ego=1')).toBe(true);
  });

  it('pride can refuse guard even against several different targets', () => {
    const state = createBattle(7);
    state.intent.shots = [{ weights: { 0: 0.8, 2: 0.2 } }, { red: 0, weights: { 0: 1 } }, { ground: true }];
    expect(egoRefusal(state, 'hero', 'guard')).toMatchObject({ reason: 'scorn' });
    state.intent.shots[0].weights = { 0: 0.1, 2: 0.9 };
    expect(readerOrder(state, 'hero')).toBe('guard');
    expect(egoRefusal(state, 'hero', 'guard')).toMatchObject({ reason: 'scorn' });
  });

  it('previews the actual charged point at zero without granting it on hover', () => {
    const cards = ['precise+', 'ironMark', 'wide'];
    const state = createBattle(6, { expeditionDeck: cards, startDistance: 'close', run: { openingCards: ['precise', 'ironMark', 'wide'] } });
    state.intent.shots = [{ weights: { 0: 1 } }];
    const initial = structuredClone(state);
    const choices = egoCandidates(state);
    const pick = choices.find(({ a }) => egoLink(state, a)?.id === 'iron-point');
    expect(pick.a.preciseZone).toBe(0);
    expect(egoLink(state, pick.a).step).toBe('prepare');
    expect(state).toEqual(initial);
    const { state: next } = commitTurn(state, pick.plan);
    expect(next.pilot.conceptMarks['iron-point']).toBe(0);
  });

  it('caps an all-zone reserve hand and keeps the red target', () => {
    const state = createBattle(6, { expeditionDeck: ['wide', 'cut', 'precise'] });
    state.pilot.charge = 2;
    state.intent.shots = Array.from({ length: 9 }, (_, z) => ({ weights: { [z]: 1 }, red: z === 8 ? z : null }));
    const options = egoCandidates(state);
    expect(options.length).toBeLessThan(700);
    expect(options.some(({ a }) => a.focus && a.preciseZone === 8)).toBe(true);
    expect(analysePlan(state, egoDecide(state, { order: 'guard' }, options).plan).valid).toBe(true);
  });

  it('saves a full reserve when the first parry cancels the rest of a boss volley', () => {
    const state = createBattle(7, { fighter: 'hero', expeditionDeck: ['precise', 'wide', 'assist'] });
    state.pilot.charge = 2;
    state.encounter = { tier: 'boss' };
    state.enemy.phase = 1;
    state.enemy.hp = Math.floor(state.enemy.maxHp / 2) + 1;
    state.intent.shots = [{ zone: 0, weights: { 0: 1 }, red: 0 }, { zone: 7, weights: { 7: 1 } }];
    const { plan } = egoDecide(state, { order: 'guard' });
    expect(analysePlan(state, plan)).toMatchObject({ counterStop: 'phase', liveCount: 1 });
    expect(plan.focus).toBeFalsy();
  });

  it('does not promise a next-turn setup on a killing parry', () => {
    const state = createBattle(7, { expeditionDeck: ['precise', 'ironMark', 'assist'] });
    state.enemy.hp = 1;
    state.intent.shots = [{ zone: 0, red: 0, weights: { 0: 1 } }];
    const a = egoCandidates(state).find(({ a }) => a.preciseZone === 0 && a.mods.length).a;
    expect(a.counterStop).toBe('win');
    expect(egoLink(state, a)).toBeNull();
  });

  it('keeps the original trust gain even for a double parry', () => {
    const before = createBattle(6);
    const decision = { held: ['bravado'] };
    expect(syncDelta(before, before, decision)).toBe(0.2);
    const after = { ...before, log: [{ shots: ['1:parry', '2:parry'] }] };
    expect(egoAfterTurn(0.65, before, after, decision)).toEqual({ united: false, sync: 0.85, delta: 0.2 });
    expect(egoAfterTurn(0.8, before, after, decision)).toEqual({ united: true, sync: 1, delta: 0.2 });
  });
});
