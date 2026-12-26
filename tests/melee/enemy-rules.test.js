import { beforeAll, describe, expect, it } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { armored, forecastVolleyDamage, landedDamage } from '../../src/melee/engine/content.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';
import { RULES, learnRule } from '../../src/melee/engine/rules/index.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

// 작가 2026-12-26: "모든 몬스터 및 엘리트 보스들이 특별한 기믹이 있게"
const ids = Object.keys(ENEMIES), foes = {};
beforeAll(async () => { for (const id of ids) foes[id] = (await loadEncounter(id)).encounter; });
const fight = (id, seed = 7, more = {}) => createBattle(seed, { fighter: 'hero', encounter: { ...foes[id], hp: 900 }, playerHp: 100, ...more });
const heal = state => ({ ...state, player: { ...state.player, hp: 100 } });
const tough = state => ({ ...state, enemy: { ...state.enemy, hp: Math.max(state.enemy.hp, state.enemy.phase === 2 ? 300 : 700) } });
// 카드가 넉넉한 손: 규칙만 보려고 뽑기 운을 뺀다
const PLAYS = {
  맞기만: () => emptyPlan(),
  막기: s => STRATEGIES.turtle(s),
  치기: s => STRATEGIES.greedy(s),
  붙기: s => STRATEGIES.rush(s),
};
const shape = i => [i.label, i.gimmick.tone, i.armor ?? 1, i.retreat ? 'r' : '', i.special?.rule ?? '', ...i.shots.map(x => `${x.ground ? 'g' : x.red != null ? 'p' : 's'}${x.power ?? 0}${x.split ? '/' : ''}`)].join(' ');
const spots = i => shape({ ...i, label: '' }) + i.shots.map(x => x.zone).join('');
const run = (id, play, turns, distance = 'far') => {
  let state = fight(id, 7, { startDistance: distance });
  const seen = [];
  for (let i = 0; i < turns && state.phase === 'plan'; i++) {
    seen.push(state.intent);
    state = commitTurn(state, PLAYS[play](state)).state;
    if (state.phase === 'plan') state = tough(heal(state));
  }
  return { seen, state };
};

