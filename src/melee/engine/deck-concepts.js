// Each starter learns one combat pattern. Drafting its payoff turns that pattern into a deck engine.
const cover = (name, shape, text) => ({ name, text, shape, role: 'cover', cost: shape === 'point' ? 1 : 2 });
const mod = (name, cost, text, bonuses = {}) => ({ name, text, role: 'mod', cost, ...bonuses });
const concept = (name, marker, swap, lead, payoff, support, direction) => ({ name, marker, swap, lead, payoff, support, direction });

export const DECK_CONCEPTS = Object.freeze({
  'red-oath': concept('돌파와 추격', '돌파 기세', 'stance', 'redFlank', 'redPursuit',
    ['laneProbe', 'advanceWedge', 'sleeveSeal'],
    '원·중거리 패링으로 접근하고, 밀착에서 받아내 다음 연사를 맞을 손패와 기력을 갖춘다.'),
  'iron-point': concept('한 점 반복', '철침점', 'stance', 'ironMark', 'ironSting',
    ['advanceWedge', 'pivotStep', 'crossCut'],
    '정밀 패링으로 부위를 기억해 두고, 밀착에서 같은 곳에 다시 들어오는 탄을 강하게 되친다.'),
  'ember-hew': concept('잔열을 모은 강반격', '잔열', 'heavy', 'kilnBank', 'cinderHammer',
    ['crossCut', 'sleeveSeal', 'pivotStep'],
    '밀착 가드에서 잔열을 모은 뒤, 기력이 덜 드는 강반격과 잿불 내리치기를 겹친다.'),
  'haft-brace': concept('십자 가드 순환', '자루 받침', 'cut', 'ashCatch', 'haftWeave',
    ['lastWord', 'foldedRow', 'overlapBrace'],
    '십자로 다른 높이의 두 탄을 받고 한 부위 가드를 이으면, 다음 십자 가드를 일찍 뽑아 싸게 놓는다.'),
  'ossuary-wall': concept('한 줄을 쌓는 방벽', '성벽 층', 'wide', 'ribbedWall', 'whiteGate',
    ['sleeveSeal', 'overlapBrace', 'foldedRow'],
    '같은 줄에 쏟아지는 연사를 막아 벽을 쌓는다. 다음 한 줄 방어를 관통탄을 버틸 보호로 바꾼다.'),
  'shield-march': concept('받고 밀어붙이기', '전진 기세', 'stance', 'marshalGuard', 'marshalRush',
    ['laneProbe', 'advanceWedge', 'overlapBrace'],
    '같은 줄 두 부위를 막아 기세를 모은다. 원거리에서는 두 거리 돌파, 중거리에서는 돌파 후 다음 기력을 얻는다.'),
  'veil-knives': concept('연결 손패 순환', '실매듭', 'assist', 'threadBind', 'threadPivot',
    ['pivotStep', 'foldedRow', 'crossCut'],
    '가까운 가드 두 곳을 잇고 받아낸 뒤, 다음 턴에 한 부위 가드와 강화 카드를 함께 갖춘다.'),
  'shadow-trail': concept('장판 회피의 역습', '잔영', 'stance', 'shadowMark', 'shadowFury',
    ['advanceWedge', 'overlapBrace', 'pivotStep'],
    '장판을 벗어난 순간을 쌓아 두고, 다음 정밀 패링에서 거리에 상관없이 피해를 보탠다.'),
  'thorn-reap': concept('넓게 받아 휩쓸기', '뿌리 고정', 'cut', 'rootCross', 'lowReap',
    ['lastWord', 'crossCut', 'overlapBrace'],
    '높이가 다른 연사를 십자로 받아 뿌리를 내린다. 밀착에서 십자 패링 한 번으로 가시 휩쓸기를 잇는다.'),
  'hinge-hook': concept('중앙 고정과 관통 방어', '걸쇠 축', 'assist', 'latchCenter', 'hingeRing',
    ['sleeveSeal', 'overlapBrace', 'lastWord'],
    '십자 중앙을 패링해 자루를 고정하고, 다음 관통탄을 가로 가드로 받아 피해를 더 줄인다.'),
});

