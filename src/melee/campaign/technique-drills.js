import { encounterIntent } from '../engine/encounter.js';
import { techTreeFor, treeBattleProfile } from './tech-trees.js';

const drill = (distance, zones, card, guide) => ({ distance, zones, card, guide });

export const TECHNIQUE_DRILLS = {
  scarfBreak: drill('mid', [4], 'assist', '가슴에 정밀 받기를 놓고 붉은 파문을 예약하면, 패링 후 한 거리 파고들며 벱니다.'),
  ironPoint: drill('close', [4], 'assist', '가슴에 정밀 받기를 놓고 철야 찌르기를 예약하세요.'),
  emberHew: drill('close', [4], 'heavy', '가슴에 정밀 받기를 놓고 강반격과 잿불 내리치기를 예약하세요.'),
  haftBrace: drill('mid', [1], 'cut', '커트 가드 중앙을 가슴에, 정밀 받기를 머리에 놓고 자루 버티기를 예약하세요.'),
  shieldHold: drill('mid', [3, 4], 'wide', '가슴 높이에 넓은 가드를 놓고 성벽 유지를 예약하세요.'),
  shieldRush: drill('mid', [3, 4], 'wide', '가슴 높이에 넓은 가드를 놓고 방패 돌진을 예약하세요.'),
  crossRiposte: drill('close', [4, 5], 'threadGuard', '정밀 받기는 가슴, 실 잇기는 오른 팔에 놓고 엇칼 반격을 예약하세요.'),
  shadowStep: { ...drill('mid', [6], 'assist', '왼 다리 아래 장판을 확인하고 잔영 회피를 예약하세요.'), ground: true },
  hookReap: drill('close', [4, 5], 'cut', '커트 가드와 정밀 받기를 가슴에 놓고 가시 휩쓸기를 예약하세요.'),
  hookBind: drill('mid', [4], 'cut', '커트 가드와 정밀 받기를 가슴에 놓고 갈고리 고정을 예약하세요.'),
};

export function techniqueDrillEncounter(encounter, drill) {
  const native = encounter.patterns[0];
  const releases = native.releases.slice(0, drill.zones.length);
  const unused = native.releases[releases.length];
  const pattern = {
    ...native, phase: 1, index: 0, releases, zones: drill.zones,
    releaseHold: unused ? unused.at - 0.003 : undefined,
    releaseSeconds: unused?.at ?? native.releaseSeconds,
  };
  return {
    ...encounter, rule: false, hp: 200, retreat: false, pressure: false, signature: undefined, specials: [], patterns: [pattern],
    name: drill.ground ? '접지 서기 · 연습' : '연발 방패병 · 연습',
    moves: [{ name: '전용기 연습', beats: [{ kind: 'native', source: 0 }] }],
  };
}

// Use the same learned nodes as the technique lesson and the expedition's real learned effects.
export function drillTechnique(fighter, doctrine, lane) {
  const nodes = techTreeFor(fighter, doctrine)?.nodes ?? [];
  const tree = nodes.filter((node) => node.lane === lane && node.effects.variant !== 'guard').map((node) => node.id);
  return treeBattleProfile({ fighter, doctrine, tree });
}

export const ASH_DRILL_CHOICES = [
  drillTechnique('sera', 'ossuary-wall', 'left'),
  drillTechnique('sera', 'ossuary-wall', 'right'),
  drillTechnique('sera', 'shield-march', 'left'),
];

const ASH_DRILL_DECK = ['wide+8', 'precise', 'cut', 'wide', 'assist', 'precise', 'stance', 'wide', 'shieldHold', 'shieldRush', 'shieldLine'];

export function ashDrillLoadout(tech) {
  return {
    fighter: 'sera', seedInput: 2, startDistance: 'mid', playerHp: 77, expeditionDeck: ASH_DRILL_DECK,
    runMods: {
      pressure: 2, relics: ['flask'], techniqueIndex: ASH_DRILL_DECK.indexOf(tech.signature),
      openingCards: ['wide', 'precise', 'cut'], tech,
    },
  };
}

export function prepareAshDrill(battle) {
  const secondPhase = {
    ...battle, enemy: { ...battle.enemy, hp: Math.ceil(battle.enemy.maxHp / 2), phase: 2 }, intent: null,
  };
  return { ...secondPhase, intent: encounterIntent(secondPhase) };
}
