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
    why: '쪽문으로 빠져나온 연이 큰 문을 가리켰다. 쌍종이 울리면 문 안의 사람들도, 수레도 그대로 굳는다.',
    voice: ['연', '할머니를 수레에 태우고 온 애가 있어. 쪽문은 좁아서 수레가 못 나와.'],
    polite: '할머니를 수레에 태우고 온 애가 있어요. 쪽문은 좁아서 수레가 못 나와요.',
    won: '쌍종이 멎었다. 손주가 미는 수레가 문턱을 넘었다. 할머니가 가까이서 손을 흔들어 주셨다.',
  },
  {
    region: 'KILN', goal: '마지막 불씨를 얻는다', prize: '가마 불씨',
    why: '행렬에 닿기 전에 불씨를 얻을 곳은 가마 어미가 등에 진 가마뿐이다. 불 꺼진 등잔을 들고 행렬에 끼어들면 화살이 날아온다.',
    voice: ['연의 메모', '다들 얼굴보다 등불을 먼저 봐. 가마에서 불을 얻어 와야 해.'],
    polite: '다들 얼굴보다 등불을 먼저 봐요. 가마에서 불을 얻어 와야 해요.',
    won: '가마 어미가 등에 진 가마에서 꺼지지 않은 불씨 하나를 등잔에 옮겨 담았다.',
  },
  {
    region: 'ASH', goal: '행렬을 지나 다리에 닿는다', prize: '바다 성으로 가는 다리',
    why: '재의 행렬은 다리 앞을 맴돌며 누구도 건너지 못하게 한다. 다리 건너 바다 성에 첫 종이 있다.',
    voice: ['연의 메모', '다리만 건너면 첫 종이야. …거기까지 가 줘.'],
    polite: '다리만 건너면 첫 종이에요. …거기까지 가 주세요.',
    won: '행렬장이 쓰러지자 꺼진 등들이 하나씩 불씨를 받아 켜진다. 다리가 열렸다.',
  },
];

/** The finished map's caption: where every ending below takes place. */
export const JOURNEY_END = ['다리 끝, 바다 성의 첫 종 앞.'];

/** What the first bell shows each time the expedition is finished; the third answer stops it (true ending). */
export const ENDINGS = [
  { title: '첫 번째 종소리', lines: [
    '다리 끝, 바다 성의 첫 종. 안쪽 벽에 이름이 빼곡하다. 종소리 속에서 죽었다가 되돌아간 자들의 이름이다.',
    '맨 아래, 아직 마르지 않은 자리에 네 이름이 있다.',
    '종이 너를 향해 입을 돌리고, 울린다. …빗소리. 젖은 돌바닥. 다시, 관문 아래다.',
  ] },
  { title: '두 번째 종소리', lines: [
    '두 번째로 다리 끝에 선다. 이름들 옆에는 날짜 대신 걸음 수가 새겨져 있다. 모두 스무 걸음에서 멈췄다. 네 이름 옆에만, 한 걸음.',
    '종이 울리기 직전, 소리 속에 박자가 들린다. 똑, 똑… 똑. 쪽문 안에서 연이 두드리던 그 박자.',
    '첫 종은 너를 막으려 우는 게 아니었다. 대답을 기다리며 울고 있었다. …다시, 관문 아래다.',
  ] },
  { title: '대답', final: true, lines: [
    '세 번째. 이번에는 종이 울리기 전에 네가 먼저 다가간다. 스무 걸음, 열 걸음, 한 걸음.',
    '칼자루로 종을 두드린다. 똑, 똑… 똑. 첫 종이 처음으로 대답하고, 섬의 종들이 하나씩 멎는다.',
    '해 질 녘의 관문. 문지기가 어머니의 빵을 두 손으로 받는다.',
    '연이 흰 선을 넘어 한 걸음 앞에 선다. 스무 걸음의 법은 끝났다.',
  ] },
];

/** After the true ending the island is quiet, until someone ties the rope again: why later expeditions still go. */
export const AFTER_ENDING = { title: '다시 이어진 종줄', lines: [
  '사흘 뒤, 바다 성 쪽에서 종이 다시 울렸다. 누군가 끊어진 종줄을 다시 이었다.',
  '연이 지도를 펼친다. 이번에는 종을 묶은 자를 찾으러 간다.',
] };

