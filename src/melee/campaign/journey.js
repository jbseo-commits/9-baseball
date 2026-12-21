// 원정의 서사 (가안 2026-12-14, 작가 결정 같은 날): 섬의 모든 종은 바다 성의 첫 종에 답해 운다. 첫 종은 스무 걸음 안의
// 몸을 굳히고, 그 소리 속에서 죽은 자 하나를 되돌려 보낸다. 주인공은 이미 한 번 죽었다 돌아온 몸이라 굳지 않는다.
// 튜토리얼은 관문 쪽문(연 구출), 1막은 쌍종이 막은 관문 본문, 2막은 마지막 불씨, 3막은 다리. 원정에서 쓰러지면 첫 종이
// 울리고 관문 아래에서 다시 깨어난다(FALL). 완주하면 첫 종이 주인공을 향해 울려 또 되돌리며, 완주할 때마다 진실 한
// 조각을 보인다. 세 번째 완주에서 연의 두드림 박자로 종에 답해 섬의 종을 멎게 한다(진엔딩). 그 뒤에도 누군가 종줄을
// 다시 잇는다. 정하지 않는 것: 누가 종과 적을 묶었는지, 연의 정체 (docs/melee/WORLD-LORE.ko.md).

import { REGIONS } from './route.js';

export const JOURNEY = {
  title: '첫 종까지',
  text: '섬의 모든 종은 바다 성의 첫 종에 답해 운다. 첫 종이 멈추면 스무 걸음의 법도 멈춘다.',
};

/** Why each act must be crossed: what stands in the way, what its boss keeps, and what the hero carries out. */
export const ACT_GOALS = [
  {
    region: 'BELL', goal: '관문 본문을 연다', prize: '관문 빗장',
    why: '쪽문으로 빠져나온 건 연 하나뿐이다. 피난민들은 아직 본문 안에 갇혀 있고, 쌍종이 울리는 한 누구도 문 밖으로 나가지 못한다.',
    voice: ['연', '쪽문은 나 하나 겨우 빠져나왔어. 본문의 쌍종이 멈춰야 안쪽 사람들이 다 나와.'],
    won: '쌍종이 멈추자 빗장이 풀렸다. 숨어 있던 사람들이 처음으로 문 밖을 본다.',
  },
  {
    region: 'KILN', goal: '마지막 불씨를 얻는다', prize: '가마 불씨',
    why: '섬의 등불은 모두 꺼졌다. 불이 남은 곳은 가마 어미의 등가마 속뿐이다. 불 없이 재의 행렬로에 들어선 자는 행렬에 쏘인다.',
    voice: ['연의 메모', '행렬은 불 꺼진 사람을 적으로 봐. 등에 불을 넣어야 지나갈 수 있어.'],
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
    '관문에서 연이 흰 선보다 높이 고개를 들고 기다린다. 한 걸음 거리에서. 스무 걸음의 법은 끝났다.',
  ] },
];

/** After the true ending the island is quiet, until someone ties the rope again: why later expeditions still go. */
export const AFTER_ENDING = { title: '다시 이어진 종줄', lines: [
  '사흘 뒤, 바다 성 쪽에서 종이 다시 울렸다. 누군가 끊어진 종줄을 다시 이었다.',
  '연이 지도를 펼친다. 이번에는 종을 묶은 자를 찾으러 간다.',
] };

/** Each fighter's own errand from the gate prologue, answered once the bells fall silent. */
export const FIGHTER_EPILOGUES = {
  hero: '검은 검사는 칼을 칼집에 넣는다. 처음으로, 뽑을 이유가 없는 거리다.',
  karna: '카르나는 북쪽으로 간 수레를 찾아 마지막 쇠테를 모루 위에서 끊는다. 값은 이제 다 치렀다.',
  sera: '세라는 관문 앞에서 다시 이름을 센다. 이번에는 아무도 방패 뒤에 숨지 않는다.',
  ines: '이네스는 벼랑 끝에서 두 번, 그리고 한 번 두드린다. 바람 너머에서 같은 박자가 돌아온다.',
  liv: '리브는 손에 쥔 유품의 매듭을 조용히 풀어 놓는다. 지워졌던 이름이 처음으로 바람 속에 남는다.',
};

