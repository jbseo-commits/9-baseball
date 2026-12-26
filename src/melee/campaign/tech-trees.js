import { CARD_DEFS, deckEntryKind } from '../engine/content.js';
import { usesCardDraft } from './expedition-draft.js';
import { doctrineFor } from './deck-doctrines.js';
import { capstoneText } from '../engine/capstones.js';

// Stop indices are deliberately independent of the route seed: gate, first patrol,
// first boss, second elite, second boss. The whole third act is playable with mastery.
export const TECH_MILESTONES = Object.freeze([1, 2, 4, 6, 7]);
export const TECH_STAGES = ['계열 선택', '기본형', '변주', '연계', '완성기'];
export const COVER_NAMES = { point: '한 부위', row: '가로', cross: '십자' };
export const CAPSTONE_RULES = {
  breach: '전투당 1회. 발동하면 두 거리까지 접근하고, 다음 턴 기력 +1.',
  tempo: '전투당 1회. 발동하면 다음 두 턴에 기력 +1, 다음 턴 덱에 남긴 계열 카드를 먼저 뽑는다.',
  crush: '전투당 1회. 밀착 발동에 피해 +12, 다음 턴 적의 후속 연사를 끊는다.',
  guard: '전투당 1회. 발동하면 체력 +8, 다음 턴 첫 피격의 피해 −8.',
  retreat: '전투당 1회. 발동하면 한 거리 물러서고, 다음 턴 덱에 남긴 계열 카드를 먼저 뽑는다.',
  rip: '전투당 1회. 밀착 발동에 피해 +9, 다음 턴 적의 후속 연사를 끊고 기력 +1.',
};
export function capstoneRule(mastery) {
  const trigger = mastery.precise ? '밀착에서는 강화 카드 없이 정밀 패링해도 발동한다. ' : '';
  const approach = mastery.key?.startsWith('ironPoint-') ? '철야 찌르기 장착 · 완성기를 쓰기 전 첫 돌파 성공 시, 뽑을 더미에 정밀 방어가 남았다면 한 장을 먼저 뽑는다.'
    : mastery.key?.startsWith('hookReap-') ? '가시 휩쓸기 장착 · 완성기를 쓰기 전 첫 돌파 성공 시 밀착한다. 뽑을 더미에 십자가 남았다면 한 장을 먼저 뽑는다.' : '';
  const closing = approach ? '2막부터 밀착 중 조건을 채우면 마지막 패링과 예약한 완성기로 끝낸다. 보스의 상이 바뀔 때는 발동하지 않는다.' : '';
  return [trigger + CAPSTONE_RULES[mastery.mode], capstoneText(mastery.key), approach, closing].filter(Boolean).join(' ');
}

const LINK_RULES = {
  prepare: '대표 전용기 발동 뒤 다음 턴 덱에 남긴 계열 카드를 먼저 뽑는다.',
  breath: '대표 전용기 발동 뒤 다음 턴 기력 +1.',
  mend: '대표 전용기로 무피격 턴을 끝내면 체력 +3.',
  ward: '대표 전용기 발동 뒤 다음 턴 첫 피격의 피해 −3.',
};

function path(label, card, form, technique, variations, relay, mastery, mode, precise = false) {
  return { label, card, form, technique, variations, relay, mastery, mode, precise };
}

