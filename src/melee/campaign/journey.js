// 원정의 서사 (가안 2026-12-14, 작가 결정 같은 날): 섬의 모든 종은 바다 성의 첫 종에 답해 운다. 첫 종은 스무 걸음 안의
// 몸을 굳히고, 그 소리 속에서 죽은 자 하나를 되돌려 보낸다. 주인공은 이미 한 번 죽었다 돌아온 몸이라 굳지 않는다.
// 튜토리얼은 관문 쪽문(연 구출), 1막은 쌍종이 막은 큰 문, 2막은 마지막 불씨, 3막은 다리. 원정에서 쓰러지면 첫 종이
// 울리고 관문 아래에서 다시 깨어난다(FALL). 완주하면 첫 종이 주인공을 향해 울려 또 되돌리며, 완주할 때마다 진실 한
// 조각을 보인다. 세 번째 완주에서 연의 두드림 박자로 종에 답해 섬의 종을 멎게 한다(진엔딩). 그 뒤에도 누군가 종줄을
// 다시 잇는다. 정하지 않는 것: 누가 종과 적을 묶었는지, 연의 정체 (docs/melee/WORLD-LORE.ko.md).

import { closingVoice } from './two-voices.js';
import { REGIONS } from './route.js';

export const JOURNEY = {
  title: '첫 종까지',
  text: '섬의 모든 종은 바다 성의 첫 종에 답해 운다. 첫 종이 멈추면 스무 걸음의 법도 멈춘다.',
};

/** Why each act must be crossed: what stands in the way, what its boss keeps, and what the hero carries out. */
export const ACT_GOALS = [
  {
    region: 'BELL', goal: '관문의 빗장을 푼다', prize: '관문 빗장',
    why: '쪽문으로 빠져나온 연이 큰 문을 가리켰다. 쌍종이 울리면 문 안의 사람도 할머니를 태운 수레도 그대로 굳는다.',
    voice: ['연', '쪽문으론 수레가 못 나와. 할머니는 손주가 모는 수레를 타고 오셨단 말이야.'],
    won: '쌍종이 멎었다. 손주가 미는 수레가 문턱을 넘었다. 할머니가 가까이서 손을 흔들어 주셨다.',
  },
  {
    region: 'KILN', goal: '마지막 불씨를 얻는다', prize: '가마 불씨',
    why: '행렬로 가는 길에 불씨를 얻을 곳은 가마 어미의 등가마뿐이다. 불 꺼진 등잔을 들고 행렬에 끼어들면 화살이 날아온다.',
    voice: ['연의 메모', '다들 얼굴보다 등불을 먼저 봐. 가마에서 불을 얻어 와야 해.'],
    won: '가마 어미의 등가마에서 꺼지지 않은 불씨 하나를 등에 옮겨 담았다.',
  },
  {
    region: 'ASH', goal: '행렬을 지나 다리에 닿는다', prize: '바다 성으로 가는 다리',
    why: '재의 행렬은 다리 앞을 맴돌며 누구도 건너지 못하게 한다. 다리 건너 바다 성에 첫 종이 있다.',
    voice: ['연의 메모', '다리만 건너면 첫 종이야. …거기까지 가 줘.'],
    won: '행렬장이 쓰러지자 꺼진 등들이 하나씩 불씨를 받아 켜진다. 다리가 열렸다.',
  },
];

/** The finished map's caption: where every ending below takes place. */
export const JOURNEY_END = ['다리 끝, 바다 성의 첫 종 앞.'];

