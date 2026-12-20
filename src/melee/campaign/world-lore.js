import { storagePrefix } from '../storage-scope.js';
// 세계관 가안 (작가 수용 2026-12-14, 작가 정리 같은 날): "스무 걸음의 법".
// 바다 성의 첫 종은 초자연적인 존재다. 종이 울리면 남의 스무 걸음 안에 든 몸은 사람·짐승·기계 가리지 않고 굳는다.
// 그래서 칼이 닿는 거리의 싸움(근딜)이 쓸모를 잃었고, 모두가 스무 걸음 밖에서 쏘고 던진다. 섬의 종들은 첫 종에 답해 운다.
// 주인공만 종소리 속에서 굳지 않는다(첫 종이 되돌려 보낸 몸, journey.js). 적은 종을 지키도록 묶인 자, 다가오는 것이 두려운 생존자,
// 종이 울린 뒤 처음부터 멀리서 쏘는 몸으로 태어난 생물이다. 원정의 목적(첫 종까지)은 journey.js가 맡는다.
// 주인공 전생의 정체, 누가 종과 그들을 묶었는지, 연의 정체는 정하지 않는다 (docs/melee/WORLD-LORE.ko.md).

/** The opening, shown once before the roster: each slide is one painted place and one or two short lines. */
export const WORLD_INTRO = [
  { art: 'map', kicker: '잿빛 국경', lines: [
    '해 질 녘이면 문지기의 어머니는 갓 구운 빵을 들고 성문을 찾았다.',
    '그날, 바다 성에서 첫 종이 울렸다. 섬의 종들이 일제히 따라 울었다.',
  ] },
  { art: 'bell', kicker: '스무 걸음의 법', lines: [
    '“얘야, 식기 전에 한 입이라도…”',
    '두 손이 멎고 빵만 굴렀다. 종이 울릴 때 누군가 스무 걸음 안에 있으면 몸이 굳는다. 짐승도, 기계도.',
  ] },
  { art: 'kiln', kicker: '스무 걸음 밖에서', lines: [
    '“어머니, 이젠 여기 매달아 주세요. 제가 당길게요.”',
    '장날엔 빵과 동전이 줄을 타고 오갔다. 전장에선 연줄도 가마의 불씨도 멀리서 쏘는 무기가 됐다.',
  ] },
  { art: 'road', kicker: '관문의 사수', lines: [
    '“거기 서! 더 오면 나도 쏠 수밖에 없어!”',
    '사수가 물러서자 발목에 묶인 종줄이 팽팽해졌다. 누가 묶었는지는 아무도 말하지 않는다.',
  ] },
  { art: 'gate', kicker: '다시 뛰는 심장', lines: [
    '분명 마지막 숨을 내쉬었는데, 찬 빗물이 다시 목으로 넘어왔다.',
    '종이 울렸다. 손을 쥐었다 펴 봤다. …왜 나는 굳지 않는 거지?',
  ] },
];

export function openingPage(index, ego) {
  const page = WORLD_INTRO[index];
  if (!ego || page.art !== 'gate') return page;
  return { ...page, lines: [page.lines[0], '종이 울렸다. 손을 펴려는데… 손이 제멋대로 주먹을 쥐었다.'] };
}

/** What a region's enemies are and why they shoot, said as the act begins. Falls back to the roster's one line. */
export const REGION_LORE = {
  BELL: ['관문을 지키던 순찰대와 신호 종. 쌍종이 울리면 관문 앞의 몸이 모두 굳고, 순찰대는 굳은 자를 쏜다.', '종소리 속에서 움직일 수 있는 건 너뿐이다. 굳은 사선을 걸어 들어가 종줄을 끊는다.'],
  KILN: ['종이 울린 뒤 식은 가마에서 태어난 생물들. 다가갈 수 없는 세상에서 처음부터 도기 껍질을 갈아 쏘는 몸으로 났다.', '불이 꺼진 가마는 다가오는 온기를 모두 적으로 여긴다.'],
  ASH: ['잿빛 시야를 헤쳐 가던 등불 행렬. 서로 곁에 설 수 없어 등불과 표지깃으로만 말을 건넨다.', '행렬은 아직도 누군가를 기다리며 걷는다.'],
};

/** A boss's line before the fight: [speaker or null for narration, text]. */
import { lampScene } from './road-lamp.js';
import { actGoal, rewakeLine } from './journey.js';

