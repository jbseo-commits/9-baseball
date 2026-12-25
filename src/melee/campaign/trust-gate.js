import { createBattle } from '../engine/battle.js';
import { deckEntryKind } from '../engine/content.js';
import { rightOrder } from '../engine/ego.js';
import { bellShot } from './gate-fighter-lessons.js';

// 1장 쪽문의 네 싸움 (에고). 공격은 나만 보고, 전사에게 맞는 말을 골라 신뢰를 얻는다 (docs/melee/TRUST-READING.ko.md).
// 싸움마다 두 합이다. 손패와 화살만 정해 두고, 무엇을 놓을지는 늘 전사가 고른다. 결과는 진짜 규칙이 정한다.
// 체력과 신뢰는 네 싸움 동안 이어진다. 셋째 싸움에서는 답을 짚어 주지 않는다(quiet).
export const GATE_FIGHTS = 4;
export const GATE_ROUNDS = 2;
const BREATH = 80; // 셋째 싸움 앞에서 숨을 고르면 돌아오는 체력

const straight = (...zones) => zones.map(zone => bellShot(zone));
const red = zone => bellShot(zone, 'heavy');
const low = zone => bellShot(zone, 'drop');
const round = (label, shots, hand, more = {}) => ({ label, shots, hand, ...more });

const FIGHTS = {
  hero: [
    // 멀쩡한 검사는 붙잡아도 안 듣는다. 맞고 나서야 네 말이 맞았다고 한다
    { distance: 'far', seed: 1, rounds: [
      round('어깨와 머리로 갈라지는 세 발', straight(0, 1, 5), ['assist', 'stance', 'heavy']),
      round('양어깨와 복부로 갈라지는 세 발', straight(2, 3, 7), ['assist', 'stance', 'heavy']),
    ] },
    // 다친 뒤에는 듣는다. 하지만 또 맞으면 자존심이 고개를 든다
    { distance: 'far', seed: 2, rounds: [
      round('오래 겨눈 네 발', straight(0, 2, 3, 8), ['wide', 'stance'], { aim: 1 }),
      round('이어지는 네 발', straight(1, 5, 6, 0), ['cut', 'stance'], { aim: 1 }),
    ] },
    // 한 대쯤이면 말리지 말고 등을 민다
    { distance: 'mid', quiet: true, seed: 2, rounds: [
      round('붉은 촉과 뒤따르는 한 발', [red(2), ...straight(7)], ['precise', 'stance']),
      round('엇갈리는 두 발', straight(4, 8), ['precise', 'heavy']),
    ] },
    // 뻔한 공격은 맡긴다
    { distance: 'close', seed: 1, rounds: [
      round('가슴과 복부로 이어지는 두 발', straight(4, 7), ['precise', 'assist', 'ironPoint+'], { only: 'technique' }),
      round('시위에 남은 마지막 한 발', [low(7)], ['precise', 'assist', 'heavy'], { union: true, only: 'finisher' }),
    ] },
  ],
  liv: [
    // 안전할 때 등을 밀면 간다. 그런데 다음 합은 크게 온다: 공격이 바뀌면 말도 바꿔야 한다
    { distance: 'far', seed: 2, rounds: [
      round('왼 어깨를 노리는 한 발', straight(0), ['precise', 'assist', 'stance']),
      round('한꺼번에 쏟아지는 다섯 발', straight(2, 3, 8, 1, 6), ['assist', 'stance']),
    ] },
    // 이제 안전한데도, 다친 몸은 발을 못 뗀다
    { distance: 'far', seed: 1, rounds: [
      round('오래 겨눈 한 발', straight(3), ['precise', 'stance'], { aim: 1 }),
      round('다시 오는 한 발', straight(1), ['precise', 'stance'], { aim: 1 }),
    ] },
    // 숨을 고른 뒤, 한 대는 맞는 공격
    { distance: 'mid', quiet: true, seed: 2, rounds: [
      round('붉은 촉과 뒤따르는 두 발', [red(7), ...straight(3, 8)], ['precise', 'assist', 'stance']),
      round('다시 오는 세 발', straight(3, 5, 1), ['wide', 'stance']),
    ] },
    { distance: 'close', seed: 1, rounds: [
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

/** 이번 싸움 첫 합에 맞는 말. 셋째 싸움에서는 화면이 짚어 주지 않는다. */
export const gateAnswer = (state, fighter, index) => (gateFight(fighter, index).quiet ? null : rightOrder(state, fighter));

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