/** What the first bell shows each time the expedition is finished; the third answer stops it (true ending). */
export const ENDINGS = [
  { title: '첫 번째 종소리', lines: [
    '행렬장이 쓰러졌다. 가마에서 가져온 불을 옆 등잔에 옮기자, 다리 끝까지 차례로 불이 켜졌다.',
    '첫 종 안쪽에 죽었다 돌아온 이들의 이름이 빼곡하다. 잉크가 채 마르지 않은 내 이름을 짚자 손바닥의 흉터가 욱신거린다.',
    '첫 종이 울렸다. 빗소리에 눈을 뜨니 다시 관문 아래다. 손끝에는 아직 잉크가 묻어 있다.',
  ] },
  { title: '두 번째 종소리', lines: [
    '등불을 따라 다시 다리를 건넜다. 종에 새긴 이름마다 스무 걸음. 내 이름 옆에만 한 걸음이다.',
    '똑, 똑… 똑. 문 너머에서 사람을 부르듯, 두 번, 쉬고 한 번. 잠시 뒤 종이 울렸다.',
    '다시 관문 아래. 빗속에서 그 짧은 틈을 세어 본다. 내 대답을 기다렸던 걸까?',
  ] },
  { title: '대답', final: true, lines: [
    '세 번째로 불 밝힌 다리를 건넌다. 첫 종까지 스무 걸음, 열 걸음… 한 걸음. 이번엔 내가 먼저 부른다.',
    '칼자루로 종을 두드린다. 똑, 똑… 똑. 잠시 뒤, 종 안에서 같은 박자가 돌아온다. 섬의 종들이 하나씩 멎는다.',
    '늘 줄에 매달아 보내던 빵을 오늘은 어머니가 직접 건넨다. 그 손에 아들이 가만히 뺨을 기댄다.',
    '늘 흰 선 아래로 몸을 숙이던 연이 허리를 편다. 한 걸음 앞에서 눈이 마주친다. 스무 걸음의 법은 끝났다.',
  ] },
];

/** After the true ending the island is quiet, until someone ties the rope again: why later expeditions still go. */
export const AFTER_ENDING = { title: '다시 이어진 종줄', lines: [
  '사흘 뒤, 바다 성 쪽에서 종이 다시 울렸다. 누군가 끊어진 종줄을 다시 이었다.',
  '연이 지도 위에 종줄 한 토막을 놓는다. 해진 틈에 새빨간 실 한 올. 이번에는 줄을 이은 사람을 찾으러 간다.',
] };

/** Each fighter's own errand from the gate prologue, answered once the bells fall silent. */
export const FIGHTER_EPILOGUES = {
  hero: '관문에서 연이 기다린다. 검은 검사는 칼을 집어넣고 흉터가 난 손을 내민다. 연이 그 손을 꼭 잡는다.',
  karna: '카르나는 북쪽으로 간 수레를 찾아 마지막 쇠테를 모루 위에서 끊는다. 값은 이제 다 치렀다.',
  sera: '세라는 관문 앞에서 다시 이름을 센다. 이번에는 아무도 방패 뒤에 숨지 않는다.',
  ines: '이네스는 벼랑 끝에서 두 번, 그리고 한 번 두드린다. 바람 너머에서 같은 박자가 돌아온다.',
  liv: '선착장에 배가 닿는다. 나루가 묶어 준 매듭을 풀자 리브의 손이 가벼워진다. 뭍에서 손 하나가 다가온다.',
};

/** The ending for this fighter's n-th finished expedition (n counts the one just finished). */
export function journeyEnding(clears, fighterId, bond, path, response) {
  const ending = baseEnding(clears, fighterId);
  // A fresh start can skip the postern. Only the live ending remembers
  // which answer Yeon actually received. Archive pages stay independent.
  if (clears === 2 && (response === 'water' || response === 'knock')) {
    const echo = response === 'water' ? '쪽문에서 이 소리를 듣고 문틈으로 물병을 밀어 넣었지.' :
      '연이 쪽문을 두드리고 내가 반대편에서 답하던 그 박자다.';
    ending.lines[1] = `똑, 똑… 똑. ${echo} 숨 돌릴 틈을 두고 종이 울렸다.`;
  }
  const voice = closingVoice(fighterId, path, clears);
  const cut = clears === 3 ? 'reply' : clears > 3 ? 'map' : 'wake';
  const gesture = path?.mode === 'deck' ? (path.guarded || path.guards >= path.parries ? 'wait' : 'lead')
    : path?.lastUnited ? 'together' : path?.answer;
  const scene = voice ? { ...ending, gesture, voices:{ ...ending.voices, [cut]:[[fighterId === 'liv' ? '리브' : '검은 검사', voice]] } } : ending;
  return bond ? { ...scene, lines:[bond.returnLine, ...scene.lines] } : scene;
}

