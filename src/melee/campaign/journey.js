// 원정의 서사 (가안 2026-12-14, 작가 요청 "왜 3막까지 가야 하는지 서사도 만들어서"): 섬의 모든 종은 바다 성의 첫 종에
// 답해 운다. 그 종이 멈추면 스무 걸음의 법도 멈춘다. 1막에서 관문을 열고, 2막에서 섬에 남은 마지막 불씨를 얻고, 3막에서
// 그 불씨를 든 등으로 재의 행렬을 지나 바다 성으로 가는 다리에 닿는다. 첫 종을 누가 만들었는지, 그 종 앞에서 무엇이
// 기다리는지는 정하지 않는다 (docs/melee/WORLD-LORE.ko.md).

export const JOURNEY = {
  title: '첫 종까지',
  text: '섬의 모든 종은 바다 성의 첫 종에 답해 운다. 첫 종이 멈추면 스무 걸음의 법도 멈춘다.',
};

/** Why each act must be crossed: what stands in the way, what its boss keeps, and what the hero carries out. */
export const ACT_GOALS = [
  {
    region: 'BELL', goal: '관문을 연다', prize: '관문 빗장',
    why: '연과 숨은 사람들이 관문 안에 갇혀 있다. 쌍종이 울리는 한 누구도 문 밖으로 나가지 못한다.',
    voice: ['연', '종이 멈추면… 우리도 다시 서로 곁에 설 수 있어. 관문부터 열어 줘.'],
    won: '쌍종이 멈추자 빗장이 풀렸다. 숨어 있던 사람들이 처음으로 문 밖을 본다.',
  },
  {
    region: 'KILN', goal: '마지막 불씨를 얻는다', prize: '가마 불씨',
    why: '섬의 등불은 모두 꺼졌다. 불이 남은 곳은 가마 어미의 등가마 속뿐이다. 불 없이 재의 행렬로에 들어선 자는 행렬에 쏘인다.',
    voice: ['연', '행렬은 불 꺼진 사람을 적으로 봐. 등에 불을 넣어야 지나갈 수 있어.'],
    won: '가마 어미의 등가마에서 꺼지지 않은 불씨 하나를 등에 옮겨 담았다.',
  },
  {
    region: 'ASH', goal: '행렬을 지나 다리에 닿는다', prize: '바다 성으로 가는 다리',
    why: '재의 행렬은 다리 앞을 맴돌며 누구도 건너지 못하게 한다. 다리 건너 바다 성에 첫 종이 있다.',
    voice: ['연', '다리만 건너면 첫 종이야. …거기까지 가 줘.'],
    won: '행렬장이 쓰러지자 꺼진 등들이 하나씩 불씨를 받아 켜진다. 다리가 열렸다.',
  },
];

/** The last words of a finished expedition. What waits at the first bell stays untold. */
export const JOURNEY_END = [
  '다리 끝, 바다 성의 첫 종이 처음으로 너를 향해 입을 돌린다.',
  '스무 걸음. 이번에는 네가 다가갈 차례다.',
];

// Places on the island painting (% of world-route.webp, 960×540) where each road and fight sits.
export const MAP_POINTS = {
  gate: [19, 66],
  'BELL-N01': [17, 43], 'BELL-N02': [12, 71],
  'BELL-E01': [29, 45], 'BELL-E02': [24, 57], 'BELL-E03': [32, 78],
  'BELL-B01': [38, 63],
  'KILN-N01': [45, 62], 'KILN-N02': [38, 86],
  'KILN-E01': [57, 64], 'KILN-E02': [52, 81], 'KILN-E03': [46, 91],
  'KILN-B01': [61, 84],
  'ASH-N01': [58, 50], 'ASH-N02': [66, 74],
  'ASH-E01': [68, 50], 'ASH-E02': [71, 62], 'ASH-E03': [74, 82],
  'ASH-B01': [80, 58],
  goal: [85, 24],
};
const FALLBACK = [[24, 70], [50, 74], [66, 62]];

/** Where a stop's road is drawn; a doctrine's fixed opening from another family sits in front of the gate. */
export function mapPoint(enemy, act = 0) {
  if (enemy == null) return MAP_POINTS.gate;
  return MAP_POINTS[enemy] ?? FALLBACK[act] ?? FALLBACK[0];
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
