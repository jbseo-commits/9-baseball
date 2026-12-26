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
    '바다 성의 첫 종이 울리던 그날도.',
  ] },
  { art: 'bell', kicker: '스무 걸음의 법', lines: [
    '“얘야, 식기 전에 한 입이라도…”',
    '빵이 다 식도록 두 손은 그대로였다.',
    '그날부터 종이 울릴 때 누군가 스무 걸음 안에 있으면 몸이 굳는다. 짐승도, 기계도.',
  ] },
  { art: 'kiln', kicker: '스무 걸음 밖에서', lines: [
    '“어머니, 이젠 여기 매달아 주세요. 제가 당길게요.”',
    '장날엔 빵과 동전이 줄을 탔다. 전장에선 가마의 불씨마저 멀리서 쏘는 무기가 됐다.',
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
  KILN: ['종이 울린 뒤 식은 가마에서 태어난 생물들이다. 서로 가까이 갈 수 없는 세상이라, 태어날 때부터 도기 껍질을 갈아 쏜다.', '불이 꺼진 가마는 다가오는 온기를 모두 적으로 여긴다.'],
  ASH: ['재가 날려 앞이 안 보이는 길을 등불 행렬이 걷는다. 서로 곁에 설 수 없어서 등불을 흔들어 말을 건넨다.', '행렬은 아직도 누군가를 기다리며 걷는다.'],
};

/** Chapter-1 bridge from each fighter's gate prologue into Act 1. */
export const FIGHTER_REGION_LORE = {
  hero: {
    BELL: [
      '쌍종이 울리자 큰 문을 밀던 손들이 일제히 멈췄다.',
      '장갑을 걷었다. 검의 문양이 손바닥의 흉터와 꼭 맞았다.',
    ],
    KILN: [
      REGION_LORE.KILN[0],
      '가마 벽에도 관문 문설주와 같은 빗금이 있다. 불빛을 비추자 한 줄이 더 드러난다.',
    ],
    ASH: [
      REGION_LORE.ASH[0],
      '행렬이 막은 다리를 건너면 바다 성, 첫 종이 있는 곳이다. 이 검이 누구 것이었는지도 거기서 알 수 있을까.',
    ],
  },
  liv: {
    BELL: [
      '큰 문 앞에서 이송 기록을 펼쳤다. 이름이 지워진 줄 끝에, 나루의 물건에 있던 것과 같은 도장이 찍혀 있다.',
      '손에 쥔 매듭을 한 번 당겼다. 문 너머에서 바퀴 구르는 소리가 난다.',
    ],
    KILN: [
      REGION_LORE.KILN[0],
      '이송 수레의 바퀴 자국이 식은 가마 언덕을 지나간다. 불씨를 얻지 못하면 그 뒤를 쫓을 수 없다.',
    ],
    ASH: [
      REGION_LORE.ASH[0],
      '지워진 이송 기록의 끝은 다리 너머 바다 성을 가리킨다. 불이 꺼지기 전에, 그곳까지 닿아야 한다.',
    ],
  },
  karna: {
    BELL: [
      '큰 문을 막아선 쌍종과 순찰대. 사수의 발목을 묶던 쇠테에 찍힌 각인은 분명 내 작업장의 것이었다.',
      '쇠테를 실은 수레가 큰 문 너머 북쪽으로 향했다. 주문한 자에게 값을 돌려주러 간다.',
    ],
  },
  sera: {
    BELL: [
      '큰 문을 막아선 쌍종과 순찰대. 흰 선을 따라 여기까지 온 피난민들이 아직 큰 문 안쪽에 남아 있다.',
      '방패 뒤에는 사선이 닿지 않는다. 남은 이름을 모두 부를 때까지 이 걸음을 멈추지 않는다.',
    ],
  },
  ines: {
    BELL: [
      '큰 문을 막아선 쌍종과 순찰대. 문 안의 연이 기억하던 암호 박자는 사라진 인계책의 것이었다.',
      '화살촉의 각인도, 두 번 뒤 한 번의 박자도 모두 큰 문 너머로 이어져 있다. 이번엔 내가 먼저 답하러 간다.',
    ],
  },
};

/** A boss's line before the fight: [speaker or null for narration, text]. */
import { lampScene } from './road-lamp.js';
import { actGoal, rewakeLine } from './journey.js';

export const BOSS_LINES = {
  'BELL-B01': [null, '수레에 매달린 쌍종이 번갈아 운다. 성문 너머로 수십 명의 발소리가 뚝 끊긴다.', '다들 멈췄는데… 왜 너는 움직이지?'],
  'KILN-B01': [null, '가마 어미가 몸을 일으키자 등에 진 가마가 열렸다. 울음에 맞춰 마지막 불씨가 깜박인다.', '조금만 나눠 줘. 다리까지 갈 빛이면 돼.'],
  'ASH-B01': [null, '내가 불을 높이 들자 행렬이 멎었다. 지팡이 끝이 등잔을 가리켰다.', '그 불은 네 불이 아니지. 누구에게서 뺏었느냐, 칼잡이?'],
};

export const FIGHTER_BOSS_LINES = {
  hero: {
    'BELL-B01': [null, '쌍종을 실은 수레가 큰 문을 가로막았다. 망치가 윗종을 향해 올라간다.', '종이 울렸잖아. 금지된 검을 들고 어떻게 걸어오는 거지?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 타오르는 불씨 빛에 장검의 문양과 손바닥의 흉터가 동시에 비친다.', '저 빗금 끝까지만 비춰 줘. 네 뒤에 있는 건 건드리지 않을게.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 네 등 안의 불씨와 장검의 문양을 번갈아 본다.', '그 문양을 안다. 그 검을 들고 다리를 건넌 건 네가 처음이 아니다.'],
  },
  liv: {
    'BELL-B01': [null, '쌍종을 실은 수레가 큰 문을 가로막았다. 망치가 윗종을 향해 올라간다.', '기록에 없는 이름인데… 정말 그 사람을 찾으러 온 거요?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 꺼지지 않은 마지막 불씨 너머로, 식은 재 위에 남은 수레 자국이 보인다.', '불씨 하나만 빌려줄래? 수레가 어디로 갔는지 보고 싶어.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 네 손에 매달린 나루의 매듭을 보고 처음으로 걸음을 멈춘다.', '지워진 이름을 부르지 마라. 이 등불들이 전부 네 쪽을 돌아본다.'],
  },
  karna: {
    'BELL-B01': [null, '쌍종을 실은 수레가 큰 문을 가로막았다. 망치가 윗종을 향해 올라간다.', '스무 걸음. 네가 만든 쇠테가 이 관문을 묶고 있다. …대장장이, 제 손으로 벼린 법을 깨려는 거냐?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 대장간 화덕보다 오래된 불씨 냄새가 젖은 공기 사이로 번진다.', '…식은 흙 속에서 낮은 울음이 끓어오른다. 식은 쇠를 다시 달굴 불이로군. 한 줌만 빌려 가겠다.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 도끼 자루의 각인을 보자 행렬장의 등잔이 낮게 떨린다.', '관문의 쇠를 벼린 대장장이가 이제 와 다리를 건너려 하는가. 값을 치르겠다면, 이 행렬부터 넘어라.'],
  },
  sera: {
    'BELL-B01': [null, '쌍종을 실은 수레가 큰 문을 가로막았다. 망치가 윗종을 향해 올라간다.', '스무 걸음. 허가받지 않은 방패는 이 관문을 넘지 못한다. …아직도 세어야 할 이름이 남았나?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 행렬로를 건너려면 저 등가마의 불빛을 방패 앞에 밝혀야 한다.', '…가마가 낮게 울며 열기를 뿜는다. 불이 없으면 뒤따르는 길도 어둡지. 여기서 받아 간다.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 등불 대신 방패를 앞세운 걸음에 행렬 전체가 멈춰 선다.', '남을 등 뒤에 세우고 다리를 건널 수는 없다. 돌아가라, 문지기. 여긴 혼자만 지나가는 길이다.'],
  },
  ines: {
    'BELL-B01': [null, '쌍종을 실은 수레가 큰 문을 가로막았다. 망치가 윗종을 향해 올라간다.', '스무 걸음. 그림자도 종소리 아래서는 멈춘다. …그 암호를 아는 자가 아직 남아 있었군.'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 가마 틈새로 새어 나오는 불빛이 벼랑 너머 행렬로의 길을 비춘다.', '…식은 흙 속에서 낮은 울음이 끓어오른다. 불씨 하나면 충분해. 행렬 너머로 건너갈 몫만 챙긴다.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 발소리 없이 다가오는 두 칼을 향해 등잔틀을 겨눈다.', '표지깃도, 등불도 없이 박자만으로 길을 찾는 그림자군. 그 암호를 아는 자는 다리 너머로 보낼 수 없다.'],
  },
};

export function regionCut(stop, meta, fighter) {
  const region = stop?.region;
  if (!region) return null;
  const lines = FIGHTER_REGION_LORE[fighter]?.[region.id] ?? REGION_LORE[region.id] ?? [region.worldLink];
  const again = stop.act === 0 ? rewakeLine(meta, fighter) : null;
  const road = lampScene(stop, fighter);
  return { kicker: `${stop.act + 1}막 · ${region.zone}`, title: region.name,
    lines: again ? [again, ...lines] : lines, goal: actGoal(stop.act, fighter), ...(road && { road }) };
}

// The people at the first door can question a stranger. The kiln mother
// answers with her body. The last traveller gets to question us in turn.
function countervoice(act, fighter) {
  if (fighter !== 'hero' && fighter !== 'liv') return undefined;
  const liv = fighter === 'liv';
  const name = liv ? '리브' : '검은 검사';
  if (act === 0) return [name, liv ? '네. 저랑 같이 수레부터 밀어요!' :
    '나도 몰라. 빗장은 내가 풀 테니 수레를 밀어.'];
  if (act === 1) return [null, liv ? '새끼의 작은 발이 어미 배 밑으로 숨었다. 어미가 날 향해 뿔을 낮췄다.' :
    '어미가 뿔을 낮췄다. 등 뒤에 감춘 알 하나가 달그락거렸다.'];
  return [name, liv ? '그래요? 그럼 더 크게 불러야겠네.' :
    '먼저 건넌 자도 이 손에 흉터가 있었나?'];
}

export function bossCut(stop, enemy, fighter) {
  const line = FIGHTER_BOSS_LINES[fighter]?.[stop?.enemy] ?? BOSS_LINES[stop?.enemy];
  if (!line) return null;
  const [, narration, speech] = line;
  return { kicker: `${stop.act + 1}막 보스`, title: enemy?.name ?? stop.enemy, narration,
    speech,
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
// 첫 장면만 보고 나간 사람은 아직 아무것도 배우지 못했다. 관문이나 원정의 기록이 남았거나, 스스로 해 봤다고 말한 사람만 아는 사람이다
const RECORDS = ['deck-run', 'deck-recovery', 'deck-meta', 'hearth', 'gate-prologue', 'ego-prologue', 'expedition', 'trust', 'bell-trial'].map(k => storagePrefix + 'melee:' + k + ':');
const KNOWN = storagePrefix + 'melee:known:v1';
/** 아직 배우지 못한 사람인가. 읽을 수 없으면 원래 화면을 보인다. */
export function isNewcomer() {
  try { return localStorage.getItem(KNOWN) !== '1' && !Object.keys(localStorage).some(key => RECORDS.some(k => key.startsWith(k))); } catch { return false; }
}
export function rememberKnown() {
  try { localStorage.setItem(KNOWN, '1'); } catch { /* 저장할 수 없으면 다음에도 환영한다 */ }
}
export function markIntroSeen(ego) {
  try {
    localStorage.setItem(INTRO, '1');
    localStorage.setItem(gesture(ego), '1');
  } catch { /* playback stays skippable when the preference cannot be saved */ }
}
