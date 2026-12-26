// 덱빌딩 깊이 (가안 2026-12-16, 작가 요청 "덱빌딩하는 맛이 전혀 없다"): cards that do something other than guard.
// Every number here is a Claude 가안 for the author to confirm. The effects are plain data read by plan.js
// (forecast and cost) and battle.js (resolution), so the screen and the resolver use the same numbers.
//
//   strike {far, mid, close}  베기: direct damage after the volley, by the turn's starting distance. Takes a cover slot.
//   woundStrike N             위험 베기: +N strike damage for each hit the hero took this turn.
//   hpCost N                  체력 지불: paid when the plan is committed, before the volley. Never the last point.
//   draw N / energyNext N     뽑기 / 기력: next turn's hand and energy. energyNow N: this turn's energy (the card pays for itself).
//   woundEnergy N             each hit taken this turn gives next turn +1 energy, up to N.
//   shield N                  this turn's first hit does N less.
//   exhaust                   소모: once played, the card leaves this fight.
//   stack…                    축: a per-fight counter named for each fighter (AXES), built by these cards and
//   stackOnCover N            a guard card: +N for each shot caught inside its own cells.
//   tally {need, energy, stack}  막아 낸 수: paid once when the turn caught at least `need` shots (guard or parry).
//   flourish                  the turn's 화려한 막기 is drawn in full (presentation only).
//   strikeOnBlock N           베기: +N strike damage for each shot caught this turn (guard or parry).
//   echo K                    the turn's whole 베기 lands once more for K of what it dealt (needs a strike this turn).
//   strikeNext N              next turn's first 베기 hits N harder; lost if that turn has none.
//   sole                      its spend is the choice: no other spender may share the turn.
//   spend {…}                 spent all at once by payoffs: strike / counter / shield per point, draw / energy capped.

import { touchText } from './touch-text.js';
import { DECK_CONCEPTS } from './deck-concepts.js';

export const AXIS_MAX = 6;
export const SPEND_CAP = 3; // a spent energy payoff gives at most this much (draw is held to NEXT_TURN_CAP.draw)
export const NEXT_TURN_CAP = { draw: 2, energy: 3 };
export const MAX_HAND = 5; // 뽑기 and 가벼운 짐 together never draw past five cards (landscape hand width)

export const AXES = Object.freeze({
  hero: { name: '검흔', text: '패링과 결단이 칼날에 남긴 자국. 베기로 터뜨린다.' },
  karna: { name: '화력', text: '받아낸 충격을 달군 불. 강반격에 싣는다.' },
  sera: { name: '방벽', text: '버틴 만큼 쌓이는 돌. 피해를 막거나 성문을 부순다.' },
  ines: { name: '실타래', text: '이어 둔 실. 다음 손패와 기력으로 당긴다.' },
  liv: { name: '가시', text: '박아 둔 가시. 한 번의 낫질로 거둔다.' },
});

export const RARITIES = Object.freeze({
  common: { name: '일반', weight: 60 },
  uncommon: { name: '고급', weight: 30 },
  rare: { name: '전설', weight: 10 },
});

const STRIKE = (far, mid, close) => Object.freeze({ far, mid, close });
const card = (name, rarity, cost, text, effect = {}) => ({ name, rarity, role: 'mod', cost, text, depth: true, ...effect });
// 화려한 막기 카드 (가안 2026-12-23): 막기 성공이 축이 되는 가드와, 여러 발을 막아 낸 턴의 보상. 보상 버전 6부터 나온다.
const FLOURISH = { flourish: true, since: 6 };
// 받은 영상의 장면으로 만든 카드 (작가 확정 2026-12-26). 보상 버전 7부터 나온다. sole: 축을 쓰는 다른 카드와 함께 낼 수 없다
const SCENE = { since: 7 };
// 2단계 (작가 확정 2026-12-26). 보상 버전 8부터 나온다
const SCENE2 = { since: 8 };

