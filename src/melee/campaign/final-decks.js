import { deckEntryKind } from '../engine/content.js';
import { runBattleMods } from './deck-run.js';
import { TECHNIQUE_DRILLS, drillTechnique } from './technique-drills.js';

// Opening choices are reproducible examples of actual upgrade rolls. The technique is
// equipped separately, so all three opening cards use the normal hand and energy rules.
export const FINAL_DECKS = {
  hero: {
    doctrine: 'red-oath', distance: 'mid', backdrop: 'gate',
    placements: [['precise+1', 1], ['wide+0', 4], ['cut+2', 7]],
    reserve: ['redLine', 'redFlank', 'redPursuit', 'assist', 'stance'],
    scene: '머리를 노린 첫 탄을 칼끝으로 흘린다. 장검을 몸 앞으로 거두며 남은 사선을 받고, 마지막 탄이 지나간 틈으로 들어간다.',
  },
  karna: {
    doctrine: 'ember-hew', distance: 'close', backdrop: 'kiln',
    placements: [['precise+8', 7], ['cut+6', 4], ['wide+1', 1]],
    reserve: ['furnaceWeight', 'kilnBank', 'cinderHammer', 'heavy', 'stance'],
    scene: '도끼 자루를 낮춰 복부를 지킨다. 밀착에서 정밀 패링한 힘을 넓게 벌린 두 손으로 받아, 도끼날을 내려친다.',
  },
  sera: {
    doctrine: 'ossuary-wall', distance: 'mid', backdrop: 'grave',
    placements: [['precise+1', 1], ['ribbedWall+0', 4], ['ossuaryPlate+2', 7]],
    reserve: ['whiteGate', 'wide', 'assist', 'stance', 'cut'],
    scene: '머리 위 첫 탄을 거둬 내고 방패를 세운다. 같은 높이로 들어오는 화살을 방패 면으로 받아 다음 공격까지 버틸 틈을 만든다.',
  },
  ines: {
    doctrine: 'veil-knives', distance: 'close', backdrop: 'grave',
    placements: [['veilStitch+0', 1], ['wide+2', 4], ['cut+7', 7]],
    reserve: ['threadBind', 'threadPivot', 'threadGuard', 'assist', 'precise'],
    scene: '한 칼이 머리 위 사선을 비우면 다른 칼이 가슴 앞으로 들어온다. 이어 놓은 두 부위를 받아내고 두 단검의 방향을 뒤집어 되벤다.',
  },
  liv: {
    doctrine: 'thorn-reap', distance: 'close', backdrop: 'high',
    placements: [['reapRoot+1', 3], ['assist+7', 4], ['cut+5', 5]],
    reserve: ['rootCross', 'lowReap', 'wide', 'heavy', 'precise'],
    scene: '장병기를 몸에 가로질러 서로 다른 높이의 탄을 건다. 한 십자 안에서 두 번 받아낸 뒤, 뒷발을 남기고 낮은 호로 쓸어낸다.',
  },
};

export const LIV_FINAL_BUILDS = [
  FINAL_DECKS.liv,
  {
    doctrine: 'thorn-reap', lane: 'right', distance: 'close', backdrop: 'high',
    placements: [['wide+0', 1], ['assist+5', 4], ['rootCross+3', 7]],
    reserve: ['reapBack', 'lowReap', 'stance', 'wide', 'precise'],
    scene: '머리 위를 넓게 막고 복부를 중심으로 짧게 두 번 받는다. 낮춰 둔 갈고리를 비스듬히 끌어 올려 빈틈을 찢는다.',
  },
  {
    doctrine: 'hinge-hook', distance: 'mid', backdrop: 'high',
    placements: [['bindShaft+5', 7], ['assist+3', 4], ['wide+0', 1]],
    reserve: ['latchCenter', 'hingeRing', 'wide', 'stance', 'precise'],
    scene: '파고들던 발을 멈춘다. 십자 중앙의 패링에 맞춰 자루를 세우고 다음 공격에 대비한다.',
  },
  {
    doctrine: 'hinge-hook', lane: 'right', distance: 'mid', backdrop: 'high',
    placements: [['latchCenter+1', 5], ['bindLatch+7', 4], ['cut+3', 3]],
    reserve: ['hingeRing', 'assist', 'wide', 'stance', 'precise'],
    scene: '가슴 앞에 걸쇠를 건다. 십자 중앙에서 패링이 터지면 갈고리를 당겨 거리를 벌린다.',
  },
];

// An entry with a null zone is a modifier. Ground builds use a real floor attack.
const build = (doctrine, lane, distance, backdrop, placements, reserve, scene) =>
  ({ doctrine, lane, distance, backdrop, placements, reserve, scene });

