// Cards earned at the first fork. Each belongs to the fighter, including in older deck views.
import { touchText } from './touch-text.js';
const cover = (owner, name, shape, parryBonus, needsLink = false) => ({
  owner, name, role: 'cover', shape, cost: shape === 'point' ? 1 : 2, parryBonus, needsLink,
  text: `${{ point: '한 부위', row: '가로 한 줄', cross: '십자' }[shape]} · ${needsLink ? '연결된 카드로 놓으면 ' : ''}${touchText('범위를', parryBonus)}`,
});
const edge = (owner, name, counterBonus, preciseBonus) => ({
  owner, name, role: 'mod', cost: counterBonus ? 1 : 0, counterBonus, preciseBonus,
  text: `${counterBonus ? `패링 반격 +${counterBonus} · ` : ''}정밀 패링 추가 +${preciseBonus}`,
});

export const TECH_CARDS = Object.freeze(Object.fromEntries(Object.entries({
  redLine: cover('hero', '핏실 좁히기', 'point', 0.24, true),
  stepGuard: cover('hero', '발굽 가드', 'row', 0.18),
  ironSet: edge('hero', '철침의 초점', 0, 10),
  knifeBridge: cover('hero', '칼등 교차', 'cross', 0.18),
  furnaceWeight: edge('karna', '용광의 무게', 7, 6),
  furnaceBrace: cover('karna', '불씨 맞받기', 'cross', 0.24),
  haftCross: cover('karna', '가로댄 자루', 'cross', 0.20),
  haftRow: cover('karna', '재받이 걸침', 'row', 0.22, true),
  ossuaryPlate: cover('sera', '납골 겹쇠', 'row', 0.21),
  ossuarySeal: cover('sera', '벽 틈 봉인', 'point', 0.25),
  marchRampart: cover('sera', '전진 방벽', 'row', 0.18),
  marchStep: cover('sera', '방패 어깻길', 'cross', 0.23, true),
  veilStitch: cover('ines', '장막 꿰매기', 'point', 0.28, true),
  veilFang: edge('ines', '이빨 고쳐 쥐기', 4, 8),
  shadowHem: cover('ines', '그림자 옷단', 'cross', 0.26, true),
  shadowThread: cover('ines', '흩어진 실', 'point', 0.20),
  reapRoot: cover('liv', '가시뿌리 가드', 'cross', 0.22),
  reapBack: edge('liv', '자루 반동', 8, 5),
  bindShaft: cover('liv', '축 세우기', 'cross', 0.20),
  bindLatch: cover('liv', '갈고리 걸쇠', 'point', 0.29, true),
}).map(([kind, card]) => [kind, { ...card, kind }])));