export const DEPTH_CARDS = Object.freeze({
  // 공용 12장: 어떤 전사의 덱에도 들어간다.
  quickCut: card('짧은 베기', 'common', 1, '베기 · 연사 뒤 원 3 / 중 8 / 밀착 12 피해 · 방어 칸 하나를 쓴다',
    { strike: STRIKE(3, 8, 12) }),
  readyBreath: card('숨 고르기', 'common', 0, '이번 턴 기력 +1 · 다음 턴 손패 +1', { energyNow: 1, draw: 1 }),
  storeStrength: card('기력 비축', 'common', 1, '다음 턴 기력 +2', { energyNext: 2 }),
  bloodPrice: card('피의 값', 'common', 0, '체력 4를 내고 이번 턴 패링 반격 +8', { hpCost: 4, counterBonus: 8 }),
  scarReading: card('상처 읽기', 'common', 0, '이번 턴 맞을 때마다 다음 턴 기력 +1 (최대 2)', { woundEnergy: 2 }),
  gatherEdge: card('결 모으기', 'common', 0, '정밀 반격 +2 · 축 +1 · 이번 턴 패링할 때마다 축 +1', { preciseBonus: 2, stack: 1, stackOnParry: 1 }),
  woundCut: card('상처 베기', 'uncommon', 1, '베기 · 원 0 / 중 4 / 밀착 8 · 이번 턴 맞은 공격마다 +6',
    { strike: STRIKE(0, 4, 8), woundStrike: 6 }),
  edgeBurst: card('축 터뜨리기', 'uncommon', 1, '베기 · 원 3 / 중 6 / 밀착 9 · 축을 모두 써서 1마다 +3',
    { strike: STRIKE(3, 6, 9), spend: { strike: 3 } }),
  lastBreath: card('마지막 숨', 'uncommon', 0, '소모 · 다음 턴 기력 +2, 손패 +1', { exhaust: true, energyNext: 2, draw: 1 }),
  ironNerve: card('강철 신경', 'uncommon', 1, '소모 · 이번 턴 첫 피격 피해 −8 · 축 +2', { exhaust: true, shield: 8, stack: 2 }),
  cleave: card('일도양단', 'rare', 2, '소모 · 베기 · 원 10 / 중 20 / 밀착 30', { exhaust: true, strike: STRIKE(10, 20, 30) }),
  tideTurn: card('흐름 뒤집기', 'rare', 0, '소모 · 체력 6을 내고 다음 턴 기력 +3, 손패 +2',
    { exhaust: true, hpCost: 6, energyNext: 3, draw: 2 }),

  // 검은 검사 · 검흔: 패링으로 새기고 베기로 터뜨린다.
  heroNotch: { ...card('칼자국 새기기', 'common', 0, '정밀 반격 +2 · 이번 턴 패링할 때마다 검흔 +1',
    { preciseBonus: 2, stackOnParry: 1 }), owner: 'hero' },
  heroLunge: { ...card('파고드는 베기', 'common', 1, '베기 · 원 5 / 중 9 / 밀착 9', { strike: STRIKE(5, 9, 9) }), owner: 'hero' },
  heroFocus: { ...card('검 끝 고르기', 'common', 0, '다음 턴 손패 +1, 기력 +1', { draw: 1, energyNext: 1 }), owner: 'hero' },
  heroScar: { ...card('피로 새긴 맹세', 'uncommon', 0, '체력 4 · 검흔 +2 · 이번 턴 패링 반격 +4',
    { hpCost: 4, stack: 2, counterBonus: 4 }), owner: 'hero' },
  heroRelease: { ...card('검흔 베기', 'uncommon', 1, '베기 · 원 2 / 중 6 / 밀착 10 · 검흔을 모두 써서 1마다 +4',
    { strike: STRIKE(2, 6, 10), spend: { strike: 4 } }), owner: 'hero' },
  heroOath: { ...card('맹세의 일격', 'rare', 2, '소모 · 베기 · 원 8 / 중 16 / 밀착 24 · 검흔 1마다 +3',
    { exhaust: true, strike: STRIKE(8, 16, 24), spend: { strike: 3 } }), owner: 'hero' },
  heroWhirl: { ...card('칼 돌려막기', 'uncommon', 2, '가로 한 줄 · 이 줄에서 막을 때마다 검흔 +1 (가드·패링)',
    { ...FLOURISH, role: 'cover', shape: 'row', stackOnCover: 1 }), owner: 'hero' },
  heroSheathe: { ...card('칼 돌려 거두기', 'uncommon', 0, '이번 턴 두 발 이상 막으면 검흔 +1 · 다음 턴 기력 +2',
    { ...FLOURISH, tally: { need: 2, stack: 1, energy: 2 } }), owner: 'hero' },
  heroMoon: { ...card('달빛 관통', 'uncommon', 2, '제자리에서 꿰뚫는 베기 · 원 14 / 중 10 / 밀착 6', { ...SCENE, strike: STRIKE(14, 10, 6) }), owner: 'hero' },
  heroLock: { ...card('맹세의 자물쇠', 'uncommon', 1, '이번 턴 첫 피격 피해 −3 · 검흔을 모두 써서 1마다 −3 더 · 검흔을 쓰는 카드는 한 턴에 하나',
    { ...SCENE, shield: 3, spend: { shield: 3 }, sole: true }), owner: 'hero' },
  heroShade: { ...card('붉은 그림자', 'rare', 1, '소모 · 베기와 함께 낸다 · 이번 턴의 베기를 분신이 절반 피해로 따라 벤다',
    { ...SCENE2, exhaust: true, echo: .5 }), owner: 'hero' },

  // 카르나 · 화력: 받아낸 충격을 강반격에 싣는다.
  karnaStoke: { ...card('풀무질', 'common', 0, '이번 턴 패링 반격 +2 · 패링할 때마다 화력 +2', { counterBonus: 2, stackOnParry: 2 }), owner: 'karna' },
  karnaHew: { ...card('도끼 내려찍기', 'common', 2, '베기 · 원 3 / 중 12 / 밀착 18', { strike: STRIKE(3, 12, 18) }), owner: 'karna' },
  karnaBellows: { ...card('숨 불어넣기', 'common', 0, '다음 턴 기력 +1 · 화력 +1', { energyNext: 1, stack: 1 }), owner: 'karna' },
  karnaBurn: { ...card('달군 살갗', 'uncommon', 0, '이번 턴 맞을 때마다 화력 +2, 다음 턴 기력 +1 (최대 1)',
    { stackOnHit: 2, woundEnergy: 1 }), owner: 'karna' },
  karnaBlast: { ...card('화력 쏟기', 'uncommon', 1, '패링 반격 +5 · 화력을 모두 써서 1마다 반격 +3',
    { counterBonus: 5, spend: { counter: 3 } }), owner: 'karna' },
  karnaEruption: { ...card('분화', 'rare', 1, '소모 · 베기 · 원 2 / 중 8 / 밀착 12 · 화력 1마다 +5',
    { exhaust: true, strike: STRIKE(2, 8, 12), spend: { strike: 5 } }), owner: 'karna' },

  // 세라 · 방벽: 버틴 만큼 쌓아 막거나 부순다.
  seraStone: { ...card('돌 쌓기', 'common', 0, '이번 턴 첫 피격 피해 −2 · 가드할 때마다 방벽 +2 (패링 제외)', { shield: 2, stackOnGuard: 2 }), owner: 'sera' },
  seraBash: { ...card('방패 치기', 'common', 1, '베기 · 원 0 / 중 8 / 밀착 13', { strike: STRIKE(0, 8, 13) }), owner: 'sera' },
  seraRation: { ...card('행군 식량', 'common', 0, '다음 턴 손패 +1 · 방벽 +1', { draw: 1, stack: 1 }), owner: 'sera' },
  seraBrace: { ...card('몸으로 받기', 'uncommon', 0, '이번 턴 첫 피격 피해 −3 · 맞을 때마다 방벽 +2',
    { shield: 3, stackOnHit: 2 }), owner: 'sera' },
  seraBulwark: { ...card('방벽 세우기', 'uncommon', 1, '이번 턴 첫 피격 피해 −4 · 방벽을 모두 써서 1마다 −4 더',
    { shield: 4, spend: { shield: 4 } }), owner: 'sera' },
  seraRam: { ...card('성문 부수기', 'rare', 2, '소모 · 베기 · 원 5 / 중 13 / 밀착 18 · 방벽 1마다 +4',
    { exhaust: true, strike: STRIKE(5, 13, 18), spend: { strike: 4 } }), owner: 'sera' },

  // 이네스 · 실타래: 이은 가드를 다음 손패와 기력으로 당긴다.
  inesSpool: { ...card('실 감기', 'common', 0, '정밀 반격 +2 · 실타래 +1 · CONNECT 하나마다 실타래 +1', { preciseBonus: 2, stack: 1, stackOnLink: 1 }), owner: 'ines' },
  inesNeedle: { ...card('바늘 찌르기', 'common', 1, '베기 · 원 5 / 중 8 / 밀착 10', { strike: STRIKE(5, 8, 10) }), owner: 'ines' },
  inesWeave: { ...card('다음 수 짜기', 'common', 0, '다음 턴 손패 +2', { draw: 2 }), owner: 'ines' },
  inesGap: { ...card('일부러 흘린 틈', 'uncommon', 0, '정밀 반격 +3 · 이번 턴 맞을 때마다 실타래 +2',
    { preciseBonus: 3, stackOnHit: 2 }), owner: 'ines' },
  inesPull: { ...card('실 당기기', 'uncommon', 0, '다음 턴 손패 +1 · 실타래를 모두 써서 1마다 기력 +1 (최대 3)',
    { draw: 1, spend: { energy: 1 } }), owner: 'ines' },
  inesTapestry: { ...card('수놓은 칼날', 'rare', 1, '소모 · 베기 · 원 5 / 중 8 / 밀착 11 · 실타래 1마다 +4 · 다음 턴 손패 +1',
    { exhaust: true, strike: STRIKE(5, 8, 11), spend: { strike: 4 }, draw: 1 }), owner: 'ines' },

  // 리브 · 가시: 막을 때마다 박고 한 번에 거둔다.
  livBarb: { ...card('가시 심기', 'common', 0, '이번 턴 패링 반격 +2 · 막을 때마다 가시 +1 (가드·패링)', { counterBonus: 2, stackOnGuard: 1, stackOnParry: 1 }), owner: 'liv' },
  livSweep: { ...card('낮게 쓸기', 'common', 2, '베기 · 원 4 / 중 12 / 밀착 16 · 가시 +1', { strike: STRIKE(4, 12, 16), stack: 1 }), owner: 'liv' },
  livCoil: { ...card('감아쥐기', 'common', 0, '다음 턴 기력 +1, 손패 +1', { energyNext: 1, draw: 1 }), owner: 'liv' },
  livBleed: { ...card('피 묻은 가시', 'uncommon', 0, '체력 3 · 가시 +3 · 이번 턴 패링 반격 +4', { hpCost: 3, stack: 3, counterBonus: 4 }), owner: 'liv' },
  livReap: { ...card('가시 거두기', 'uncommon', 1, '베기 · 원 2 / 중 6 / 밀착 9 · 가시를 모두 써서 1마다 +3',
    { strike: STRIKE(2, 6, 9), spend: { strike: 3 } }), owner: 'liv' },
  livHarvest: { ...card('수확의 낫질', 'rare', 2, '소모 · 베기 · 원 5 / 중 13 / 밀착 20 · 가시 1마다 +4',
    { exhaust: true, strike: STRIKE(5, 13, 20), spend: { strike: 4 } }), owner: 'liv' },
  livWhirl: { ...card('낫 돌려막기', 'uncommon', 2, '십자 · 이 칸에서 막을 때마다 가시 +1 (가드·패링)',
    { ...FLOURISH, role: 'cover', shape: 'cross', stackOnCover: 1 }), owner: 'liv' },
  livFurl: { ...card('낫 돌려 거두기', 'uncommon', 0, '이번 턴 두 발 이상 막으면 가시 +2 · 다음 턴 기력 +1',
    { ...FLOURISH, tally: { need: 2, stack: 2, energy: 1 } }), owner: 'liv' },
  livPetal: { ...card('꽃비', 'uncommon', 0, '가시를 모두 써서 1마다 다음 턴 기력 +1 (최대 3) · 가시를 쓰는 카드는 한 턴에 하나',
    { ...SCENE, spend: { energy: 1 }, sole: true }), owner: 'liv' },
  livStorm: { ...card('금빛 회오리', 'rare', 2, '소모 · 베기 · 원 4 / 중 8 / 밀착 12 · 이번 턴 막은 화살마다 +5 (가드·패링)',
    { ...SCENE2, exhaust: true, strike: STRIKE(4, 8, 12), strikeOnBlock: 5 }), owner: 'liv' },
  livStake: { ...card('사슬 말뚝', 'uncommon', 1, '가시 +1 · 다음 턴 첫 베기 +10', { ...SCENE2, stack: 1, strikeNext: 10 }), owner: 'liv' },
});