// Each side has an authored first card, defence form, two mutually exclusive
// variations, a learned follow-through, and a capstone with a distinct result.
const CLOSE_ENTRY = new Set(['iron-point', 'ember-hew']);
const PATHS = {
  'red-oath': [
    path('따라붙는 칼', 'redLine', 'point', '발끝의 교차', ['짧은 디딤', '핏실 겹치기'], 'prepare', '붉은 쐐기', 'breach'),
    path('박자를 훔친다', 'stepGuard', 'row', '사선 틀기', ['빈 걸음', '겹 사선'], 'breath', '무혈의 두 걸음', 'tempo'),
  ],
  'iron-point': [
    path('한 점을 꿰뚫는다', 'ironSet', 'point', '바늘 정렬', ['고정 칼끝', '철실 기울기'], 'breath', '칠흑의 관통', 'rip'),
    path('칼등으로 틈을 막는다', 'knifeBridge', 'cross', '십자 칼집', ['수비 검지', '닫힌 전면'], 'ward', '철야 봉쇄', 'crush'),
  ],
  'ember-hew': [
    path('도끼를 높이 든다', 'furnaceWeight', 'point', '돌쩌귀 조이기', ['허공 모으기', '불씨 묶기'], 'breath', '화덕 파쇄', 'crush', true),
    path('무게를 받쳐 낸다', 'furnaceBrace', 'cross', '낮은 무게', ['유약 좁히기', '가마 등턱'], 'ward', '재불 꿰기', 'rip'),
  ],
  'haft-brace': [
    path('양끝을 받친다', 'haftCross', 'cross', '자루의 십자', ['재받침 축', '무쇠 주춧돌'], 'mend', '꺼지지 않는 버팀목', 'guard'),
    path('자루를 노처럼 쓴다', 'haftRow', 'row', '사선 자루', ['깊은 버팀', '가마 격자'], 'prepare', '재버팀 궤도', 'tempo'),
  ],
  'ossuary-wall': [
    path('벽을 층층이 세운다', 'ossuaryPlate', 'row', '겹쳐 선 방패', ['성벽 패임', '삼중 돌턱'], 'ward', '납골문 봉인', 'guard'),
    path('빈 곳을 손으로 막는다', 'ossuarySeal', 'point', '틈을 메우는 손', ['가벼운 겹쇠', '철분 잠금'], 'mend', '흰 틈의 방벽', 'tempo'),
  ],
  'shield-march': [
    path('가로로 밀어낸다', 'marchRampart', 'row', '나란한 장벽', ['방패 보폭', '한 줄 겹치기'], 'breath', '철문 돌파', 'breach'),
    path('방패를 앞세워 꺾는다', 'marchStep', 'cross', '겨드랑이 각도', ['기울인 챙', '맞물린 무릎'], 'prepare', '열린 철문의 추격', 'tempo'),
  ],
  'veil-knives': [
    path('연결을 찢는다', 'veilStitch', 'point', '두 장의 실', ['가는 첫 바늘', '안쪽 솔기'], 'prepare', '찢어진 장막', 'rip'),
    path('연결 뒤 반 걸음 빠진다', 'veilFang', 'row', '허리 위 반전', ['되감는 손', '낮은 이빨'], 'mend', '쌍칼 잔흔', 'retreat'),
  ],
  'shadow-trail': [
    path('장판 밖으로 파고든다', 'shadowHem', 'cross', '비스듬한 자취', ['그림자 발끝', '낮은 옷단'], 'prepare', '지워진 거리', 'breach'),
    path('틈에 체온을 남긴다', 'shadowThread', 'point', '눌러 쓴 자취', ['한 올 남기기', '낡은 접지'], 'mend', '발자국의 막', 'guard'),
  ],
  'thorn-reap': [
    path('장병기를 낮게 휜다', 'reapRoot', 'cross', '가시밭 앞치기', ['짧은 원', '깊게 뻗은 가시'], 'ward', '가시밭 쓸기', 'crush'),
    path('되받아 휩쓴다', 'reapBack', 'point', '자루 끝 반동', ['무른 축', '접힌 팔꿈치'], 'breath', '회전의 날끝', 'rip'),
  ],
  'hinge-hook': [
    path('축을 세우고 가둔다', 'bindShaft', 'cross', '닫힌 갈고리', ['작은 축점', '막아 선 축'], 'ward', '굳은 축의 매듭', 'guard'),
    path('갈고리를 걸고 놓는다', 'bindLatch', 'point', '열고 끊는 손', ['갈고리 숨', '풀리지 않는 걸쇠'], 'prepare', '끊긴 걸쇠', 'retreat'),
  ],
};

