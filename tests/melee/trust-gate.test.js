import { describe, expect, it } from 'vitest';
import { gateAnswer, GATE_FIGHTS, GATE_START } from '../../src/melee/campaign/trust-gate.js';
import { gateMemory } from '../../src/melee/campaign/ego-gate.js';
import { egoOrdersFor } from '../../src/melee/ui/ego-mode.js';
import { fightOpener } from '../../src/melee/ui/order-dialogue.js';
import { playGateFight } from './gate-fight.js';

const follow = fighter => {
  let carry = GATE_START;
  const fights = [];
  for (let i = 0; i < GATE_FIGHTS; i++) { const played = playGateFight(fighter, carry); fights.push(played); carry = played.carry; }
  return { fights, carry, rounds: fights.flatMap(f => f.rounds) };
};
const kindsIn = rounds => new Set(rounds.flatMap(r => r.decision.plan.covers.map(c => r.before.cards[c.source].kind)));
const events = rounds => rounds.flatMap(r => r.events);

describe.each(['hero', 'liv'])('1장 쪽문의 네 싸움 · %s', fighter => {
  it('공격을 읽고 맞는 말을 하면 끝까지 신뢰가 떨어지지 않고, 거부도 한 번은 만난다', () => {
    const { rounds } = follow(fighter);
    expect(rounds.every(r => r.delta >= 0)).toBe(true);
    expect(rounds.some(r => r.decision.refused)).toBe(true);
    expect(rounds.some(r => r.order !== 'free' && !r.decision.refused && r.delta > 0)).toBe(true);
    expect(rounds.at(-1).sync).toBeGreaterThan(.5);
    expect(rounds.at(-1).sync).toBeLessThan(1); // 진짜 100%는 원정에서 처음 만난다
  });

  it('싸움마다 공격의 크기가 정해져 있어, 어떤 길로 와도 가르치는 것이 같다', () => {
    const kinds = fighter === 'hero' ? ['heavy', 'heavy', 'heavy', 'heavy', 'graze', 'graze', 'safe'] : ['safe', 'heavy', 'safe', 'safe', 'graze', 'graze', 'safe'];
    for (const orders of [[], 'keep', ['free', 'free'], ['press', 'hold'], ['hold', 'press']]) {
      let carry = GATE_START; const seen = [];
      for (let i = 0; i < GATE_FIGHTS; i++) { const p = playGateFight(fighter, carry, orders); seen.push(...p.rounds.map(r => r.kind)); carry = p.carry; }
      expect(seen.slice(0, 7)).toEqual(kinds);
    }
  });

  it('셋째 싸움은 답을 짚어 주지 않는다. 틀리면 크게 깎이고 까닭이 나온다', () => {
    const { fights } = follow(fighter);
    const states = fights.map(f => f.rounds[0].before);
    expect(states.map((s, i) => gateAnswer(s, fighter, i))).toEqual(fighter === 'hero' ? ['hold', 'hold', null, 'free'] : ['press', 'press', null, 'press']);
    const wrong = playGateFight(fighter, fights[1].carry, fighter === 'hero' ? ['hold', 'hold'] : ['press', 'press']).rounds[0];
    expect(wrong.decision.refused).toBeNull();
    expect(wrong.raw).toBe(-.2);
    expect(wrong.why).toBe('엇나간 말에 다쳤다');
  });

  it('가드, 패링, 붉은 촉, 정밀 받기, 돌파, 전용기, 일섬, 합일을 모두 실제 규칙으로 겪는다', () => {
    const { rounds, fights } = follow(fighter), seen = events(rounds);
    const shots = seen.filter(e => e.type === 'shot');
    for (const kind of ['guard', 'parry', 'hit']) expect(shots.some(e => e.kind === kind), kind).toBe(true);
    expect(rounds.some(r => r.before.intent.shots.some(s => s.red != null) || shots.some(s => s.red))).toBe(true);
    const covers = kindsIn(rounds);
    for (const kind of ['assist', 'precise', 'wide', fighter === 'liv' ? 'shaftGuard' : 'cut']) expect(covers.has(kind), kind).toBe(true);
    expect(rounds.some(r => r.decision.plan.move)).toBe(true);
    expect(rounds.some(r => r.before.enemy.aim > 0)).toBe(true);
    const [techniqueTurn, strike] = fights[3].rounds;
    expect(techniqueTurn.events.some(e => e.type === 'followup')).toBe(true);
    expect(techniqueTurn.decision.plan.finisher).toBe(false);
    expect(strike.united).toBe(true);
    expect(strike.decision.plan.finisher).toBe(true);
    expect(strike.events.some(e => e.finisher)).toBe(true);
    expect(strike.delta).toBe(0); // 빌려 온 한 합의 합일은 신뢰를 움직이지 않는다
  });

  it('체력과 신뢰는 이어지고, 숨 고르기는 셋째 싸움 앞에서 한 번뿐이다', () => {
    const { fights } = follow(fighter);
    for (let i = 1; i < fights.length; i++) {
      const start = fights[i].rounds[0].before, last = fights[i - 1];
      expect(start.player.hp).toBe(i === 2 ? Math.max(80, last.state.player.hp) : last.state.player.hp);
      expect(start.enemy.hp).toBe(last.state.enemy.hp);
      expect(fights[i].rounds[0].sync - fights[i].rounds[0].delta).toBeCloseTo(last.rounds.at(-1).sync);
    }
    expect(fights[1].rounds[0].before.player.hp).toBeLessThan(100); // 첫 상처를 안고 간다
  });

  it('같은 지시는 늘 같은 결과가 나온다', () => {
    const line = () => follow(fighter).rounds.map(r => [r.taken, r.dealt, r.delta]);
    expect(line()).toEqual(line());
  });

  it('어떤 지시를 골라도 아무도 쓰러지지 않고 마지막에는 전용기와 일섬이 나온다', () => {
    const orders = egoOrdersFor(fighter);
    let front = [GATE_START];
    for (let i = 0; i < GATE_FIGHTS; i++) {
      const next = new Map();
      for (const carry of front) for (const a of orders) for (const b of orders) {
        if (i) expect(fightOpener(fighter, i, carry.rounds)).toBeTruthy();
        const { state, rounds, carry: on } = playGateFight(fighter, carry, [a, b]);
        expect(state.phase).toBe('plan');
        expect(state.player.hp).toBeGreaterThan(40);
        if (i === 3) {
          expect(rounds[0].events.some(e => e.type === 'followup')).toBe(true);
          expect(rounds[1].events.some(e => e.finisher)).toBe(true);
          expect(['refused', 'held', 'trusted', 'heard']).toContain(gateMemory(on.rounds));
        }
        next.set([on.hp, on.enemyHp, on.trust].join(), on);
      }
      front = [...next.values()];
    }
  });
});
