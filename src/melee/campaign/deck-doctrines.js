import { fighterFor } from '../engine/fighters.js';

function doctrine(id, name, technique, lesson, cards) {
  const deck = Object.entries(cards).flatMap(([kind, count]) => Array(count).fill(kind));
  return { id, name, technique, lesson, deck };
}

export const DECK_DOCTRINES = {
  hero: [
    doctrine('red-oath', '붉은 서약', 'scarfBreak', '정밀 받기 한 장으로 사격선 안쪽을 파고든다. 자세 잡기로 진입 턴의 반격을 강하게 만든다.', { wide: 2, cut: 1, assist: 2, stance: 2, heavy: 1, precise: 2 }),
    doctrine('iron-point', '철야의 칼끝', 'ironPoint', '거리를 좁힌 뒤 한 부위에 집중한다. 가드보다 밀착 정밀 패링과 무거운 막타에 덱을 쓴다.', { wide: 1, cut: 1, assist: 1, stance: 2, heavy: 2, precise: 3 }),
  ],
  karna: [
    doctrine('ember-hew', '잿불의 심장', 'emberHew', '강반격과 정밀 받기로 밀착한 순간을 노린다. 성공하면 갈고리 도끼로 한 번 더 내리친다.', { wide: 1, cut: 1, assist: 1, stance: 1, heavy: 4, precise: 2 }),
    doctrine('haft-brace', '재받침', 'haftBrace', '도끼 자루를 세워 중간 사선을 받는다. 커트 가드의 비용을 낮춰 다음 턴의 손패를 넓힌다.', { wide: 1, cut: 4, assist: 1, stance: 1, heavy: 1, precise: 2 }),
  ],
  sera: [
    doctrine('ossuary-wall', '납골의 성벽', 'shieldHold', '한 줄을 붙잡고 다음 턴의 기력을 남긴다. 연사 앞에서 자리를 지키는 방패 덱이다.', { wide: 4, cut: 1, assist: 2, stance: 1, precise: 2 }),
    doctrine('shield-march', '철문 행진', 'shieldRush', '같은 높이의 두 발만 골라 막고 방패를 앞세운다. 가까워진 다음 턴에 정밀 반격을 준비한다.', { wide: 3, cut: 1, assist: 1, stance: 2, heavy: 1, precise: 2 }),
  ],
  ines: [
    doctrine('veil-knives', '장막 아래', 'crossRiposte', '이웃한 두 방어점을 잇고 밀착에서 쌍단검으로 반격한다. 접촉 순서가 베는 각도를 결정한다.', { wide: 1, cut: 1, assist: 4, stance: 1, heavy: 1, precise: 2 }),
    doctrine('shadow-trail', '사라진 발자국', 'shadowStep', '발밑 표식이 터지기 전에 빠져나간다. 틈이 난 다음 턴에 커트 가드와 연결 방어를 함께 쓴다.', { wide: 2, cut: 3, assist: 2, stance: 1, precise: 2 }),
  ],
  liv: [
    doctrine('thorn-reap', '가시의 원무', 'hookReap', '십자 한 장으로 높이가 다른 두 발을 받아낸다. 밀착에서는 장병기의 낮은 휩쓸기로 그 틈을 친다.', { wide: 1, cut: 4, assist: 1, heavy: 2, precise: 2 }),
    doctrine('hinge-hook', '갈고리의 축', 'hookBind', '십자 중앙을 패링한 뒤 자루를 고정한다. 다음 턴에 그 십자의 패링 범위를 강화한다.', { wide: 1, cut: 3, assist: 2, stance: 1, precise: 3 }),
  ],
};

export const doctrinesFor = (fighter) => DECK_DOCTRINES[fighter] ?? [];
export const doctrineFor = (fighter, id) => doctrinesFor(fighter).find((entry) => entry.id === id);
export const runDeckName = (run) => doctrineFor(run.fighter, run.doctrine)?.name ?? fighterFor(run.fighter).deckName;

const applications = {
  scarfBreak: ['mid', ['precise', 'assist', 'stance']],
  ironPoint: ['close', ['precise', 'assist', 'stance']],
  emberHew: ['close', ['precise', 'heavy', 'assist']],
  haftBrace: ['mid', ['cut', 'precise', 'assist']],
  shieldHold: ['mid', ['wide', 'precise', 'assist']],
  shieldRush: ['mid', ['wide', 'precise', 'assist']],
  crossRiposte: ['close', ['precise', 'assist', 'stance']],
  shadowStep: ['mid', ['assist', 'cut', 'stance'], 'TIDE-N03'],
  hookReap: ['close', ['cut', 'precise', 'heavy']],
  hookBind: ['mid', ['cut', 'precise', 'assist']],
};

// After the gate, select a native opponent whose range and targets exercise the chosen doctrine.
export function doctrineOpening(fighter, id) {
  const technique = doctrineFor(fighter, id)?.technique;
  if (!technique) return null;
  const [distance, openingCards, enemy = 'BELL-N01'] = applications[technique];
  return { enemy, distance, openingCards };
}
