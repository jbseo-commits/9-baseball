import { CARD_DEFS, deckEntryKind } from '../engine/content.js';
import { commitTurn, createBattle } from '../engine/battle.js';
import { emptyPlan } from '../engine/plan.js';
import { bellShot, lowTrap } from './gate-fighter-lessons.js';
import { campAtNight, spareCard } from './deck-run.js';
import { reachFor, settleWish } from './card-wish.js';

// 2장 모닥불 (가안, docs/melee/TUTORIAL-ALL-SYSTEMS.ko.md). 쪽문을 연 밤, 큰 문으로 떠나기 전에 내가 고르는 것들을 배운다.
// 여기서 정한 덱, 카드, 약속, 야영은 원정 한 벌(run)에 모았다가 마지막에 한 번만 넘긴다. 덤은 없다:
// 배운 카드는 남는 기본 카드와 맞바꾸고, 단련과 덜어내기는 1막의 야영을 미리 쓴다.
export const NIGHT_SCENES = ['pile', 'deck', 'range', 'break', 'trade', 'promise', 'rest'];

const straight = (...zones) => zones.map(zone => ({ ...bellShot(zone), zone }));
const HABIT = { name: '흉내 낸 버릇', text: '첫 발을 제대로 끊으면 뒤가 멈추고, 다음 턴에 틈이 난다.', fx: null, gauge: null, marks: [] };
const habit = (rule, name, note) => ({ special: { rule, name, tier: 'elite', text: HABIT.name }, gimmick: { ...HABIT, tone: 'threat', note } });

/**
 * 풀려난 사수의 과녁. 한 합마다 손패와 화살만 정해 두고 결과는 진짜 규칙이 정한다.
 * demo: 에고에서 전사가 보여 주는 수. 덱빌딩에서는 화면이 권하는 수다. 다르게 두어도 다음 합으로 넘어간다.
 * done: 그 합에서 겪으려던 일이 정말 일어났는가. 사수의 다음 말이 달라진다.
 */
const RANGES = {
  range: [
    { id: 'gather', label: '양팔을 노리는 두 발', shots: straight(3, 5), hand: ['wide', 'assist', 'stance'], charge: 1,
      demo: { covers: [['wide', 4]] }, done: ({ state }) => state.pilot.charge === 2 },
    { id: 'spend', label: '가슴과 복부로 이어지는 두 발', shots: straight(4, 7), hand: ['cut', 'assist', 'heavy'], charge: 2,
      demo: { covers: [['cut', 4]], focus: true }, done: ({ analysis }) => !!analysis.focus },
    { id: 'floor', label: '발밑의 울림과 뒤따르는 한 발', shots: [lowTrap, ...straight(1)], hand: ['assist', 'precise', 'stance'],
      demo: { covers: [['assist', 1]], evade: true }, done: ({ events }) => events.some(e => e.type === 'shot' && e.kind === 'evade') },
  ],
  break: [
    { id: 'precise', label: '가슴부터 네 발', shots: straight(4, 1, 6, 5), hand: ['precise', 'assist', 'stance'],
      ...habit('precise', '한 점 연사', '첫 발을 정밀 받기로 끊는다'), demo: { covers: [['precise', 4]] }, done: broke },
    { id: 'connect', label: '왼 팔부터 네 발', shots: straight(3, 8, 1, 7), hand: ['assist', 'assist', 'stance'],
      ...habit('connect', '이어 쏘기', '첫 발을 이은 방어로 막는다'), demo: { covers: [['assist', 3], ['assist', 4]] }, done: broke },
    { id: 'evade', label: '발밑부터 네 발', shots: [lowTrap, ...straight(4, 2, 5)], hand: ['assist', 'stance', 'heavy'],
      ...habit('evade', '발목 걸기', '첫 장판을 피한다'), demo: { covers: [], evade: true }, done: broke },
    { id: 'open', label: '시위가 풀린 틈', shots: straight(4), hand: ['assist', 'quickCut', 'heavy'], armor: 1.5,
      gimmick: { ...HABIT, tone: 'open', note: '틈이 났다 · 주는 피해 1.5배' }, demo: { covers: [['assist', 4]], mods: ['quickCut', 'heavy'] },
      done: ({ events }) => events.some(e => e.type === 'strike' && e.enemyDamage > 0) },
  ],
};
function broke({ events }) { return events.some(e => e.type === 'interrupt'); }

export const nightRounds = scene => RANGES[scene];
const FOE = { hp: 240, floor: 140 }, BODY = 70; // 촉을 뭉툭하게 갈았다. 과녁에서는 아무도 쓰러지지 않는다

