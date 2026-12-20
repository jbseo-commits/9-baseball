import { describe, expect, it } from 'vitest';
import { commitTurn, createBattle, emptyPlan, ZONES } from '../../src/melee/engine/index.js';
import { describeDefeat, worstContact } from '../../src/melee/ui/defeat-recap.js';

function incoming(kinds, shots, { hp = 100, energy = 3 } = {}) {
  const battle = createBattle(11, { fighter: 'sera', playerHp: hp, expeditionDeck: kinds });
  battle.hand = Object.keys(battle.cards);
  battle.energy = energy;
  battle.intent = {
    ...battle.intent,
    shots: shots.map(({ zone, red = false, ground = false }) => ({
      ...battle.intent.shots[0], zone, weights: { [zone]: 1 }, red: red ? zone : null, ground,
    })),
  };
  return battle;
}

describe('a defeat recap only uses contacts which landed and the hand present that turn', () => {
  it('does not count blood paid before a clean first parry as an incoming hit', () => {
    const battle = incoming(['wide'], [{ zone: 3 }, { zone: 4 }]);
    const events = [
      { type: 'plan' },
      { type: 'pay', amount: 4, playerHp: 96 },
      { type: 'shot', index: 0, zone: 3, kind: 'parry', playerHp: 96, playerDamage: 0 },
    ];
    expect(worstContact(null, battle, { events })).toBeNull();
    events.push({ type: 'shot', index: 1, zone: 4, kind: 'hit', playerHp: 93, playerDamage: 3 });
    expect(worstContact(null, battle, { events })).toMatchObject({ lost: 3, shot: { index: 1 } });
  });

  it('remembers the largest actual HP drop across turns, excluding overkill and untouched later shots', () => {
    const initial = incoming(['wide'], [{ zone: 3 }, { zone: 4, red: true }]);
    const outcome = commitTurn(initial, emptyPlan());
    const first = worstContact(null, initial, outcome);
    expect(describeDefeat(first)).toMatchObject({
      number: 2, turn: initial.turn, zone: ZONES[4].name, label: '관통탄', defence: '방어를 놓지 않음',
    });
    const beforeDefeat = incoming(['heavy'], [{ zone: 8, red: true }, { zone: 2 }], { hp: 1 });
    const last = commitTurn(beforeDefeat, emptyPlan());
    expect(last.state.phase).toBe('lost');
    expect(worstContact(first, beforeDefeat, last)).toBe(first);
    expect(describeDefeat(worstContact(null, beforeDefeat, last))).toMatchObject({ lost: 1, number: 1, alternative: undefined });
    expect(describeDefeat(first).alternative).toContain('줄일');
  });

  it('uses the originally placed defence, offers the actual precise card, and respects insufficient energy', () => {
    const battle = incoming(['wide', 'precise'], [{ zone: 4, red: true }]);
    const wide = battle.hand.find((uid) => battle.cards[uid].kind === 'wide');
    const plan = { ...emptyPlan(), covers: [{ source: wide, zone: 4 }] };
    const result = describeDefeat(worstContact(null, battle, commitTurn(battle, plan)));
    expect(result.defence).toContain('넓은 가드(가슴)');
    expect(result.alternative).toContain('정밀 받기 → 가슴');
    const exhausted = incoming(['precise'], [{ zone: 4, red: true }], { energy: 0 });
    expect(describeDefeat(worstContact(null, exhausted, commitTurn(exhausted, emptyPlan())))).toMatchObject({
      alternative: undefined, needed: '가슴 정밀 패링',
    });
  });

  it('identifies ground attacks even when there is no visual clip and offers the legal evade action', () => {
    const battle = incoming(['wide'], [{ zone: 7, ground: true }]);
    const result = describeDefeat(worstContact(null, battle, commitTurn(battle, emptyPlan())));
    expect(result.label).toBe('바닥 공격');
    expect(result.alternative).toContain('장판 회피');
  });
});