function baseEnding(clears, fighterId) {
  if (clears > ENDINGS.length) return AFTER_ENDING;
  const index = Math.max(1, clears) - 1;
  const ending = ENDINGS[index];
  if (!ending.final) {
    if (fighterId !== 'liv') return { ...ending, lines: [...ending.lines] };
    const livLines = index === 0
      ? [ending.lines[0], '첫 종 안쪽, 이름들 사이에 빈 자리 하나. 채 마르지 않은 붉은 인주 자국. 이송 기록에서 본 나루의 인장이다.', ending.lines[2].replace('잉크', '인주')]
      : ['등불을 따라 다시 다리를 건넜다. 종에 새긴 이름마다 스무 걸음. 나루의 인장이 찍힌 빈 자리 옆에만 한 걸음이다.', ending.lines[1], ending.lines[2]];
    return { ...ending, lines: livLines };
  }
  const own = FIGHTER_EPILOGUES[fighterId] ?? FIGHTER_EPILOGUES.hero;
  const hand = { karna: '도끼 등으로', sera: '방패 테로', ines: '단검 자루로', liv: '갈고리 자루로' }[fighterId] ?? '칼자루로';
  const voices = {
    ...(fighterId === 'liv'
      ? { landing: [['리브', '줄 던질까?'], ['뭍에서', '아니. 그냥 손 줘.']] }
      : { hand: [['검은 검사', '…손 떨리는 거, 너한테도 느껴져?']] }),
    bread: [['문지기', '엄마, 아직 따뜻해요.']],
    together: [['연', '이렇게 작게 말해도 들리지?']],
  };
  return { ...ending, ...(fighterId === 'hero' || fighterId === 'liv' ? { voices } : {}),
    lines: [ending.lines[0], ending.lines[1].replace('칼자루로', hand), own, ...ending.lines.slice(2)] };
}

// Only a live player and this fighter heard the last exchange. It does
// not enter the shared book, plan, replay state or next battle's trust.
function underTheGate(actor, signal, act) {
  const liv = actor === 'liv';
  const alone = FIGHTER_FALL_ECHOES[actor][act] ?? FIGHTER_FALL_ECHOES[actor][0];
  if (!signal) return alone;
  if (signal.united) return liv ? '눈을 감고도 네가 언제 숨을 들이쉴지 알겠더라. 지금도 그래.' :
    '마지막에 검을 들 때, 나랑 같이 숨을 참았지? …이젠 쉬어도 돼.';
  if (signal.refused) return liv ? '네가 부르는 거 들었어. 발이 안 떨어졌어. …아직 거기 있어?' :
    '네 말, 들었어. 내 고집대로 한 거야. …다음엔 들을게.';
  if (signal.order === 'free') return liv ? '혼자 걷다 보니 자꾸 나루만 찾게 돼. 돌아오는 길엔 네 목소리가 듣고 싶었어.' :
    '내게 맡긴다고 했지. …그래도 가끔은 말을 걸어 줘. 지금처럼 조용하면 겁이 나.';
  if (signal.order === 'hold') {
    if (signal.checked) return liv ? '“버텨”라고 해 줘서 다행이야. 마음이 급해서 눈앞이 캄캄했거든.' :
      '네가 “버텨”라고 해서 정신을 차렸어. 앞뒤 없이 덤비려던 참이었거든.';
    return liv ? '쓰러지고 나서도 네 목소리가 들렸어. “버텨.” 여기까지 같이 왔네.' :
      '쓰러질 때 네가 한 말이 들렸어. “버텨.” …덕분에 눈을 떴군.';
  }
  if (!liv && signal.order === 'guard') return signal.checked
    ? '한 번만 막으면 될 줄 알았어. 네가 “굳혀”라고 하니까 정신이 번쩍 들더군.'
    : '아까 내게 “굳혀”라고 했지? 내가 방심하고 칼을 내릴 때, 또 그렇게 불러 줘.';
  if (liv && signal.order === 'press') return signal.checked
    ? '발이 안 떨어졌는데, 네가 “몰아쳐”라고 하니까 한 걸음 더 가 보고 싶어졌어.'
    : '아까 “몰아쳐”라고 했지? 내가 겁이 나서 발을 못 뗄 때, 또 그렇게 불러 줄래?';
  return alone;
}

/** Short death-echo lines per fighter (hero lines verbatim from black-swordsman-scenario.md). */
export const FIGHTER_FALL_ECHOES = {
  hero: ['이 돌의 차가움을 알고 있다.', '이번에도 같은 곳인가.', '다음에는 다르게.'],
  liv: ['매듭은 아직 내 손에 남아 있어. …다시 가야 해.', '불이 꺼지기 전에 돌아온다고 했어. 여기서 멈출 순 없어.', '조금만 더 가면 다리였는데… 잊지 않았어, 나루.'],
  karna: ['쇠가 식기 전에 다시 두드린다.'],
  sera: ['아직 못 부른 이름이 남았다. 다시 선다.'],
  ines: ['박자는 놓치지 않았다. 다음 합부터 다시 잇는다.'],
};