const cards = {
  redFlank: cover('사선 비켜받기', 'point', '한 부위 · 원·중거리에서 이 칸을 패링하고 같은 턴에 전진하면 돌파 기세를 얻는다'),
  redPursuit: cover('핏길 추격', 'cross', '십자 · 밀착에서 막으면 돌파 기세를 써서 다음 턴 기력 +1. 뽑기 더미의 정밀 받기도 다음 손패로 온다.'),
  ironMark: mod('철침점 새기기', 0, '정밀 패링에 성공한 부위를 철침점으로 기억한다.'),
  ironSting: mod('같은 자리를 꿰다', 1, '정밀 반격 +2. 밀착에서 철침점을 다시 정밀 패링하면 그 반격에 +12. 철침점은 사라진다.', { preciseBonus: 2 }),
  kilnBank: mod('가마에 남은 불', 0, '밀착에서 가드로 막으면 잔열을 얻는다. 관통탄을 가드해도 된다.'),
  cinderHammer: mod('재연마 강타', 2, '패링 반격 +7. 잔열이 있으면 기력 −1, 반격 +7 더. 패링하면 잔열은 사라진다.', { counterBonus: 7 }),
  ashCatch: cover('굽은 자루 받침', 'cross', '십자 · 높이가 다른 두 부위를 막으면 자루 받침을 얻는다'),
  haftWeave: cover('자루 잇기', 'point', '한 부위 · CONNECT로 이은 이 칸을 막으면 자루 받침을 써서 다음 턴 첫 십자 가드 기력 −1. 뽑기 더미의 십자 가드도 다음 손패로 온다.'),
  ribbedWall: cover('겹돌 가드', 'row', '가로 한 줄 · 이 줄에서 두 발을 막으면 성벽 층을 얻는다'),
  whiteGate: cover('납골문 닫기', 'row', '가로 한 줄 · 이 줄을 막으면 성벽 층을 써서 다음 턴 첫 피격 피해 −8'),
  marshalGuard: cover('전위 방패', 'row', '가로 한 줄 · 이 줄에서 서로 다른 두 부위를 막으면 전진 기세를 얻는다'),
  marshalRush: mod('두 보폭 밀기', 0, '전진 기세를 써서 돌파한다. 원거리에서 성공하면 두 거리 전진, 중거리에서 성공하면 다음 턴 기력 +1'),
  threadBind: cover('매듭 잇기', 'point', '한 부위 · CONNECT로 이은 이 칸을 막으면 실매듭을 얻는다'),
  threadPivot: mod('실을 당기다', 1, 'CONNECT가 있는 턴에 막으면 실매듭을 써서 뽑기 더미의 한 부위 가드와 강화 카드를 한 장씩 다음 손패로 가져온다'),
  shadowMark: mod('잔영 남기기', 0, '장판을 피하면 잔영을 얻는다'),
  shadowFury: mod('잔영의 칼끝', 1, '정밀 반격 +2. 잔영이 있으면 +9 더. 정밀 패링하면 잔영은 사라진다.', { preciseBonus: 2 }),
  rootCross: cover('뿌리 내린 자루', 'cross', '십자 · 높이가 다른 두 부위를 막으면 뿌리 고정을 얻는다'),
  lowReap: mod('뿌리째 쓸기', 0, '뿌리 고정이 있을 때 가시 휩쓸기를 예약하면 첫 십자 기력 −1, 십자 패링 한 번이면 휩쓸기가 나가고 피해 +8. 맞히면 뿌리 고정은 사라진다.',
    { requiresTechnique: 'hookReap' }),
  latchCenter: cover('축심 받기', 'cross', '십자 · 가운데 칸을 패링하면 걸쇠 축을 얻는다'),
  hingeRing: cover('걸쇠 가로막기', 'row', '가로 한 줄 · 이 줄의 첫 관통탄을 막으면 걸쇠 축을 써서 피해를 5 더 줄인다.'),
};

export const CONCEPT_CARDS = Object.freeze(Object.fromEntries(Object.entries(DECK_CONCEPTS).flatMap(([id, def]) =>
  [def.lead, def.payoff].map((kind) => [kind, Object.freeze({ kind, concept: id, ...cards[kind] })]))));