function buildTree(fighter, id) {
  const doctrine = doctrineFor(fighter, id);
  const paths = PATHS[id];
  if (!doctrine || !paths) return null;
  const approach = CLOSE_ENTRY.has(id) ? { entry: 'mid' } : {};
  const root = { id: 'root', title: doctrine.name, detail: doctrine.lesson, stage: 0, parents: [] };
  const branches = paths.map((p, index) => {
    const lane = index === 0 ? 'left' : 'right';
    const key = (part) => `${lane}-${part}`;
    const form = COVER_NAMES[p.form];
    const capstone = { name: p.mastery, mode: p.mode, key: doctrine.technique + '-' + p.mode, ...(p.precise ? { precise: true } : {}) };
    const initiative = approach.entry && CARD_DEFS[p.card].role === 'mod';
    const approachText = approach.entry ? ' 원거리 전장은 중거리에서 시작한다.' : '';
    const initiativeText = initiative ? ' 첫 턴 기력 +1.' : '';
    const node = (part, stage, title, detail, parents, add = {}) => ({ id: key(part), lane, stage, title, detail, parents, ...add });
    return [
      node('fork', 1, p.label, `${CARD_DEFS[p.card].name} 획득. ${CARD_DEFS[p.card].text}`, [root.id], { card: p.card, effects: { support: p.card } }),
      node('form', 2, p.technique, `${CARD_DEFS[doctrine.technique].name} 확보. 첫 ${form} 가드 범위를 맞추면 반격 +2.${approachText}${initiativeText}`, [key('fork')], { card: doctrine.technique, draftDetail: `첫 ${form} 가드 범위를 맞추면 반격 +2.${approachText}${initiativeText}`, effects: { form: p.form, ...approach, ...(initiative ? { initiative: true } : {}) } }),
      node('tempo', 3, p.variations[0], `대표 전용기를 예약하면 첫 ${form} 가드 기력 −1.`, [key('form')], { effects: { variant: 'tempo' } }),
      node('guard', 3, p.variations[1], `첫 ${form} 가드에 닿는 첫 관통탄의 피해를 추가로 3만큼 줄인다.`, [key('form')], { effects: { variant: 'guard' } }),
      node('relay', 4, `${p.technique} · 연계`, LINK_RULES[p.relay], [key('tempo'), key('guard')], { effects: { relay: p.relay } }),
      node('mastery', 5, p.mastery, `${capstoneRule(capstone)} 대표 전용기가 덱에 없으면 다시 얻는다.`, [key('relay')],
        { card: doctrine.technique, draftDetail: `${capstoneRule(capstone)} 전투에서 대표 전용기가 필요하다.`, effects: { capstone } }),
    ];
  });
  return { id, fighter, name: doctrine.name, technique: doctrine.technique, nodes: [root, ...branches.flat()] };
}

export const techTreeFor = (fighter, doctrine) => buildTree(fighter, doctrine);

function nodeOptions(tree, acquired) {
  const stage = acquired.length + 1;
  const learned = new Set(['root', ...acquired]);
  return tree.nodes.filter((node) => node.stage === stage && node.parents.some((parent) => learned.has(parent)));
}

function availableStages(run) {
  const wins = run.index + Number(run.pending || run.finished);
  return TECH_MILESTONES.filter((milestone) => wins >= milestone).length;
}

/** Validate a saved prefix and keep only the reachable sequence. Old runs simply choose the earned steps. */
export function restoreTree(run, saved) {
  const tree = techTreeFor(run.fighter, run.doctrine);
  if (!tree) return undefined;
  const acquired = [];
  if (Array.isArray(saved)) {
    for (const id of saved.slice(0, availableStages(run))) {
      if (!nodeOptions(tree, acquired).some((node) => node.id === id)) break;
      acquired.push(id);
    }
  }
  return acquired;
}

export function runTreeOffers(run) {
  const tree = techTreeFor(run.fighter, run.doctrine);
  if (!tree || !Array.isArray(run.tree) || run.failed || run.finished || run.tree.length >= availableStages(run)) return [];
  return nodeOptions(tree, run.tree);
}

export function treeCardGrant(run, node) {
  if (usesCardDraft(run) && node.stage > 1) return null;
  return node.card && !run.deck.some((entry) => deckEntryKind(entry) === node.card) ? node.card : null;
}

export function treeBattleProfile(run) {
  if (!Array.isArray(run.tree) || !run.tree.length) return null;
  const tree = techTreeFor(run.fighter, run.doctrine);
  if (!tree) return null;
  const acquired = new Set(run.tree);
  const effects = Object.assign({}, ...tree.nodes.filter((node) => acquired.has(node.id)).map((node) => node.effects));
  return { signature: tree.technique, ...effects };
}