const GAIN_FIELDS = ['stack', 'stackOnParry', 'stackOnGuard', 'stackOnHit', 'stackOnLink', 'stackOnCover', 'tally'];
export const usesAxis = (def) => !!def && [...GAIN_FIELDS, 'spend'].some((field) => def[field] != null);
/** Builds the axis (a card a payoff needs first). */
export const buildsAxis = (def) => !!def && GAIN_FIELDS.some((field) => def[field] != null);

export const GENERIC_DEPTH = Object.freeze(Object.keys(DEPTH_CARDS).filter((kind) => !DEPTH_CARDS[kind].owner));
export const depthCardsFor = (fighter) => Object.keys(DEPTH_CARDS).filter((kind) => DEPTH_CARDS[kind].owner === fighter);

const plusStrike = (strike, n) => Object.freeze(Object.fromEntries(Object.entries(strike).map(([d, v]) => [d, v + n])));

/** 단련 of a depth card (가안): a strike hits +3, a paid card costs one less, a free card grows its own effect. */
export function upgradeDepth(def, plus) {
  if (def.role === 'cover') return { ...plus, plusParry: 0.15, text: `${def.text} · 단련: ${touchText('이 카드 칸을', .15)}` };
  if (def.tally) return { ...plus, tally: { ...def.tally, stack: def.tally.stack + 1 }, text: `${def.text} · 단련: 축 +1` };
  if (def.strike) return { ...plus, strike: plusStrike(def.strike, 3), text: `${def.text} · 단련: 베기 +3` };
  if (def.cost) return { ...plus, cost: def.cost - 1, text: `${def.text} · 단련: 기력 −1` };
  if (def.hpCost) return { ...plus, hpCost: Math.max(1, def.hpCost - 2), text: `${def.text} · 단련: 체력 지불 −2` };
  if (usesAxis(def)) return { ...plus, stack: (def.stack ?? 0) + 1, text: `${def.text} · 단련: 축 +1` };
  if (def.woundEnergy) return { ...plus, woundEnergy: def.woundEnergy + 1, text: `${def.text} · 단련: 최대 +1` };
  return { ...plus, draw: (def.draw ?? 0) + 1, text: `${def.text} · 단련: 손패 +1` };
}

/** A card's rarity for offers and badges. Older draft cards keep their place: generic 일반, a fighter's own 고급,
 *  a deck concept's lead 고급 and its payoff 전설. Starter cards have none. */
export function cardRarity(def) {
  if (!def || def.basic) return null;
  if (def.rarity) return def.rarity;
  if (def.concept) return DECK_CONCEPTS[def.concept]?.payoff === def.kind ? 'rare' : 'uncommon';
  if (def.role === 'followup') return 'rare';
  if (def.owner) return 'uncommon';
  return def.family ? 'common' : null;
}

/** What a depth card is for, in the words the cards use: 베기 · 위험 · 뽑기 · 기력 · 축 · 소모. */
export function depthRoles(def) {
  if (!def?.depth) return [];
  return [
    def.role === 'cover' && '방어',
    (def.strike || def.echo || def.strikeNext) && '베기',
    (def.hpCost || def.woundStrike || def.woundEnergy || def.stackOnHit) && '위험',
    def.draw && '뽑기',
    (def.energyNext || def.energyNow || def.tally?.energy || def.spend?.energy) && '기력',
    usesAxis(def) && '축',
    def.exhaust && '소모',
  ].filter(Boolean);
}
