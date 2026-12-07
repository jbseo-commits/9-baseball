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
    '이번 턴 실제로 접근하면 현재 뽑기 더미에 있는 정밀 받기를 다음 손패로 준비'),
  foldedRow: guard('되감는 가로막기', 'row', 'cycle', 'linkedPoint',
    '가로 한 줄 · CONNECT 후 이 줄을 방어하면 현재 뽑기 더미의 한 부위 가드를 다음 손패로 준비'),
  pivotStep: guard('이음 받기', 'point', 'cycle', 'linkedMod',
    '한 부위 · CONNECT 후 이 칸을 방어하면 현재 뽑기 더미의 강화 카드를 다음 손패로 준비'),
  overlapBrace: guard('묶음 버티기', 'cross', 'ward', 'doubleGuard',
    '십자 · 범위 안의 서로 다른 두 부위를 방어하면 다음 턴 첫 피격 피해 −4 · 가장 높은 보호만 적용'),
  sleeveSeal: guard('틈새 받아내기', 'row', 'ward', 'pierceGuard',
    '가로 한 줄 · 이 줄을 가드해 관통 피해를 줄이면 다음 턴 기력 +1 · 카드 기력은 턴당 1회'),
  crossCut: { name: '엇물린 반격', family: 'counter', role: 'mod', cost: 1, counterBonus: 11, minLinks: 1,
    text: 'CONNECT 1개 이상이면 이번 턴 패링 반격 +11' },
  lastWord: mod('맞받을 채비', 'counter', 'followup',
    '후속기 발동 후 현재 뽑기 더미의 십자 가드를 다음 손패로 준비'),
});