export const FINAL_BUILDS = {
  hero: [
    FINAL_DECKS.hero,
    build('red-oath', 'right', 'mid', 'gate',
      [['precise+1', 1], ['stepGuard+0', 4], ['cut+2', 7]],
      ['redFlank', 'redPursuit', 'assist', 'wide', 'stance'],
      '발을 옮기며 가로로 검을 눕힌다. 머리 위 사선을 흘리고 두 걸음으로 거리를 줄인다.'),
    build('iron-point', 'left', 'close', 'gate',
      [['precise+7', 7], ['cut+6', 4], ['wide+8', 1]],
      ['ironSet', 'ironMark', 'ironSting', 'assist', 'stance'],
      '아래쪽 사선을 칼끝으로 받아낸 뒤 같은 축으로 몸을 낮춰 파고든다.'),
    build('iron-point', 'right', 'close', 'gate',
      [['precise+1', 1], ['knifeBridge+0', 4], ['wide+2', 7]],
      ['ironMark', 'ironSting', 'cut', 'assist', 'heavy'],
      '검을 세워 십자 안으로 오는 연사를 모은다. 한 점에서 칼등을 뒤집어 다음 연사를 끊는다.'),
  ],
  karna: [
    FINAL_DECKS.karna,
    build('ember-hew', 'right', 'close', 'kiln',
      [['furnaceBrace+6', 4], ['wide+8', 1], ['heavy', null]],
      ['kilnBank', 'cinderHammer', 'cut', 'assist', 'precise'],
      '불씨 맞받기로 몸의 중심을 잡고 강반격을 켠다. 패링에 실은 도끼의 무게를 앞으로 보낸다.'),
    build('haft-brace', 'left', 'mid', 'kiln',
      [['precise+1', 1], ['haftCross+0', 4], ['wide+2', 7]],
      ['ashCatch', 'haftWeave', 'cut', 'assist', 'heavy'],
      '양손을 자루 양끝으로 벌린다. 십자 안에서 패링해 충격을 잡아 두고 다음 타격에 대비한다.'),
    build('haft-brace', 'right', 'mid', 'kiln',
      [['precise+7', 7], ['cut+8', 4], ['haftRow+6', 1]],
      ['ashCatch', 'haftWeave', 'wide', 'assist', 'heavy'],
      '상단의 탄을 가로로 받는다. 손목을 돌려 자루로 십자 안의 다음 사선을 걷어 올린다.'),
  ],
  sera: [
    FINAL_DECKS.sera,
    build('ossuary-wall', 'right', 'mid', 'grave',
      [['precise+7', 7], ['cut+6', 4], ['ribbedWall+8', 1]],
      ['ossuarySeal', 'whiteGate', 'wide', 'assist', 'stance'],
      '방패를 낮추고 어깨를 넣어 상단의 연사를 막는다. 틈이 열린 순간 앞으로 방패를 세운다.'),
    build('shield-march', 'left', 'mid', 'grave',
      [['precise+1', 1], ['marchRampart+0', 4], ['cut+2', 7]],
      ['marshalGuard', 'marshalRush', 'wide', 'assist', 'stance'],
      '가슴 높이에서 두 발을 방패로 받아낸다. 뒷발을 밀어 방패와 함께 적 앞으로 들어간다.'),
    build('shield-march', 'right', 'mid', 'grave',
      [['precise+7', 7], ['marchStep+6', 4], ['wide+8', 1]],
      ['marshalGuard', 'marshalRush', 'cut', 'assist', 'stance'],
      '겨드랑이의 빈틈을 가리고 한 줄을 지킨다. 방패의 모서리를 틀어 다음 보폭을 잇는다.'),
  ],
  ines: [
    FINAL_DECKS.ines,
    build('veil-knives', 'right', 'close', 'grave',
      [['precise+1', 1], ['wide+0', 4], ['cut+2', 7]],
      ['veilFang', 'threadBind', 'threadPivot', 'assist', 'threadGuard'],
      '두 칼로 이어진 두 부위를 번갈아 받아낸다. 앞으로 내민 손을 거두면서 한 거리 물러난다.'),
    ...['left', 'right'].map((lane, i) => ({
      ...build('shadow-trail', lane, 'mid', 'grave', [['shadowMark', null]],
        [i ? 'shadowThread' : 'shadowHem', 'precise', 'shadowFury', 'assist', 'cut', 'wide', 'stance'],
        i ? '왼 다리 밑에 표식이 맺힌다. 몸을 틀어 빠져나오며 다음 공격을 받을 잔상을 남긴다.'
          : '왼 다리 밑이 빛난다. 표식이 터지기 직전에 몸을 낮추고 적의 안쪽으로 뛰어든다.'),
      ground: true,
    })),
  ],
  liv: LIV_FINAL_BUILDS,
};

export function finalBuild(fighter, choice = 0) {
  return FINAL_BUILDS[fighter]?.[choice];
}

export function earnedDeckPractice(run, stop) {
  const { tech, relics, pressure, techniqueIndex } = runBattleMods(run, stop);
  if (!tech?.capstone || !run.deck || run.failed || run.finished || run.pending) return null;
  // Use the player's actual opening draw. Field loans belong to the expedition opponent.
  const lesson = TECHNIQUE_DRILLS[tech.signature];
  return {
    ground: Boolean(lesson.ground), label: lesson.ground ? '내 덱 장판 연습' : '내 덱 9연타 연습',
    loadout: {
      fighter: run.fighter, playerHp: run.hp, seedInput: run.seed, startDistance: lesson.distance,
      expeditionDeck: run.deck, runMods: { tech, relics, pressure, techniqueIndex },
    },
  };
}

export function finalDeckLoadout(fighter, choice = 0, slots) {
  const build = finalBuild(fighter, choice);
  const tech = drillTechnique(fighter, build.doctrine, build.lane ?? 'left');
  const opening = build.placements.map(([entry]) => entry);
  const deck = [...opening, ...build.reserve, tech.signature + '+'];
  const selected = slots ?? [0, 1, 2];
  if (selected.length !== 3 || new Set(selected).size !== 3 ||
      selected.some(i => !Number.isInteger(i) || i < 0 || i >= deck.length - 1)) {
    throw new RangeError('Pick three distinct cards from the deck');
  }
  return {
    fighter, seedInput: 18, startDistance: build.distance, expeditionDeck: deck,
    runMods: { openingSlots: selected, openingCards: selected.map(i => deckEntryKind(deck[i])), techniqueIndex: deck.length - 1, relics: ['flask'], tech },
  };
}
