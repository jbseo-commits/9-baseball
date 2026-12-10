import { describe, expect, it } from 'vitest';
import { commitTurn, createBattle, emptyPlan, ZONES } from '../../src/melee/engine/index.js';
import { describeDefeat, worstContact } from '../../src/melee/ui/defeat-recap.js';

import { createEncounter } from '../../src/melee/engine/encounter.js';
import { doctrineFor } from '../../src/melee/campaign/deck-doctrines.js';
import { conceptDeck } from '../../src/melee/campaign/expedition-draft.js';
import { treeBattleProfile } from '../../src/melee/campaign/tech-trees.js';
import roster from '../../docs/melee/enemy-roster/roster.json';
import manifest from '../../docs/melee/enemy-roster/production/KILN-N01/manifest.json';
import projectiles from '../../docs/melee/enemy-roster/production/projectiles.json';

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
      alternative: undefined, needed: '가슴 관통탄의 피해를 더 줄일 단일 방어 카드가 없었다.',
    });
  });

  it('only counts the first-hit ward if the proposed card also protects the earlier resolved cells', () => {
    for (const [first, verdict] of [[4, '막을'], [8, '줄일']]) {
      const battle = incoming(['assist'], [{ zone: first }, { zone: 4, red: true }]);
      battle.pilot = { relics: [], techWard: 20 };
      const recap = describeDefeat(worstContact(null, battle, commitTurn(battle, emptyPlan())));
      expect(recap.number).toBe(2);
      expect(recap.alternative).toContain(verdict);
    }
    const lastHp = incoming(['assist'], [{ zone: 4, red: true }], { hp: 1 });
    expect(describeDefeat(worstContact(null, lastHp, commitTurn(lastHp, emptyPlan()))).alternative).toBeUndefined();
  });

  it('identifies ground attacks even when there is no visual clip and offers the legal evade action', () => {
    const battle = incoming(['wide'], [{ zone: 7, ground: true }]);
    const result = describeDefeat(worstContact(null, battle, commitTurn(battle, emptyPlan())));
    expect(result.label).toBe('바닥 공격');
    expect(result.alternative).toContain('장판 회피');
  });
});

it('offers the held row guard when its learned form improves an already guarded piercing shot', () => {
  const enemy = roster.enemies.find(({ id }) => id === 'KILN-N01');
  const doctrine = doctrineFor('sera', 'ossuary-wall');
  const expeditionDeck = [...conceptDeck(doctrine), 'ossuaryPlate'];
  const tech = treeBattleProfile({ fighter: 'sera', doctrine: doctrine.id, tree: ['left-fork', 'left-form', 'left-guard'] });
  const battle = createBattle(2, {
    fighter: 'sera', playerHp: 11, expeditionDeck,
    run: { pressure: 1, tech },
    encounter: createEncounter(enemy, manifest, projectiles[enemy.id]),
  });
  expect(battle.hand.map(uid => battle.cards[uid].kind)).toEqual(['assist', 'wide', 'stance']);
  const testGuard = (kind) => commitTurn(battle, {
    ...emptyPlan(), covers: [{ source: battle.hand.find(uid => battle.cards[uid].kind === kind), zone: 8 }],
  });
  const actual = testGuard('assist');
  const alternate = testGuard('wide');
  expect(actual.state.phase).toBe('lost');
  expect(alternate.state.player.hp).toBe(1);
  expect(alternate.state.phase).toBe('plan');
  expect(actual.events.find(event => event.type === 'shot')).toMatchObject({ pierceGuard: true, playerDamage: 6 });
  expect(alternate.events.find(event => event.type === 'shot')).toMatchObject({ pierceGuard: true, playerDamage: 3 });
  const recap = describeDefeat(worstContact(null, battle, actual));
  expect(recap).toMatchObject({ number: 1, lost: 6 });
  expect(recap.alternative).toContain('넓은 가드 → 오른 다리 · 기력 2. 이 한 발의 피해를 줄일 수 있었다 (6 → 3).');
});
