import { CONCEPT_CARDS, DECK_CONCEPTS } from '../engine/deck-concepts.js';
// Comparison copy for launch decks. The complete rule always appears before
// committing. Unknown cards fall back to the rule instead of clipping conditions.
const cues = {
  scarfBreak: '무피격 정밀 패링 → 파고들며 베기 +6', ironPoint: '밀착 정밀 패링 → 찌르기',
  hookReap: '밀착 십자 방어 → 휩쓸기', hookBind: '중심 패링 → 다음 십자 강화',
  redFlank: '패링하며 전진 → 돌파 기세 · 핏길 추격에서 기력 +1', redPursuit: '돌파 기세 + 밀착 방어 → 기력 +1 · 정밀 받기',
  ironMark: '정밀 패링한 부위 기억 → 밀착에서 같은 곳 반격 +12', ironSting: '정밀 반격 +2 · 기억한 곳 밀착 패링 +12',
  rootCross: '두 높이 방어 → 뿌리 고정 · 휩쓸기 +8', lowReap: '뿌리 고정 → 십자 기력 −1 · 휩쓸기 +8',
  latchCenter: '십자 중앙 패링 → 걸쇠 축 · 관통 피해 −5', hingeRing: '걸쇠 축 → 첫 관통탄 피해 −5',
  laneProbe: '원·중거리 패링 → 기력', advanceWedge: '전진 → 정밀 받기 준비',
  foldedRow: '연결 방어 → 한 부위 가드', pivotStep: '연결 방어 → 강화 카드',
  overlapBrace: '두 부위 방어 → 피해 완화', sleeveSeal: '관통 방어 → 기력',
  slashRelay: '연결 방어 → 베기 준비', crossCurrent: '원·중거리 외곽 패링 → 기력',
  lastWord: '후속기 → 십자 준비', crossCut: '연결 시 반격 강화',
  pursuitBeat: '방어와 전진 → 가드 할인', midnightSteel: '정밀 반격과 밀착 보호',
  leverGuard: '원·중거리 중심 패링 → 기력', resetHook: '갈고리 연계 → 십자 할인',
  scarReading: '피격 → 다음 턴 기력', gatherEdge: '정밀 반격과 축 축적',
  heroNotch: '정밀 반격 · 패링 시 검흔', livBarb: '반격 · 방어 시 가시',
  heroWhirl: '가로 방어 → 막은 만큼 검흔', livWhirl: '십자 방어 → 막은 만큼 가시',
  heroSheathe: '두 발 방어 → 검흔 · 기력 +2', livFurl: '두 발 방어 → 가시 +2 · 기력',
  ironNerve: '첫 피격 완화 · 축 축적',
  heroLock: '검흔 모두 → 첫 피격 완화', livPetal: '가시 모두 → 다음 턴 기력',
  heroShade: '베기와 함께 → 절반 피해로 한 번 더', livStorm: '막은 화살마다 베기 +5', livStake: '가시 +1 · 다음 턴 첫 베기 +10',
  // the other doctrines' lead cards name what they set up, not only their trigger
  kilnBank: '밀착 가드 → 잔열 · 재연마 강타 기력 −1·반격 +7', cinderHammer: '반격 +7 · 잔열이면 기력 −1·반격 +7',
  ashCatch: '두 높이 방어 → 자루 받침 · 다음 십자 기력 −1', haftWeave: '연결 방어 → 다음 십자 기력 −1·뽑기',
  ribbedWall: '한 줄 두 발 방어 → 성벽 층 · 다음 첫 피격 −8', whiteGate: '성벽 층 + 방어 → 다음 첫 피격 −8',
  marshalGuard: '한 줄 두 부위 방어 → 전진 기세 · 두 거리 돌파', marshalRush: '전진 기세 → 원 두 거리 돌파 · 중 기력 +1',
  threadBind: '연결해 방어 → 실매듭 · 다음 턴 가드·강화 카드', threadPivot: '실매듭 → 다음 턴 한 부위 가드·강화 카드',
  shadowMark: '장판 회피 → 잔영 · 다음 정밀 반격 +9', shadowFury: '정밀 반격 +2 · 잔영이면 +9',
};

/** The partner of a deck concept card (lead ↔ payoff) with its cue, or null. */
export function pairCue(card) {
  const concept = card?.concept && DECK_CONCEPTS[card.concept];
  if (!concept) return null;
  const partner = card.kind === concept.lead ? concept.payoff : card.kind === concept.payoff ? concept.lead : null;
  const def = partner && CONCEPT_CARDS[partner];
  return def ? { kind: partner, name: def.name, cue: cues[partner] ?? def.text } : null;
}

export function offerCue(card) {
  if (card.hpCost) {
    const gain = card.energyNext ? '다음 기력 +' + card.energyNext : '반격 +' + card.counterBonus;
    return '체력 −' + card.hpCost + '  ·  ' + gain;
  }
  if (card.strike) {
    const { far, mid, close } = card.strike;
    return `원 ${far}  ·  중 ${mid}  ·  밀착 ${close}`;
  }
  return cues[card.kind] ?? card.text;
}

export const doctrineCue = {
  'red-oath': '정밀 패링과 전진', 'iron-point': '한 점에 강한 반격',
  'thorn-reap': '넓게 막고 휩쓸기', 'hinge-hook': '중앙 패링과 관통 방어',
};
