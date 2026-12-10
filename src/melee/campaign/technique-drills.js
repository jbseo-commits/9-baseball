import { deckEntryKind } from '../engine/content.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { conceptDeck } from './expedition-draft.js';
import { encounterIntent } from '../engine/encounter.js';
import { techTreeFor, treeBattleProfile } from './tech-trees.js';

const drill = (distance, zones, card, guide) => ({ distance, zones, card, guide });

export const TECHNIQUE_DRILLS = {
  scarfBreak: drill('mid', [4], 'assist', '가슴에 정밀 받기를 놓고 붉은 파문을 예약하면, 패링 후 한 거리 전진합니다.'),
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
    ...encounter, hp: 200, retreat: false, pressure: false, signature: undefined, specials: [], patterns: [pattern],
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

// Each fighter compares two learned finishes against the real Ash phase. Keep the draw and range identical
// within a fighter's lesson. The first three deck entries are the prepared opening, including any training roll.
export const ASH_DRILLS = {
  sera: {
    seed: 2, distance: 'mid',
    deck: ['wide+8', 'precise', 'cut', 'wide', 'assist', 'precise', 'stance', 'wide', 'shieldHold', 'shieldRush', 'shieldLine'],
    choices: [drillTechnique('sera', 'ossuary-wall', 'left'), drillTechnique('sera', 'ossuary-wall', 'right'), drillTechnique('sera', 'shield-march', 'left')],
    hint: '넓은 가드+를 가슴(5)에, 정밀 받기를 왼 팔(4)에 놓으세요. 같은 줄을 받아 방패를 고정하거나 적에게 밀고 들어갑니다.',
  },
  liv: {
    seed: 223, distance: 'close',
    deck: ['shaftGuard+8', 'precise', 'heavy', 'wide', 'assist', 'precise', 'stance', 'cut', 'hookReap', 'hookBind', 'assist', 'stance'],
    choices: [drillTechnique('liv', 'thorn-reap', 'left'), drillTechnique('liv', 'hinge-hook', 'left')],
    hint: '자루 가로막기+의 십자 중심을 가슴(5)에, 정밀 받기를 왼 팔(4)에 놓으세요. 자루 하나로 여러 부위를 받아 휩쓸거나, 가슴으로 온 탄을 걸어 다음 십자를 강화합니다.',
  },
  hero: {
    seed: 2, distance: 'far',
    deck: ['wide+8', 'precise', 'stance', 'wide', 'assist', 'precise', 'stance', 'cut', 'scarfBreak', 'oathEdge', 'assist'],
    choices: [drillTechnique('hero', 'red-oath', 'left'), drillTechnique('hero', 'red-oath', 'right')],
    hint: '넓은 가드+를 가슴(5)에, 정밀 받기를 왼 팔(4)에 놓으세요. 여섯 발을 무피격으로 넘긴 뒤 두 거리 전진할지, 한 거리만 좁히고 다음 턴 기력을 얻을지 비교하세요.',
  },
  karna: {
    seed: 5, distance: 'close',
    deck: ['cut+8', 'precise', 'heavy', 'wide', 'assist', 'precise', 'stance', 'cut', 'emberHew', 'haftBrace', 'emberSet', 'assist'],
    choices: [drillTechnique('karna', 'ember-hew', 'left'), drillTechnique('karna', 'haft-brace', 'right')],
    hint: '커트 가드+를 가슴(5)에 두고 왼 팔(4)을 정밀 받기로 지키세요. 화덕 파쇄는 정밀 패링만으로 발동하고, 재버팀 궤도는 십자에서 패링해야 이어집니다.',
  },
  ines: {
    seed: 136, distance: 'close',
    deck: ['threadGuard+8', 'precise+5', 'cut', 'wide', 'assist', 'precise', 'stance', 'cut', 'crossRiposte', 'assist', 'stance'],
    choices: [drillTechnique('ines', 'veil-knives', 'left'), drillTechnique('ines', 'veil-knives', 'right')],
    hint: '실 잇기+를 가슴(5)에, 정밀 받기+를 바로 옆 왼 팔(4)에 놓으세요. 연결된 두 부위를 받고 쌍날로 더 깊게 베거나, 반격 뒤 중거리로 물러납니다.',
  },
};

export function ashDrillLoadout(fighter, tech, deck = ASH_DRILLS[fighter].deck, openingCards = deck.slice(0, 3).map(deckEntryKind)) {
  const { seed, distance } = ASH_DRILLS[fighter];
  return {
    fighter, seedInput: seed, startDistance: distance, playerHp: 77, expeditionDeck: deck,
    runMods: {
      pressure: 2, relics: ['flask'], techniqueIndex: deck.indexOf(tech.signature),
      openingCards, tech,
    },
  };
}

// After the blind study, use each expedition's own cards against the same volley.
export function seraDoctrineLoadout(doctrine) {
  const tech = drillTechnique('sera', doctrine.id, 'left');
  const lead = DECK_CONCEPTS[doctrine.id].lead;
  const deck = conceptDeck(doctrine).map((kind) => kind === lead ? `${kind}+8` : kind);
  deck.push(tech.support, tech.signature);
  return ashDrillLoadout('sera', tech, deck, [lead, 'precise', tech.support]);
}

export function prepareAshDrill(battle) {
  const secondPhase = {
    ...battle, enemy: { ...battle.enemy, hp: Math.ceil(battle.enemy.maxHp / 2), phase: 2 }, intent: null,
  };
  return { ...secondPhase, intent: encounterIntent(secondPhase) };
}
