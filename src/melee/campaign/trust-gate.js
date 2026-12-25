import { createBattle } from '../engine/battle.js';
import { deckEntryKind } from '../engine/content.js';
import { bellShot } from './gate-fighter-lessons.js';

// 1장 쪽문의 네 싸움 (에고, 작가 요청 2026-12-25: 신뢰를 튜토리얼 안에서 이야기로 겪게 한다).
// 싸움마다 두 합이다. 손패와 화살만 정해 두고, 무엇을 놓을지는 늘 전사가 고른다. 결과는 진짜 규칙이 정한다.
// 체력과 신뢰는 네 싸움 동안 이어진다. 권한 지시를 따라가면 신뢰가 오르내리는 여섯 갈래를 모두 만난다 (tests/melee/trust-gate.test.js).
export const GATE_FIGHTS = 4;
export const GATE_ROUNDS = 2;
const BREATH = 80; // 셋째 싸움 앞에서 숨을 고르면 돌아오는 체력

const straight = (...zones) => zones.map(zone => bellShot(zone));
const red = zone => bellShot(zone, 'heavy');
const low = zone => bellShot(zone, 'drop');
const round = (label, shots, hand, more = {}) => ({ label, shots, hand, ...more });

const FIGHTS = {
  hero: [
    { distance: 'far', order: 'guard', seed: 1, rounds: [
      round('왼 어깨를 노리는 한 발', straight(0), ['assist', 'assist', 'stance']),
      round('양어깨와 복부로 갈라지는 세 발', straight(2, 0, 7), ['assist', 'assist', 'assist']),
    ] },
    { distance: 'far', order: 'guard', seed: 2, rounds: [
      round('어깨 높이로 나란한 두 발', straight(0, 2), ['wide', 'assist', 'stance']),
      round('오래 겨눈 세 발', straight(1, 3, 8), ['assist', 'assist', 'stance'], { aim: 1 }),
    ] },
    { distance: 'mid', order: 'guard', seed: 2, rounds: [
      round('붉은 촉과 뒤따르는 두 발', [red(2), ...straight(3, 7)], ['cut', 'stance']),
      round('다시 오는 붉은 촉', [red(2), ...straight(5)], ['precise', 'assist', 'stance']),
    ] },
    { distance: 'close', order: 'hold', seed: 1, rounds: [
      round('가슴과 복부로 이어지는 두 발', straight(4, 7), ['precise', 'assist', 'ironPoint+'], { only: 'technique' }),
      round('시위에 남은 마지막 한 발', [low(7)], ['precise', 'assist', 'heavy'], { union: true, only: 'finisher' }),
    ] },
  ],
  liv: [
    { distance: 'mid', order: 'press', seed: 2, rounds: [
      round('왼 어깨를 노리는 한 발', straight(0), ['precise', 'assist', 'stance']),
      round('붙은 채 쏘는 두 발', straight(3, 7), ['assist', 'stance']),
    ] },
    { distance: 'far', order: 'press', seed: 1, rounds: [
      round('오래 겨눈 세 발', straight(1, 3, 8), ['wide', 'stance'], { aim: 1 }),
      round('다친 자리로 다시 오는 두 발', straight(3, 1), ['assist', 'stance'], { aim: 1 }),
    ] },
    { distance: 'mid', order: 'press', seed: 2, rounds: [
      round('붉은 촉과 뒤따르는 한 발', [red(7), ...straight(3)], ['shaftGuard', 'assist']),
      round('다시 오는 붉은 촉', [red(7), ...straight(8)], ['precise', 'assist', 'stance']),
    ] },
    { distance: 'close', order: 'hold', seed: 1, rounds: [
      round('가슴과 복부로 이어지는 두 발', straight(4, 7), ['shaftGuard', 'precise', 'hookReap+'], { only: 'technique' }),
      round('시위에 남은 마지막 한 발', [low(7)], ['precise', 'assist', 'heavy'], { union: true, only: 'finisher' }),
    ] },
  ],
};

export const gateFight = (fighter, index) => FIGHTS[fighter === 'liv' ? 'liv' : 'hero'][index];
export const gateUnion = (fighter, index, at) => !!gateFight(fighter, index)?.rounds[at]?.union;

/** 마지막 싸움은 순서가 있다: 전용기로 틈을 열고 그다음에 일섬으로 끝낸다. 나머지 합은 아무것도 막지 않는다. */
export function gatePlans(fighter, index, at, plans) {
  const only = gateFight(fighter, index).rounds[at].only;
  const kept = only === 'finisher' ? plans.filter(p => p.plan.finisher) : only ? plans.filter(p => !p.plan.finisher && p.a.followup?.possible) : plans;
  return kept.length ? kept : plans;
}

/** 이번 합의 손패와 화살을 놓는다. 체력, 거리, 주사위는 그대로 이어진다. */
export function setGateRound(state, fighter, index, at) {
  const { label, shots, hand, aim = 0 } = gateFight(fighter, index).rounds[at];
  const cards = {}, ids = hand.map((entry, i) => `gate-${index}-${at}-${i}`);
  hand.forEach((entry, i) => { const kind = deckEntryKind(entry); cards[ids[i]] = { uid: ids[i], kind, ...(kind !== entry ? { plus: true } : {}) }; });
  return {
    ...state, cards: { ...state.cards, ...cards }, hand: ids, deck: [], discard: [],
    enemy: { ...state.enemy, aim },
    intent: { patternId: `trust-gate-${index}-${at}`, label, distance: state.distance, retreat: false, aim,
      shots: shots.map(shot => ({ ...shot, weights: { ...shot.weights } })) },
  };
}

export const GATE_START = { hp: 100, enemyHp: 240, trust: 0, order: 'free', index: 0, rounds: [] };

export function createGateFight(fighter, { index, hp, enemyHp }) {
  const { distance, seed } = gateFight(fighter, index);
  const battle = createBattle(seed, { startDistance: distance, fighter, fatigue: false, expeditionDeck: ['assist', 'assist', 'assist'] });
  return setGateRound({ ...battle, player: { ...battle.player, hp }, enemy: { ...battle.enemy, hp: enemyHp, maxHp: GATE_START.enemyHp } }, fighter, index, 0);
}

/** 한 싸움이 끝나면 다음 싸움으로 이어지는 것. 셋째 싸움 앞에서는 연이 숨을 고르게 해 준다. */
export function nextGateFight(carry, { hp, enemyHp, trust, order, rounds }) {
  const index = carry.index + 1;
  return { index, hp: index === 2 ? Math.max(BREATH, hp) : hp, enemyHp, trust, order, rounds: [...carry.rounds, ...rounds.map(r => ({ ...r, fight: carry.index }))] };
}