/** The ending for this fighter's n-th finished expedition (n counts the one just finished). */
export function journeyEnding(clears, fighterId, bond) {
  const ending = baseEnding(clears, fighterId);
  if (!bond) return ending;
  return { ...ending, lines: [bond.returnLine, ...ending.lines] };
}

function baseEnding(clears, fighterId) {
  if (clears > ENDINGS.length) return AFTER_ENDING;
  const index = Math.max(1, clears) - 1;
  const ending = ENDINGS[index];
  if (!ending.final) {
    if (fighterId !== 'liv') return ending;
    const livLines = index === 0
      ? [ending.lines[0], '맨 아래, 누군가 긁어 지워 낸 빈 자리 옆에 유품과 같은 인장이 찍혀 있다.', ending.lines[2]]
      : ['두 번째로 다리 끝에 선다. 이름들 옆에는 날짜 대신 걸음 수가 새겨져 있다. 모두 스무 걸음에서 멈췄다. 지워진 빈 자리 옆에만, 한 걸음.', ending.lines[1], ending.lines[2]];
    return { ...ending, lines: livLines };
  }
  const own = FIGHTER_EPILOGUES[fighterId] ?? FIGHTER_EPILOGUES.hero;
  const hand = { karna: '도끼 등으로', sera: '방패 테로', ines: '단검 자루로', liv: '갈고리 자루로' }[fighterId] ?? '칼자루로';
  return { ...ending, lines: [ending.lines[0], ending.lines[1].replace('칼자루로', hand), own, ending.lines[2]] };
}

/** Short death-echo lines per fighter (hero lines verbatim from black-swordsman-scenario.md). */
export const FIGHTER_FALL_ECHOES = {
  hero: ['“이 돌의 차가움을 알고 있다.”', '“이번에도 같은 곳인가.”', '“다음에는 다르게.”'],
  liv: ['“매듭은 아직 내 손에 남아 있어. …다시 가야 해.”', '“불이 꺼지기 전에 돌아온다고 했어. 여기서 멈출 순 없어.”', '“조금만 더 가면 다리였는데… 잊지 않았어, 나루.”'],
  karna: ['“쇠가 식기 전에 다시 두드린다.”'],
  sera: ['“아직 못 부른 이름이 남았다. 다시 선다.”'],
  ines: ['“박자는 놓치지 않았다. 다음 합부터 다시 잇는다.”'],
};

/** A fallen expedition: the first bell rings once more and the body wakes under the gate again. */
export function fallLines(act, zone, fighterId) {
  const where = zone ?? ['관문 앞 돌바닥', '식은 가마 언덕의 재', '재의 행렬로'][act] ?? '젖은 돌바닥';
  const echoes = fighterId ? FIGHTER_FALL_ECHOES[fighterId] : null;
  const echo = echoes ? (echoes[act] ?? echoes[0]) : null;
  return { title: '다시, 빗소리', lines: [
    `${where}에 쓰러지는 순간, 바다 쪽에서 첫 종이 한 번 울렸다.`,
    `…빗소리. 젖은 돌바닥. 눈을 뜨니 다시 관문 아래다. ${act > 0 ? '쓰러뜨린 보스의 기억은 몸에 남았다.' : '이번에 받아 낸 사선은 몸이 기억한다.'}`,
    ...(echo ? [echo] : []),
  ] };
}

/** Said as a later expedition begins: the body already knows the road. */
export function rewakeLine(meta) {
  if (!meta || (!meta.acts && !meta.clears)) return null;
  if (meta.clears > ENDINGS.length) return '종이 다시 울린 섬. 이번에는 스스로 관문 아래로 돌아왔다.';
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
