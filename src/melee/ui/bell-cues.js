// Comparison copy for launch decks. The complete rule always appears before
// committing. Unknown cards fall back to the rule instead of clipping conditions.
const cues = {
  scarfBreak: '무피격 정밀 패링 → 전진', ironPoint: '밀착 정밀 패링 → 찌르기',
  hookReap: '밀착 십자 방어 → 휩쓸기', hookBind: '중심 패링 → 다음 십자 강화',
  redFlank: '패링과 전진 → 돌파 기세', redPursuit: '돌파 기세 → 기력과 정밀 받기',
  ironMark: '정밀 패링 부위에 표식', ironSting: '밀착 표식에 정밀 반격',
  rootCross: '두 높이 방어 → 뿌리 고정', lowReap: '뿌리 고정 → 휩쓸기 강화',
  latchCenter: '중심 패링 → 걸쇠 축', hingeRing: '걸쇠 축 → 관통 피해 완화',
  laneProbe: '원·중거리 패링 → 기력', advanceWedge: '전진 → 정밀 받기 준비',
  foldedRow: '연결 방어 → 한 부위 가드', pivotStep: '연결 방어 → 강화 카드',
  overlapBrace: '두 부위 방어 → 피해 완화', sleeveSeal: '관통 방어 → 기력',
  slashRelay: '연결 방어 → 베기 준비', crossCurrent: '원·중거리 외곽 패링 → 기력',
  lastWord: '후속기 → 십자 준비', crossCut: '연결 시 반격 강화',
  pursuitBeat: '방어와 전진 → 가드 할인', midnightSteel: '정밀 반격과 밀착 보호',
  leverGuard: '원·중거리 중심 패링 → 기력', resetHook: '갈고리 연계 → 십자 할인',
  scarReading: '피격 → 다음 턴 기력', gatherEdge: '정밀 반격과 축 축적',
  heroNotch: '정밀 반격 · 패링 시 검흔', livBarb: '반격 · 방어 시 가시',
  ironNerve: '첫 피격 완화 · 축 축적',
};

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