describe('몬스터마다 다른 기믹', () => {
  it('여든 마리 모두 자기 이름과 자기 설명을 가진다', () => {
    expect(ids).toHaveLength(80);
    expect(Object.keys(RULES).sort()).toEqual([...ids].sort());
    expect(new Set(ids.map(id => RULES[id].name)).size).toBe(80);
    expect(new Set(ids.map(id => RULES[id].text)).size).toBe(80);
    for (const id of ids) {
      expect(RULES[id].name.length, id).toBeLessThanOrEqual(10);
      expect(RULES[id].text.length, id).toBeLessThanOrEqual(90);
      expect(RULES[id].text, id).toMatch(/\.$/);
    }
  });

  it('이름만 다른 것이 아니라 실제 공격도 서로 다르다', () => {
    // 부위를 빼고 발 수, 종류, 세기, 틈, 배율의 흐름만 견준다. 자리를 옮겨 다니는 것이 곧 기믹인 몇 마리만 자리까지 본다
    const flow = new Map(), place = new Set();
    let twins = 0;
    for (const id of ids) {
      const seen = Object.keys(PLAYS).map(play => run(id, play, 6).seen);
      const key = seen.map(list => list.map(i => shape({ ...i, label: '' })).join('|')).join('\n');
      if (flow.has(key)) twins++;
      flow.set(key, id);
      place.add(seen.map(list => list.map(spots).join('|')).join('\n'));
    }
    expect(twins).toBeLessThanOrEqual(3);
    expect(place.size).toBe(80);
  }, 60000);

  it('여섯 턴 안에 적어도 세 가지 다른 공격을 하고, 어떤 상황에서도 규칙대로 낼 수 있는 공격이다', () => {
    for (const id of ids) {
      const kinds = new Set();
      for (const play of Object.keys(PLAYS)) for (const distance of ['far', 'close']) {
        for (const intent of run(id, play, 7, distance).seen) {
          kinds.add(spots(intent));
          expect(intent.gimmick.note, id).toBeTruthy();
          expect(intent.gimmick.note.length, `${id} ${intent.gimmick.note}`).toBeLessThanOrEqual(24);
          expect(intent.shots.length, id).toBeGreaterThan(0);
          expect(intent.shots.length, id).toBeLessThanOrEqual(9);
          for (const shot of intent.shots) {
            expect(shot.zone, id).toBeGreaterThanOrEqual(0);
            expect(shot.zone, id).toBeLessThanOrEqual(8);
            expect(shot.visual.socket, id).toBeTruthy();
          }
          const [lead] = intent.shots;
          if (intent.special?.rule === 'evade') expect(lead.ground, `${id} ${intent.label}`).toBe(true);
          if (intent.special && intent.special.rule !== 'evade') expect(lead.ground, `${id} ${intent.label}`).toBe(false);
          if (intent.special?.rule === 'connect') expect(lead.red, `${id} ${intent.label}`).toBeNull();
        }
      }
      expect(kinds.size, id).toBeGreaterThanOrEqual(3);
    }
  }, 60000);

  it('모든 엘리트와 보스에게는 끊을 수 있는 큰 공격이나 드러나는 틈이 있다', () => {
    for (const id of ids.filter(x => ENEMIES[x].tier !== 'normal')) {
      let ways = 0;
      for (const play of Object.keys(PLAYS)) for (const d of ['far', 'mid', 'close']) {
        let state = fight(id, 7, { startDistance: d });
        for (let i = 0; i < 9 && state.phase === 'plan'; i++) {
          if (state.intent.gimmick.tone === 'open' || state.intent.armor > 1) ways++;
          if (state.intent.special) { // 끊는 데 성공하면 다음 턴에 반드시 값이 있다
            const after = structuredClone(state);
            after.turn++;
            learnRule(after, state, { hits: [], parries: [state.intent.shots[0].zone], guards: [], evaded: state.intent.shots[0].ground, perfect: true, dealt: 10, broken: true, covered: [], centers: [], moved: false, move: null });
            expect(encounterIntent(after).shots.length, `${id} ${state.intent.label}`).toBeLessThanOrEqual(state.intent.shots.length);
            ways++;
          }
          state = commitTurn(state, PLAYS[play](state)).state;
          if (state.phase === 'plan') state = tough(heal(state));
        }
      }
      expect(ways, id).toBeGreaterThan(2);
    }
  }, 60000);

  it('같은 전투는 다시 해도 같고, 기억에는 저장할 수 있는 값만 남는다', () => {
    for (const id of ids) {
      const a = run(id, '치기', 5), b = run(id, '치기', 5);
      expect(a.seen).toEqual(b.seen);
      expect(encounterIntent({ ...a.state, intent: a.seen.at(-1) }).shots.length).toBeGreaterThan(0);
      expect(JSON.parse(JSON.stringify(a.state.enemy.rule ?? {})), id).toEqual(a.state.enemy.rule ?? {});
    }
  }, 60000);

  it('예측한 피해가 실제로 맞는 피해와 같다: 더 센 발, 약한 발, 나뉜 발', () => {
    let strong = 0, split = 0;
    for (const id of ids) for (const distance of ['far', 'mid', 'close']) {
      let state = fight(id, 11, { startDistance: distance });
      for (let i = 0; i < 6; i++) {
        const plan = emptyPlan(), a = analysePlan(state, plan), hp = state.player.hp;
        const next = commitTurn(state, plan);
        const taken = next.events.filter(e => e.type === 'shot').reduce((n, e) => n + e.playerDamage, 0);
        expect(taken, `${id} ${state.intent.label}`).toBe(Math.round(forecastVolleyDamage(state, a.shots)));
        strong += state.intent.shots.some(x => x.power > 0); split += state.intent.shots.some(x => x.split);
        if (next.state.phase !== 'plan') break;
        state = heal(next.state);
        expect(hp).toBeGreaterThan(0);
      }
    }
    expect(strong).toBeGreaterThan(30);
    expect(split).toBeGreaterThan(5);
  }, 60000);

  it('모든 공격을 무대가 끝까지 보여 준다', () => {
    for (const id of ids) for (const play of ['맞기만', '치기']) {
      let state = fight(id, 5, { startDistance: play === '치기' ? 'mid' : 'far' });
      for (let i = 0; i < 6 && state.phase === 'plan'; i++) {
        const { events, state: next } = commitTurn(state, PLAYS[play](state));
        const script = compileTurn(events), shots = events.filter(e => e.type === 'shot').length;
        expect(script.cues.filter(c => c.type === 'contact'), `${id} ${state.intent.label}`).toHaveLength(shots);
        expect(script.cues.every(c => Number.isFinite(c.t) && c.t <= script.duration + .001), id).toBe(true);
        state = next.phase === 'plan' ? tough(heal(next)) : next;
      }
    }
  }, 60000);
});