/** 이번 합의 손패와 화살을 놓는다. 거리와 주사위는 그대로 이어진다. */
export function setNightRound(state, scene, at) {
  const { label, shots, hand, charge, special = null, gimmick, armor } = RANGES[scene][at];
  const ids = hand.map((_, i) => `night-${scene}-${at}-${i}`);
  return {
    ...state, phase: 'plan', turn: at + 1, energy: 3, hand: ids, deck: [], discard: [], fatigue: null,
    cards: { ...state.cards, ...Object.fromEntries(hand.map((kind, i) => [ids[i], { uid: ids[i], kind }])) },
    player: { ...state.player, hp: Math.max(BODY, state.player.hp) },
    enemy: { ...state.enemy, aim: 0, maxHp: FOE.hp, hp: Math.max(FOE.floor, Math.min(FOE.hp, state.enemy.hp)) },
    pilot: { ...state.pilot, ...(charge == null ? {} : { charge }) },
    intent: { patternId: `night-${scene}-${at}`, label, distance: state.distance, retreat: false, aim: 0, special,
      ...(gimmick ? { gimmick } : {}), ...(armor ? { armor } : {}),
      shots: shots.map(shot => ({ ...shot, weights: { ...shot.weights } })) },
  };
}

export function createNightRange(fighter, scene) {
  const battle = createBattle(scene === 'range' ? 3 : 5, { startDistance: 'mid', fighter, fatigue: false, expeditionDeck: ['assist', 'assist', 'assist'], run: {} });
  return setNightRound({ ...battle, enemy: { ...battle.enemy, hp: FOE.hp }, stats: { ...battle.stats, evades: 0 } }, scene, 0);
}

export function nightDemo(state, scene, at) {
  const { covers, mods = [], focus = false, evade = false } = RANGES[scene][at].demo;
  const left = [...state.hand], take = kind => left.splice(left.findIndex(uid => state.cards[uid].kind === kind), 1)[0];
  return { ...emptyPlan(), covers: covers.map(([kind, zone]) => ({ source: take(kind), zone })), mods: mods.map(take), ...(focus ? { focus } : {}), ...(evade ? { evade } : {}) };
}

/** 한 합의 결과. 다음 합을 얹은 상태로 바꾸고, 겪으려던 일이 일어났는지 적는다. */
export function followNight(outcome, scene, at) {
  const done = RANGES[scene][at].done(outcome), last = at === RANGES[scene].length - 1;
  const state = last ? { ...outcome.state, phase: 'plan' } : setNightRound(outcome.state, scene, at + 1);
  const turn = outcome.events.findLast(e => e.type === 'turn');
  if (turn && !last) turn.intent = state.intent;
  return { ...outcome, state, done };
}

// ── 사수가 흙바닥에 그린 동작 셋: 막지 않고 먼저 치기, 피를 내고 얻는 힘, 한 번 쓰면 사라지는 숨 ──
// 막는 카드를 내주고 치는 카드를 배우면 원정이 뚜렷이 어려워진다(모의 원정). 그래서 두 사람 모두 덜 아쉬운 강화 카드를 내준다.
export const NIGHT_CARDS = { hero: ['heroLunge', 'heroScar', 'lastBreath'], liv: ['livSweep', 'tideTurn', 'ironNerve'] };
const GIVES = { hero: ['stance'], liv: ['heavy', 'stance'] };
export const nightSpare = run => GIVES[run.fighter].find(kind => run.deck.includes(kind)) ?? spareCard(run);
export const nightCards = run => NIGHT_CARDS[run.fighter].filter(kind => !run.deck.some(entry => deckEntryKind(entry) === kind));

/** 에고: 셋 가운데 전사가 손을 뻗는 동작 */
export const nightWish = run => reachFor(run, nightCards(run).map(kind => ({ kind })));

/** 남는 기본 카드 한 장을 놓고 새 동작을 배운다. 덱의 장수는 그대로다. */
export function learnAtNight(run, kind, wish = null) {
  const spare = nightSpare(run);
  if (!spare || !nightCards(run).includes(kind)) return { run, reply: null };
  const deck = [...run.deck];
  deck[deck.lastIndexOf(spare)] = kind;
  const settled = wish ? settleWish(run, wish, { kind }) : null;
  return { run: { ...run, deck, ...(settled ? { trust: settled.trust, wish: settled.wish } : {}) }, reply: settled?.reply ?? null, change: settled?.change ?? 0, spare: CARD_DEFS[spare].name };
}

// ── 이 몸이 아는 것: 열 가지 동작을 셋씩 떠올린다. 뽑고 버리고 다시 섞는 것은 전투와 같은 규칙이다 ──
export const openPile = run => createBattle(run.seed, { fighter: run.fighter, expeditionDeck: run.deck });
export const turnPile = state => commitTurn({ ...state, intent: { ...state.intent, shots: [], retreat: false } }, emptyPlan()).state;

export { campAtNight };
