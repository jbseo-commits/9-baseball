// Draft cards trade raw coverage for effects that depend on the rest of the hand.
const guard = (name, shape, family, combo, text) => ({
  name, family, role: 'cover', shape, cost: shape === 'point' ? 1 : 2, combo, text,
});
const mod = (name, family, combo, text) => ({ name, family, role: 'mod', cost: 1, combo, text });

export const DRAFT_FAMILIES = {
  advance: '접근', cycle: '순환', ward: '버티기', counter: '반격 연계',
};

export const DRAFT_CARDS = Object.freeze({
  laneProbe: guard('전열 짚기', 'point', 'advance', 'rangedParry',
    '한 부위 · 원·중거리에서 이 칸을 패링하면 다음 턴 기력 +1 · 카드 기력은 턴당 1회'),
  advanceWedge: mod('빈틈 좁히기', 'advance', 'advance',
    '이번 턴 실제로 접근하면 뽑기 더미의 정밀 받기를 다음 손패로 가져온다'),
  foldedRow: guard('되감는 가로막기', 'row', 'cycle', 'linkedPoint',
    '가로 한 줄 · CONNECT로 이어 이 줄을 막으면 뽑기 더미의 한 부위 가드를 다음 손패로 가져온다'),
  pivotStep: guard('이음 받기', 'point', 'cycle', 'linkedMod',
    '한 부위 · CONNECT로 이은 이 칸을 막으면 뽑기 더미의 강화 카드를 다음 손패로 가져온다'),
  overlapBrace: guard('묶음 버티기', 'cross', 'ward', 'doubleGuard',
    '십자 · 범위 안의 서로 다른 두 부위를 방어하면 다음 턴 첫 피격 피해 −4 · 가장 높은 보호만 적용'),
  sleeveSeal: guard('틈새 받아내기', 'row', 'ward', 'pierceGuard',
    '가로 한 줄 · 이 줄을 가드해 관통 피해를 줄이면 다음 턴 기력 +1 · 카드 기력은 턴당 1회'),
  crossCut: { name: '엇물린 반격', family: 'counter', role: 'mod', cost: 1, counterBonus: 11, minLinks: 1,
    text: 'CONNECT 1개 이상이면 이번 턴 패링 반격 +11' },
  slashRelay: { ...guard('칼길 열기', 'row', 'cycle', 'linkedStrike',
    '가로 한 줄 · CONNECT로 이어 이 줄을 막으면 뽑기 더미의 베기 한 장을 다음 손패로 가져온다'), since: 5 },
  crossCurrent: { ...guard('되받는 십자', 'cross', 'advance', 'rangedCrossArm',
    '십자 · 원·중거리에서 십자 중심을 제외한 칸을 패링하면 다음 턴 기력 +1 · 카드 기력은 턴당 1회'), since: 5 },
  lastWord: mod('맞받을 채비', 'counter', 'followup',
    '전용기가 나가면 뽑기 더미의 십자 가드를 다음 손패로 가져온다'),
});

// Characters can add either tactic to either starting doctrine.
export const FIGHTER_DRAFT_CARDS = Object.freeze({
  pursuitBeat: { ...guard('추격의 박자', 'point', 'advance', 'advanceCovered',
    '한 부위 · 이 칸을 방어하고 한 거리 이상 접근하면 다음 턴 첫 한 부위 가드 기력 −1'), owner: 'hero' },
  midnightSteel: { ...mod('철야의 벼림', 'ward', 'closePrecise',
    '정밀 반격 +3. 밀착에서 정밀 패링하면 다음 턴 첫 피격 피해 −6'), owner: 'hero', preciseBonus: 3, ward: 6 },
  forgeFrame: { ...guard('화덕의 받침', 'cross', 'cycle', 'crossToMod',
    '십자 · 서로 다른 두 부위를 방어하면 뽑기 더미의 강화 카드 한 장을 다음 손패로 가져온다'), owner: 'karna' },
  coalPocket: { ...mod('불씨 걷기', 'counter', 'closeGuard',
    '패링 반격 +5. 밀착에서 일반 가드에 성공하면 다음 턴 기력 +1'), owner: 'karna', counterBonus: 5 },
  wallFoot: { ...guard('성벽의 버팀돌', 'row', 'cycle', 'rowToPoint',
    '가로 한 줄 · 이 줄의 두 발을 방어하면 뽑기 더미의 한 부위 가드를 다음 손패로 가져온다'), owner: 'sera' },
  rivetShield: { ...guard('쐐기 박기', 'point', 'ward', 'bracePierce',
    '한 부위 · 이 칸에서 관통탄을 가드해 피해를 줄이면 다음 턴 첫 가로 가드 기력 −1'), owner: 'sera' },
  cornerStitch: { ...guard('모서리 꿰기', 'point', 'cycle', 'linkedParry',
    '한 부위 · CONNECT로 이은 이 칸에서 패링하면 다음 턴 첫 한 부위 가드 기력 −1'), owner: 'ines' },
  quietExit: { ...mod('재 위의 발끝', 'ward', 'evadeWard',
    '정밀 반격 +3. 장판을 회피하면 다음 턴 첫 피격 피해 −6'), owner: 'ines', preciseBonus: 3, ward: 6 },
  leverGuard: { ...guard('지렛대 받기', 'cross', 'advance', 'rangedCrossCentre',
    '십자 · 원·중거리에서 중앙 칸을 패링하면 다음 턴 기력 +1'), owner: 'liv' },
  resetHook: { ...mod('갈고리 거두기', 'counter', 'hookReturn',
    '정밀 반격 +3. 가시 휩쓸기나 갈고리 고정이 발동하면 다음 턴 첫 십자 가드 기력 −1'), owner: 'liv', preciseBonus: 3 },
});
