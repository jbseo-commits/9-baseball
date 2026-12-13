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

export function finalBuild(fighter, choice = 0) {
  return fighter === 'liv' ? LIV_FINAL_BUILDS[choice] : FINAL_DECKS[fighter];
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

export function finalDeckLoadout(fighter, choice = 0) {
  const build = finalBuild(fighter, choice);
  const tech = drillTechnique(fighter, build.doctrine, build.lane ?? 'left');
  const opening = build.placements.map(([entry]) => entry);
  const deck = [...opening, ...build.reserve, tech.signature + '+'];
  return {
    fighter, seedInput: 18, startDistance: build.distance, expeditionDeck: deck,
    runMods: { openingCards: opening.map(deckEntryKind), techniqueIndex: deck.length - 1, relics: ['flask'], tech },
  };
}