/** Each fighter's own errand from the gate prologue, answered once the bells fall silent. */
export const FIGHTER_EPILOGUES = {
  hero: '검은 검사는 칼을 집어넣고 조심스레 손을 내민다.',
  karna: '카르나는 북쪽으로 간 수레를 찾아 마지막 쇠테를 모루 위에서 끊는다. 값은 이제 다 치렀다.',
  sera: '세라는 관문 앞에서 다시 이름을 센다. 이번에는 아무도 방패 뒤에 숨지 않는다.',
  ines: '이네스는 벼랑 끝에서 두 번, 그리고 한 번 두드린다. 바람 너머에서 같은 박자가 돌아온다.',
  // riv-scenario RV21-23 (작가 확정 2026-12-24): the soul is freed, not the body, and the memory is the price.
  liv: '첫 종에 갇혀 있던 나루의 영혼이 풀려난다. 선착장에서 나루가 마지막으로 손을 내민다.',
};

// What letting go costs her. The count to three answers the memory at the gate.
// 노을의 배에서 앞만 보는 장면(dusk)과, 빈 배에서 우는 장면(forget)으로 나누어 보인다.
export const LIV_FORGETS = ['나루를 보내 준 대가로, 리브는 나루를 잊었다. 이제는 셋을 세어도 뒤를 돌아보지 않는다.', '까닭 모를 눈물이 흐른다.'];
export const LIV_TESTIMONY = { ...AFTER_ENDING, lines: [AFTER_ENDING.lines[0],
  '연이 지도를 펼친다. 곁에는 리브가 남긴 기록이 있다. 정작 리브는 거기 적힌 이름을 기억하지 못한다. 이번에는 종을 묶은 자를 찾으러 간다.'] };

/** The ending for this fighter's n-th finished expedition (n counts the one just finished). */
export function journeyEnding(clears, fighterId, bond, path) {
  const ending = baseEnding(clears, fighterId);
  const voice = closingVoice(fighterId, path);
  const cut = clears === 3 ? 'reply' : clears > 3 ? 'map' : 'wake';
  const gesture = path?.mode === 'deck' ? (path.guarded || path.guards >= path.parries ? 'wait' : 'lead')
    : path?.lastUnited ? 'together' : path?.answer;
  const scene = voice ? { ...ending, gesture, voices:{ ...ending.voices, [cut]:[[fighterId === 'liv' ? '리브' : '검은 검사', voice]] } } : ending;
  return bond ? { ...scene, lines:[bond.returnLine, ...scene.lines] } : scene;
}

// 검은 검사는 노을 지는 열린 문 앞에 먼저 선다(dusk). 칼은 그다음 장면에서 집어넣는다. 문장은 그대로이고 나누는 자리만 다르다.
function atTheGate(own, rest, fighterId) {
  const gate = '해 질 녘의 관문.';
  if (fighterId !== 'hero' || !rest[0].startsWith(gate)) return [own, ...rest];
  return [gate, own, rest[0].slice(gate.length).trim(), ...rest.slice(1)];
}

function baseEnding(clears, fighterId) {
  if (clears > ENDINGS.length) return fighterId === 'liv' ? LIV_TESTIMONY : AFTER_ENDING;
  const index = Math.max(1, clears) - 1;
  const ending = ENDINGS[index];
  if (!ending.final) {
    if (fighterId !== 'liv') return ending;
    const livLines = index === 0
      ? [ending.lines[0], '긁어 낸 이름들 사이에 빈 자리 하나. 아직 마르지 않은 도장 자국이 나루의 물건에 있던 문양과 꼭 맞는다.', ending.lines[2]]
      : ['두 번째로 다리 끝에 선다. 이름들 옆에는 날짜 대신 걸음 수가 새겨져 있다. 모두 스무 걸음에서 멈췄다. 지워진 빈 자리 옆에만, 한 걸음.', ending.lines[1], ending.lines[2]];
    return { ...ending, lines: livLines };
  }
  const own = FIGHTER_EPILOGUES[fighterId] ?? FIGHTER_EPILOGUES.hero;
  const hand = { karna: '도끼 등으로', sera: '방패 테로', ines: '단검 자루로', liv: '갈고리 자루로' }[fighterId] ?? '칼자루로';
  const voices = {
    hand: [['검은 검사', '…손 떨리는 거, 너한테도 느껴져?']],
    landing: [['나루', '네가 기억해 주는 동안 나는 여기 있었어. 이제는 쉬고 싶어.'],
      ['리브', '그럼 내가 너를 잊어도 되는 거야?'], ['나루', '네가 살아도 되는 거야.']],
    bread: [['문지기', '엄마, 아직 따뜻해요.']],
    together: [['연', fighterId === 'liv' ? '이렇게 작게 말해도 들리죠?' : '이렇게 작게 말해도 들리지?']],
    ...(fighterId === 'liv' && { forget: [['리브', '이 물건은 누구의 것이었을까. 버릴 수가 없네.']] }),
  };
  return { ...ending, ...(fighterId === 'hero' || fighterId === 'liv' ? { voices } : {}),
    lines: [ending.lines[0], ending.lines[1].replace('칼자루로', hand), ...atTheGate(own, ending.lines.slice(2), fighterId),
      ...(fighterId === 'liv' ? LIV_FORGETS : [])] };
}

