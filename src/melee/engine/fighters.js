import { START_DECK, TUNING } from './content.js';

const deck = (wide, cut, assist, stance, heavy) => Object.freeze(
  Object.entries({ wide, cut, assist, stance, heavy, precise: TUNING.starterPrecise })
    .flatMap(([kind, count]) => Array(count).fill(kind)),
);

export const FIGHTERS = Object.freeze([
  { id: 'hero', name: '검은 검사', weapon: '장검', deckName: '붉은 맹세', style: '균형의 반격',
    hook: '낯선 흉터, 몸이 먼저 기억하는 검.',
    description: '넓은 가드와 커트 가드로 사선을 읽고, 패링에 성공하면 강반격으로 되갚습니다.', startDeck: START_DECK },
  { id: 'karna', name: '카르나', weapon: '양손 갈고리 도끼', deckName: '잿불의 심장', style: '한 방의 반격',
    hook: '직접 벼린 쇠테를 끊으러 돌아온 대장장이.',
    description: '자세 잡기와 강반격으로 받아낼 한 점을 골라 무거운 일격을 돌려줍니다.', startDeck: deck(2, 1, 1, 1, 3) },
  { id: 'sera', name: '세라', weapon: '방패와 짧은 검', deckName: '납골의 성벽', style: '가로 방어',
    hook: '흰 선 아래 남은 이름을 끝까지 세는 방패.',
    description: '넓은 가드가 많습니다. 같은 높이로 몰려드는 공격을 한 장으로 받아냅니다.', startDeck: deck(3, 1, 2, 1, 1) },
  { id: 'ines', name: '이네스', weapon: '쌍단검', deckName: '장막 아래', style: '연결 방어',
    hook: '사라진 인계책의 박자를 쫓는 두 칼.',
    description: '보조 받기를 다른 방어에 붙입니다. 연결된 부위의 패링 확률을 끌어올립니다.', startDeck: deck(1, 2, 3, 1, 1) },
  { id: 'liv', name: '리브', weapon: '갈고리 장병기', deckName: '가시의 원무', style: '십자 방어',
    hook: '모두가 잊은 이름, 손에 남은 매듭 하나.',
    description: '커트 가드가 많습니다. 서로 다른 높이에서 한 점 주변으로 파고드는 공격을 받습니다.', startDeck: deck(2, 4, 1, 0, 1) },
].map(Object.freeze));

export function fighterFor(id) {
  return FIGHTERS.find((fighter) => fighter.id === id) ?? FIGHTERS[0];
}