/** A fallen expedition: the first bell rings once more and the body wakes under the gate again. */
export function fallLines(act, zone, { fighter, signal } = {}) {
  const where = zone ?? ['관문 앞 돌바닥', '식은 가마 언덕의 재', '행렬이 지나간 돌길'][act] ?? '젖은 돌바닥';
  const echo = FIGHTER_FALL_ECHOES[fighter];
  const personal = fighter === 'hero' || fighter === 'liv';
  // An unchanged order can stay selected for turns without a new word or response.
  const heard = signal && (signal.given !== false || signal.checked || signal.united || signal.refused) ? signal : null;
  const waking = heard ? '눈을 뜨니 다시 관문 아래다. 빗소리 사이로 내게만 들리는 목소리.' :
    fighter === 'liv' ? '눈을 뜨니 다시 관문 아래다. 젖은 줄이 손목을 파고든다.' :
    '눈을 뜨니 다시 관문 아래다. 칼을 쥔 손에 빗물이 고였다.';
  return { title: '다시, 빗소리', lines: [
    `${where}에 쓰러지는 순간, 바다 쪽에서 첫 종이 한 번 울렸다.`,
    personal ? waking : echo ? `다시 관문 아래다. ${echo[act] ?? echo[0]}` :
      `…빗소리. 젖은 돌바닥. 눈을 뜨니 다시 관문 아래다. ${act > 0 ? '손바닥을 펴니 종줄에 쓸린 자국이 그대로 남아 있다.' : '눈을 뜨기도 전에 손이 먼저 무기를 더듬었다.'}`,
  ], ...(personal && { wake: { who:fighter === 'liv' ? '리브' : '검은 검사', line:underTheGate(fighter, heard, act) } }) };
}

/** Said as a later expedition begins: the body already knows the road. */
export function rewakeLine(meta) {
  if (!meta || (!meta.acts && !meta.clears)) return null;
  if (meta.clears >= ENDINGS.length) return '종이 다시 울린 섬. 이번에는 스스로 관문 아래로 돌아왔다.';
  return '빗소리. 젖은 돌바닥. 또 이 관문 아래다. 몸이 먼저 길을 기억한다.';
}

// Places on the island painting (% of world-route.webp, 960×540) where each road and fight sits.
export const MAP_POINTS = {
  gate: [19, 66],
  'BELL-N01': [17, 43], 'BELL-N02': [12, 71],
  'BELL-E01': [29, 45], 'BELL-E02': [24, 57], 'BELL-E03': [32, 78],
  'BELL-B01': [38, 63],
  'KILN-N01': [45, 62], 'KILN-N02': [38, 86],
  'KILN-E01': [57, 64], 'KILN-E02': [52, 81], 'KILN-E03': [46, 91],
  'KILN-B01': [61, 84],
  'ASH-N03': [57, 67], 'ASH-N01': [58, 50], 'ASH-N02': [66, 74],
  'ASH-E01': [68, 50], 'ASH-E02': [71, 62], 'ASH-E03': [74, 82],
  'ASH-B01': [80, 58],
  goal: [85, 24],
};
const FALLBACK = [[24, 70], [50, 74], [66, 62]];

// A rotated road (원정 길 순환) sits around its region's landmark: the two road normals in front, the three elites a
// step further on, spread so their labels clear each other at the act camera's zoom.
const ROAD_SPOTS = { N01: [-4, -7], N02: [-5, 6], E01: [5, -9], E02: [6, 0], E03: [5, 9] };
const clampPct = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Where a stop's road is drawn; a doctrine's fixed opening from another family sits in front of the gate. */
export function mapPoint(enemy, act = 0) {
  if (enemy == null) return MAP_POINTS.gate;
  if (MAP_POINTS[enemy]) return MAP_POINTS[enemy];
  const [family, slot] = String(enemy).split('-');
  const region = REGIONS.find(({ id }) => id === family);
  const spot = ROAD_SPOTS[slot];
  if (region && spot) return [clampPct(region.x + spot[0], 4, 96), clampPct(region.y + spot[1], 8, 94)];
  return FALLBACK[act] ?? FALLBACK[0];
}

/** Camera per act: the painting's point at the centre and how far in. */
export const ACT_VIEWS = [
  { x: 26, y: 62, zoom: 2.1 },
  { x: 50, y: 76, zoom: 2.1 },
  { x: 70, y: 55, zoom: 1.75 },
];

export function actGoal(act) {
  return ACT_GOALS[act] ?? null;
}