// Only a live player and this fighter heard the last exchange. It does
// not enter the shared book, plan, replay state or next battle's trust.
function underTheGate(actor, signal, act) {
  const liv = actor === 'liv';
  if (!signal) return FIGHTER_FALL_ECHOES[actor][act];
  if (signal.united) return liv ? '마지막엔 네 숨이랑 내 숨이 구별이 안 됐어. 너도 그랬어?' :
    '내가 검을 들기 전에 넌 이미 알고 있었지. …어디로 움직일지.';
  if (signal.refused) return liv ? '네 말 들었어. 겁이 났어. 그래도 다음에 또 불러 줄래?' :
    '들었어. 모른 척한 거야. …한 번 더 말해 봐.';
  if (signal.order === 'free') return liv ? '네가 내게 맡기면 자꾸 그 이름만 찾게 돼. 다음엔 네 목소리도 들려줘.' :
    '혼자서도 될 줄 알았지. 다음엔 네가 먼저 말을 걸어 봐.';
  if (signal.order === 'hold' || signal.order === 'guard') { // guard: 예전 기록의 ‘굳혀’
    if (signal.checked) return liv ? '“몸부터 지켜.” 네 말에 발을 멈췄어. 그제야 화살이 보이더라.' :
      '“몸부터 지켜.” 그 말 한마디에, 먼저 나가던 손이 멎더군.';
    return liv ? '“몸부터 지켜.” 아직도 귓가에서 울려. 여기까지 같이 왔네.' :
      '종소리보다 네 말이 오래 남는군. “몸부터 지켜.”';
  }
  return liv ? (signal.checked ? '“괜찮아, 쳐.” 네가 불러 주면 발밑을 덜 보게 돼. 다음에도 부탁해.' : '“괜찮아, 쳐.” 네 목소리는 강 건너에서도 알아듣겠어.')
    : signal.checked ? '“맞더라도 쳐.” 그 한마디에 칼이 가벼워지더군. 다음에도 부탁한다.' : '“맞더라도 쳐.” 아직 귓가에 남아 있군.';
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
  return { title: '다시, 빗소리', lines: [
    `${where}에 쓰러지는 순간, 바다 쪽에서 첫 종이 한 번 울렸다.`,
    personal ? '빗소리. 눈을 뜨니 다시 관문 아래다.' : echo ? `다시 관문 아래다. ${echo[act] ?? echo[0]}` :
      `…빗소리. 젖은 돌바닥. 눈을 뜨니 다시 관문 아래다. ${act > 0 ? '손바닥을 펴니 종줄에 쓸린 자국이 그대로 남아 있다.' : '눈을 뜨기도 전에 손이 먼저 무기를 더듬었다.'}`,
  ], ...(personal && { wake: { who:fighter === 'liv' ? '리브' : '검은 검사', line:underTheGate(fighter, signal, act) } }) };
}

/** Said as a later expedition begins: the body already knows the road. */
export function rewakeLine(meta, fighter) {
  if (!meta || (!meta.acts && !meta.clears)) return null;
  // RV24: later runs are the expedition she wrote down, so she may still call Naru by name in them.
  if (meta.clears >= ENDINGS.length && fighter === 'liv') return '리브가 남긴 기록을 처음부터 펼친다. 나루를 찾아 나서던 그날, 관문 아래다.';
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

// 연 speaks casually to the swordswoman and politely to everyone else.
export function actGoal(act, fighter = 'hero') {
  const goal = ACT_GOALS[act];
  if (!goal) return null;
  return fighter === 'hero' ? goal : { ...goal, voice: [goal.voice[0], goal.polite] };
}