const card = zone => ({ covers: [{ source: 'P', zone }] });
const withPrecise = state => ({ ...state, energy: 9, cards: { ...state.cards, P: { uid: 'P', kind: 'precise' }, W1: { uid: 'W1', kind: 'wide' }, W2: { uid: 'W2', kind: 'wide' }, W3: { uid: 'W3', kind: 'wide' } }, hand: ['P', 'W1', 'W2', 'W3'] });
const wall = { ...emptyPlan(), covers: [{ source: 'W1', zone: 1 }, { source: 'W2', zone: 4 }, { source: 'W3', zone: 7 }] };
const go = (state, plan) => commitTurn(withPrecise(state), { ...emptyPlan(), ...plan }).state;

describe('기믹이 내가 한 일에 답한다', () => {
  it('깨진 종꼬마: 맞은 자리로 다시 오고, 막으면 오지 않는다', () => {
    const start = fight('BELL-N01'), zones = start.intent.shots.map(x => x.zone);
    const hit = go(start, {}), safe = go(start, wall);
    expect(hit.intent.gimmick.marks).toEqual(zones);
    expect(hit.intent.shots.map(x => x.zone)).toEqual(expect.arrayContaining(zones));
    expect(safe.intent.gimmick.marks).toEqual([]);
    expect(hit.intent.shots.length).toBeGreaterThan(safe.intent.shots.length);
  });
  it('종문 걸쇠꾼: 닫힌 문은 피해가 절반, 열린 문은 1.5배', () => {
    let state = fight('BELL-E02');
    expect(state.intent.armor).toBe(.5);
    expect(armored(state, 20)).toBe(10);
    state = go(go(state, wall), wall);
    expect(state.intent.gimmick.tone).toBe('open');
    expect(armored(state, 20)).toBe(30);
    const latch = go(fight('BELL-E02'), wall), broken = go(latch, card(latch.intent.shots[0].zone));
    expect(broken.intent.label).toBe('열린 문');
  });
  it('잔향 운반자: 지난 순서에 한 발을 더한다', () => {
    const start = fight('BELL-E03'), first = start.intent.shots.map(x => x.zone), next = go(start, {});
    expect(next.intent.shots.map(x => x.zone).slice(0, first.length)).toEqual(first);
    expect(next.intent.shots).toHaveLength(first.length + 1);
  });
  it('밀리고, 끌려가고, 묶이고, 빼앗긴다', () => {
    const swept = go(fight('KITE-B01', 7, { startDistance: 'mid' }), {}), dragged = go(fight('REEL-N03'), {}), tied = go(fight('ROOT-N01'), {});
    expect(swept.distance).toBe('far');
    expect(dragged.distance).toBe('mid');
    expect(tied.player.bind).toEqual({ move: 1 });
    expect(analysePlan(tied, { ...emptyPlan(), move: true }).errors[0]).toContain('발이 묶여');
    expect(go(tied, wall).player.bind).toBeUndefined();
    const start = fight('ASH-N04'), robbed = go(start, {});
    expect(robbed.energy).toBe(start.energy - 1);
    const sealed = go(fight('SCRIPT-N02'), {}), free = go(fight('SCRIPT-N02'), wall);
    expect(sealed.hand).toHaveLength(free.hand.length - 1);
  });
  it('뿌리 문턱지기: 두면 아물고, 바닥을 피하면 끊긴다', () => {
    let state = fight('ROOT-B01');
    state = go(state, {}); state.player.hp = 100; state.enemy.hp -= 50;
    const before = state.enemy.hp, left = commitTurn(state, emptyPlan());
    expect(left.state.enemy.hp).toBeGreaterThan(before);
    expect(left.events.some(e => e.type === 'mend')).toBe(true);
    const deep = heal(left.state);
    expect(deep.intent.special?.rule).toBe('evade');
    expect(go(deep, { evade: true }).intent.label).toBe('끊긴 뿌리');
  });
  it('거리마다 다르게 쏜다', () => {
    for (const id of ['BELL-N02', 'BELL-E01', 'KITE-N04', 'ASH-N03', 'ASH-E02', 'NAIL-E01', 'ROOT-E02', 'TIDE-E03']) {
      expect(new Set(['far', 'mid', 'close'].map(startDistance => shape(fight(id, 3, { startDistance }).intent))).size, id).toBeGreaterThan(1);
    }
    const near = fight('BELL-N02', 3, { startDistance: 'mid' }), far = fight('BELL-N02', 3);
    expect(landedDamage(far, false, far.intent.shots[0].power)).toBeLessThan(landedDamage(near, false, near.intent.shots[0].power));
  });
});