export const BOSS_LINES = {
  'BELL-B01': [null, '수레에 매달린 쌍종이 번갈아 운다. 성문 너머로 수십 명의 발소리가 뚝 끊긴다.', '다들 멈췄는데… 왜 너는 움직이지?'],
  'KILN-B01': [null, '가마 어미가 몸을 일으키자 등가마가 열렸다. 울음에 맞춰 마지막 불씨가 깜박인다.', '조금만 나눠 줘. 다리까지 갈 빛이면 돼.'],
  'ASH-B01': [null, '내가 불을 높이 들자 행렬이 멎었다. 지팡이 끝이 등잔을 가리켰다.', '그 불은 네 불이 아니지. 누구에게서 뺏었느냐, 칼잡이?'],
};

export function regionCut(stop, meta, fighter) {
  const region = stop?.region;
  if (!region) return null;
  const lines = REGION_LORE[region.id] ?? [region.worldLink];
  const again = stop.act === 0 ? rewakeLine(meta) : null;
  const road = lampScene(stop, fighter);
  return { kicker: `${stop.act + 1}막 · ${region.zone}`, title: region.name,
    lines: again ? [again, ...lines] : lines, goal: actGoal(stop.act), ...(road && { road }) };
}

// The people at the first door can question a stranger. The kiln mother
// answers with her body. The last traveller gets to question us in turn.
function countervoice(act, fighter) {
  if (fighter !== 'hero' && fighter !== 'liv') return undefined;
  const liv = fighter === 'liv';
  const name = liv ? '리브' : '검은 검사';
  if (act === 0) return [name, liv ? '나도 몰라요. 빗장이 풀리면 수레부터 밀어요!' :
    '나도 몰라. 빗장은 내가 풀 테니 수레를 밀어.'];
  if (act === 1) return [null, liv ? '작은 발이 배 밑으로 숨었다. 어미가 날 향해 뿔을 낮췄다.' :
    '어미가 뿔을 낮췄다. 등 뒤에 감춘 알 하나가 달그락거렸다.'];
  return [name, liv ? '내 등잔을 기울여 볼까요? 그쪽 등에도 불이 붙을 텐데.' :
    '네 뒤를 봐. 맨 끝에 선 사람은 불도 없이 걷고 있어.'];
}

export function bossCut(stop, enemy, fighter) {
  const line = BOSS_LINES[stop?.enemy];
  if (!line) return null;
  const [, narration, speech] = line;
  return { kicker: `${stop.act + 1}막 보스`, title: enemy?.name ?? stop.enemy, narration,
    speech: stop.act === 1 && fighter === 'liv' ? '불씨 하나만 빌려줄래? 네가 지키는 건 건드리지 않을게.' : speech.replace('칼잡이', { karna: '대장장이', liv: '뱃사공', sera: '문지기', ines: '그림자' }[fighter] ?? '칼잡이'),
    speaker: stop.act === 0 ? '문 안의 목소리' : stop.act === 2 ? '행렬장' : fighter === 'liv' ? '리브' : fighter === 'hero' ? '검은 검사' : '',
    reply: countervoice(stop.act, fighter), enemy: stop.enemy, stake: actGoal(stop.act)?.prize };
}

/** The cut a stop opens with: an act's first stop introduces its region, an act's last stop its boss. */
export function stopCut(stop, enemy, meta, fighter) {
  if (!stop) return null;
  if (stop.endOfAct) return bossCut(stop, enemy, fighter);
  if (stop.index === 0) return regionCut(stop, meta, fighter);
  return null;
}

const SEEN = storagePrefix + 'melee:lore-seen:v1';
const INTRO = storagePrefix + 'melee:world-intro:v1';
function read(key) {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
  } catch { return []; }
}
export const cutKey = (seed, index, fighter, returns = 0) =>
  fighter ? `${fighter}:${returns}:${seed}:${index}` : `${seed}:${index}`;
export function cutSeen(key) { return read(SEEN).includes(key); }
export function markCutSeen(key) {
  try { localStorage.setItem(SEEN, JSON.stringify([...read(SEEN).filter((k) => k !== key)].slice(-40).concat(key))); } catch { /* replays next time */ }
}
// A title preference only. Preserve the old marker for the shared four
// shots and never interrupt a player who came to resume a save.
const gesture = ego => INTRO + (ego ? ':fist' : ':palm');

export function openingEntry(ego, hasSave) {
  if (hasSave) return 'roster';
  try {
    if (localStorage.getItem(INTRO) !== '1') return 'intro';
    return localStorage.getItem(gesture(ego)) === '1' ? 'roster' : 'intro-hand';
  } catch { return 'intro'; }
}
export function markIntroSeen(ego) {
  try {
    localStorage.setItem(INTRO, '1');
    localStorage.setItem(gesture(ego), '1');
  } catch { /* playback stays skippable when the preference cannot be saved */ }
}
