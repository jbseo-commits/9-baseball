import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EGO_ORDERS, EGO_PERSONAS, RIGHT_ORDER, TENDENCIES, TRUST, egoBelief, egoSight, readVolley, rightOrder, egoCandidates, egoLink, egoDecide, egoRefusal, syncDelta } from '../../src/melee/engine/ego.js';
import { EGO_LINES, egoLine, egoSpeechKey, egoAfterTurn, egoBeat, egoDecoy, egoSteps, egoTimeline, egoModeOn, egoNoteFor, egoOrdersFor, egoStirring, knownOrder, orderLabel, orderSay, sightLine, volleyReading, EGO_GO } from '../../src/melee/ui/ego-mode.js';
import { analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';

import { afterOrders } from '../../src/melee/ui/order-dialogue.js';
import { orderEcho } from '../../src/melee/ui/order-echo.js';
import { lastOrderReport } from '../../src/melee/ui/EgoOrders.jsx';

const hitBattle = (fighter, hp) => {
  const b = createBattle(7, { fighter });
  return { ...b, player: { ...b.player, hp }, log: [{ shots: ['1:hit'] }] };
};

it('keeps a second active tell in the previous exchange when the fighter rejects the order', () => {
  const before = { ...hitBattle('hero', 95), log: [] };
  const decision = egoDecide(before, { fighter: 'hero', order: 'hold' });
  expect(decision.refused?.tendency).toBe('bravado');
  const report = lastOrderReport({ before, decision, order: 'hold' }, 0, { sync: .05 }, before, []);
  expect(report.reply).toContain('한 장이면 충분해');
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
    const proud = hitBattle('hero', 90); // 맞았지만 멀쩡하다 → 몸부터 지켜 거부
    expect(egoRefusal(proud, 'hero', 'hold', 0)).toEqual({ reason: 'pride', tendency: 'berserk' });
    expect(egoRefusal(proud, 'hero', 'hold', 1)).toBeNull();
    expect(egoRefusal(proud, 'hero', 'free', 0)).toBeNull();
    const hurt = createBattle(7, { fighter: 'liv' });
    const scared = { ...hurt, player: { ...hurt.player, hp: 40 } }; // 다친 몸으로 파고들지 않는다
    expect(egoRefusal(scared, 'liv', 'press', 0)?.reason).toBe('fear');
    expect(egoRefusal(scared, 'liv', 'press', 1)).toBeNull();
  });

  it('a held order calms the firing habits; 합일 drops every habit', () => {
    const b = hitBattle('hero', 40); // 맞았고 약하다: 자존심 거부 없음
    const held = egoDecide(b, { fighter: 'hero', order: 'hold' });
    expect(held.refused).toBeNull();
    expect(held.held).toContain('berserk');
    expect(held.active.every((n) => TENDENCIES[n].kind === 'doubt')).toBe(true);
    expect(held.plan.move || held.plan.finisher || !!held.plan.followup).toBe(false); // 몸부터 지켜는 막기만 한다
    expect(egoDecide(b, { fighter: 'hero', order: 'free', united: true })).toMatchObject({ active: [], held: [], refused: null });
  });

  // 공격을 읽는 신뢰 (작가 확정 2026-12-25, docs/melee/TRUST-READING.ko.md의 표)
  const volley = (fighter, zones, hand = ['assist'], more = {}) => {
    const b = createBattle(7, { fighter, startDistance: 'mid', expeditionDeck: hand, ...more });
    return { ...b, intent: { ...b.intent, retreat: false, shots: zones.map(z => ({ weights: { [z]: 1 }, profile: 'rush', red: null })) } };
  };
  it('다 막는가, 한 대인가, 크게인가를 읽고 표대로 정답이 갈린다', () => {
    const kinds = { safe: [4], graze: [4, 0], heavy: [4, 0, 2] };
    for (const [kind, zones] of Object.entries(kinds)) for (const fighter of ['hero', 'liv']) {
      const b = volley(fighter, zones);
      expect(readVolley(b).kind, kind).toBe(kind);
      expect(rightOrder(b, fighter)).toBe(RIGHT_ORDER[fighter][kind]);
    }
    expect(RIGHT_ORDER).toEqual({ hero: { safe: 'free', graze: 'press', heavy: 'hold' }, liv: { safe: 'press', graze: 'hold', heavy: 'hold' } });
    expect(volleyReading(volley('hero', [4, 0]))).toEqual({ kind: 'graze', head: '한 대는 맞는다', sub: '다 막아도 −9' });
  });

  it('신뢰는 누가 옳았는지로 움직인다', () => {
    const state = (taken, hp = 80) => ({ player: { hp }, stats: { damageTaken: taken } });
    const calm = [state(0), state(0)], hit = [state(0), state(9, 71)], tired = [state(0), state(0, 77)];
    const say = (order, right, refused) => ({ order, right, refused: refused ? { reason: 'pride' } : null });
    expect(syncDelta(...hit, say('hold', 'hold'))).toBe(TRUST.follow);
    expect(syncDelta(...calm, say('free', 'free'))).toBe(TRUST.entrust);
    expect(syncDelta(...hit, say('hold', 'hold', true))).toBe(TRUST.admit); // 내가 옳았는데 거부하고 맞았다: 깎이지 않고 오른다
    expect(syncDelta(...calm, say('hold', 'hold', true))).toBe(0);
    expect(syncDelta(...hit, say('press', 'hold'))).toBe(TRUST.misled);
    expect(syncDelta(...calm, say('press', 'hold'))).toBe(0);
    expect(syncDelta(...hit, say('press', 'hold', true))).toBe(TRUST.ignored);
    expect(syncDelta(...tired, say('press', 'hold'))).toBe(0); // 피로로 잃은 체력은 말 탓이 아니다
    expect(syncDelta(...hit, { right: null })).toBe(0); // 합일
  });

  it('전사는 첫 발만 보고, 들은 만큼만 더 안다', () => {
    const b = volley('hero', [0, 2, 3, 5, 8]);
    expect(egoSight(b)).toBe(1);
    expect(egoSight(b, { followed: true, trust: 0 })).toBe(2);
    expect(egoSight(b, { followed: true, trust: .5 })).toBeGreaterThan(2);
    expect(egoSight(b, { followed: true, trust: 1 })).toBe(5);
    expect(egoSight(volley('hero', [4]))).toBe(1); // 뻔한 공격은 다 본다
    const belief = egoBelief(b, 2);
    expect(belief.intent.shots).toHaveLength(3); // 본 두 발과 짐작 한 발
    expect(belief.intent.shots[2].weights).toEqual({ 4: 1 });
    expect(egoBelief({ ...b, log: [{ shots: ['8:hit'] }] }, 1).intent.shots[1].weights).toEqual({ 8: 1 }); // 지난번 맞은 자리
    expect(b.intent.shots).toHaveLength(5);
    // 안 본 화살이 바뀌어도 혼자 고르는 수는 같다: 전사가 답을 엿보지 않는다
    const other = { ...b, intent: { ...b.intent, shots: b.intent.shots.map((s, i) => (i ? { ...s, weights: { [[0, 1, 6, 7, 5][i]]: 1 } } : s)) } };
    expect(egoDecide(other, { fighter: 'hero' }).plan).toEqual(egoDecide(b, { fighter: 'hero' }).plan);
    expect(sightLine({ sight: 2, total: 5, order: 'hold', refused: null })).toBe('화살 5발 중 2발을 들었다');
  });

  it('맞는 때의 ‘괜찮아, 쳐’를 따르면 그 턴의 패링 반격만 세진다', () => {
    const b = volley('hero', [4, 0], ['precise']);
    const press = egoDecide(b, { fighter: 'hero', order: 'press' });
    expect(press).toMatchObject({ right: 'press', plan: { heed: TRUST.heed } });
    expect(analysePlan(b, press.plan).counterBonus - analysePlan(b, { ...press.plan, heed: 0 }).counterBonus).toBe(TRUST.heed);
    const wrong = volley('hero', [4, 0, 2, 3], ['precise']);
    expect(egoDecide(wrong, { fighter: 'hero', order: 'press' }).plan.heed).toBeUndefined();
  });

  it('자만 fires only while she is barely hurt, so she is not stuck on one guard all fight', () => {
    expect(TENDENCIES.bravado.when(hitBattle('hero', 90))).toBe(true);
    expect(TENDENCIES.bravado.when(hitBattle('hero', 60))).toBe(false);
    // 오만 거부는 거의 멀쩡할 때만: 몸부터 지켜가 먹히는 구간이 있다
    const calm = hp => ({ ...hitBattle('hero', hp), log: [] });
    expect(egoRefusal(calm(95), 'hero', 'hold', 0)?.reason).toBe('scorn');
    expect(egoRefusal(calm(80), 'hero', 'hold', 0)).toBeNull();
  });

  it('notes use system words only, say what was heard, and never name the right order beforehand', () => {
    const base = { held: [], active: [], refused: null, right: 'hold', sight: 1, total: 3 };
    expect(egoNoteFor({ ...base, order: 'hold', refused: { reason: 'pride', tendency: 'berserk' } }, 'hold')).toEqual({ tone: 'refuse', head: '거부 · 자존심', sub: '맞은 직후엔 체력 50% 이하여야 듣는다' });
    expect(egoNoteFor({ ...base, order: 'hold', sight: 2 }, 'hold')).toEqual({ tone: 'obey', head: '따름 · 몸부터 지켜', sub: '화살 3발 중 2발을 들었다' });
    expect(egoNoteFor({ ...base, order: 'free', active: ['hesitate'] }, 'free')).toEqual({ tone: 'tell', head: '버릇 · 머뭇거림', sub: '1발만 보고 나머지는 짐작한다' });
    expect(egoNoteFor({ ...base, right: null }, 'free')).toBeNull();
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
    for (const lines of Object.values(EGO_LINES)) for (const text of Object.values(lines)) expect(doc).toMatch(new RegExp(`(★|가안) "${text.replace(/[.?]/g, '\\$&')}"`));
    expect(Object.keys(EGO_LINES.hero)).toEqual(expect.arrayContaining(['pride', 'scorn', 'slap', 'unite']));
    expect(Object.keys(EGO_LINES.liv)).toEqual(expect.arrayContaining(['fear', 'slap', 'unite']));
    const said = new Set();
    expect(egoLine('liv', 'fear', said)).toBe('지금 들어가면… 못 돌아와.');
    expect(egoLine('liv', 'fear', said)).toBeNull();
    expect(egoLine('hero', 'hesitate', new Set())).toBeNull(); // 그 인물에게 없는 버릇은 말이 없다
    expect(egoSpeechKey({ refused: { reason: 'pride' } })).toBeNull();
    expect(egoSpeechKey({ refused: null, right: 'press', order: 'press', held: ['hesitate'], active: [] })).toBe('obey');
    expect(egoSpeechKey({ refused: null, held: [], active: ['homeward'] })).toBe('homeward');
  });

  it('offers the same three orders to both, reads old records, and always leaves the same time to read', () => {
    expect(egoOrdersFor('hero')).toEqual(['hold', 'press', 'free']);
    expect(egoOrdersFor('liv')).toEqual(['hold', 'press', 'free']);
    // 외치는 말 그대로다. 리브에게는 안심시키는 말로 친다
    expect(['hold', 'press', 'free'].map(k => orderSay(k, 'hero'))).toEqual(['몸부터 지켜!', '맞더라도 쳐!', '네가 정해.']);
    expect(orderSay('press', 'liv')).toBe('괜찮아, 쳐!');
    expect(orderLabel('hold', 'hero')).toBe('몸부터 지켜');
    expect(['guard', 'hold', 'press', undefined].map(knownOrder)).toEqual(['hold', 'hold', 'press', 'free']);
    expect(egoStirring(createBattle(7, { fighter: 'liv' }))).toContain('hesitate');
    expect(egoBeat).toBeGreaterThanOrEqual(2500);
    expect(EGO_GO).toBeLessThan(500);
  });

  it('is off unless ?ego=1', () => {
    expect(egoModeOn('')).toBe(false);
    expect(egoModeOn('?ego=8')).toBe(false);
    expect(egoModeOn('?fight=KILN-E01&ego=1')).toBe(true);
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
    expect(analysePlan(state, egoDecide(state, { order: 'press', trust: 1 }).plan).valid).toBe(true);
  });

  it('saves a full reserve when the first parry cancels the rest of a boss volley', () => {
    const state = createBattle(7, { fighter: 'hero', expeditionDeck: ['precise', 'wide', 'assist'] });
    state.pilot.charge = 2;
    state.encounter = { tier: 'boss' };
    state.enemy.phase = 1;
    state.enemy.hp = Math.floor(state.enemy.maxHp / 2) + 1;
    state.intent.shots = [{ zone: 0, weights: { 0: 1 }, red: 0 }, { zone: 7, weights: { 7: 1 } }];
    const { plan } = egoDecide(state, { united: true });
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

  it('100%에 닿으면 합일한다', () => {
    const state = { player: { hp: 80 }, stats: { damageTaken: 0 } }, decision = { refused: null, right: 'hold', order: 'hold' };
    expect(egoAfterTurn(.7, state, state, decision)).toMatchObject({ united: false, sync: .85 });
    expect(egoAfterTurn(.9, state, state, decision)).toMatchObject({ united: true, sync: 1 });
  });

  it('신뢰가 깎인 턴에는 탓하는 말을, 오른 턴에는 그러지 않는다', () => {
    const blame = /혼자 해 봤더니|한마디만 해 주지|네 말대로 했다가|네 말대로 갔다가|맞았다|맞았어\. …이번엔|내 식대로 하다|혼자선 발이|내 판단이 나았|내가 잘 봤지|내가 본 게 맞았|아파\./;
    for (const fighter of ['hero', 'liv']) for (const order of ['free', 'hold', 'press']) for (const right of ['free', 'hold', 'press'])
      for (const reason of order === 'free' ? [null] : [null, 'pride']) for (const taken of [0, 9]) {
        const before = { distance: 'mid', player: { fighter, hp: 80 }, stats: { damageTaken: 0 } }, after = { ...before, player: { fighter, hp: 80 - taken }, stats: { damageTaken: taken } };
        const decision = { order, right, refused: reason && { reason }, active: [], held: [], plan: { covers: [] } };
        const delta = syncDelta(before, after, decision), name = [fighter, order, right, reason, taken].join();
        const gate = afterOrders(fighter, [{ order, taken, decision }], 'knock').split('\n')[0];
        const echo = orderEcho({ before, decision }, after, taken ? [{ type: 'shot', playerDamage: taken }] : []) ?? '';
        expect(blame.test(gate), name + ' ' + gate).toBe(delta < 0);
        if (delta > 0) expect(blame.test(echo), name + ' ' + echo).toBe(false);
        if (delta < 0 && order !== 'free') expect(blame.test(echo), name + ' ' + echo).toBe(true);
      }
  });
});
