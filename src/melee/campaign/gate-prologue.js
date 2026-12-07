import { createBattle } from '../engine/battle.js';

const STORAGE_KEY = 'melee:gate-prologue:v1';
const bellShot = (zone, profile = 'rush') => ({ weights: { [zone]: 1 }, profile, red: profile === 'heavy' ? zone : null });

export const GATE_LESSONS = [
  {
    id: 'guard', distance: 'far', hand: ['wide'], intent: '상단을 훑는 화살',
    shots: [{ weights: { 0: 0.25, 1: 0.5, 2: 0.25 }, profile: 'sweep', red: null }],
    title: '종이 울리기 전', scene: '폐허 관문 · 바깥 계단', speaker: 'fighter',
    lines: [
      ['narration', '죽기 직전에도 종소리를 들었다. 두 번 짧게, 한 번 길게. 마지막 울림이 끝나기 전에 화살이 닿았다.'],
      ['narration', '이번에는 빗속에서 눈을 뜬다. 저편 돌문 안에서 누군가 같은 박자로 두드린다. 망루의 종은 아직 움직이지 않는다.'],
      ['archer', '거기서 멈춰. 다음 발은 네 어깨 높이다.'],
      ['narration', '사수의 소매에 핏물이 번진다. 그런데 시선은 화살 끝이 아니라, 그 뒤에 팽팽히 당겨 놓은 종줄에 닿아 있다.'],
    ],
    cue: '카드를 누르면 화살이 올 자리에 놓입니다.',
    pass: '세 칸을 한 줄로 가려 첫 발을 받아냈습니다.',
    retry: '주황색 칸은 화살이 들어올 수 있는 곳입니다. 넓은 가드 한 장을 위쪽 줄에 놓으세요.',
  },
  {
    id: 'advance', distance: 'far', hand: ['precise'], intent: '가슴을 향한 직사',
    shots: [bellShot(4)],
    title: '두 번째 화살 전까지', scene: '폐허 관문 · 바깥 계단', speaker: 'fighter',
    lines: [
      ['narration', '튕겨 나간 화살이 문짝에 박힌다. 사수는 다음 화살을 꺼내려다 젖은 소매를 한 번 걷어 올린다.'],
      ['archer', '왜 돌아서지 않아? 이 거리에선 네 무기가 내게 닿지도 않는데.'],
      ['fighter', '두 번째 화살을 거는 손이 비었다. 거리를 줄일 틈은 지금뿐이야.'],
    ],
    cue: '이번엔 한 점이 보인다. 막는 순간에 한 걸음을 겹친다.',
    pass: '정밀 패링에 성공해 돌파가 발동했고, 중거리까지 들어갔습니다.',
    retry: '손패의 정밀 받기로 패링하고 돌파를 예약하세요. 연사 중 한 발이라도 맞으면 전진할 수 없습니다.',
  },
  {
    id: 'pierce', distance: 'mid', hand: ['precise', 'assist'], intent: '관통탄과 뒤따르는 화살',
    shots: [bellShot(2, 'heavy'), bellShot(5)],
    title: '당겨 놓은 줄', scene: '폐허 관문 · 종줄 앞', speaker: 'archer',
    lines: [
      ['narration', '중거리에서야 종줄의 매듭이 보인다. 한쪽은 문빗장에, 다른 쪽은 사수의 발목 쇠테에 묶여 있다. 빗장을 뽑거나 사수를 쓰러뜨려도 종은 울릴 것이다.'],
      ['archer', '내가 이 문을 지키는 줄 알았나? 망루에서는 문이 열리는 소리보다 종을 기다린다.'],
      ['narration', '그가 관통촉 하나를 당긴다. 다음 화살은 그 아래로 따라올 각도다. 문 안의 두드림이 뚝 끊긴다.'],
    ],
    cue: '일반 가드는 관통 피해를 줄인다. 돌파하려면 관통탄까지 온전히 받아내야 한다.',
    pass: '관통탄은 정밀 패링으로 넘겼습니다. CONNECT는 뒤따른 일반탄을 받은 칸의 패링 확률을 높였습니다. 돌파로 밀착했습니다.',
    retry: '붉은 칸에는 정밀 받기, 이웃한 주황 칸에는 보조 받기를 놓으세요. 둘을 잇고 돌파까지 예약하면 기력 3을 사용합니다.',
  },
  {
    id: 'finish', distance: 'close', hand: ['precise'], intent: '발을 묶으려는 낮은 화살',
    shots: [bellShot(7, 'drop')],
    title: '마지막 울림', scene: '폐허 관문 · 빗장 곁', speaker: 'fighter',
    lines: [
      ['narration', '빗장을 뽑기엔 종줄이 너무 팽팽하다. 그 줄의 바로 앞에서 사수가 활을 가로로 눕힌다. 마지막 촉이 낮아진다.'],
      ['fighter', '줄이 먼저야. 네 활이 멎고 종이 울리지 않으면, 안쪽 사람들은 나갈 수 있어.'],
      ['archer', '한 발만 더 받아. 그다음엔 나도 손을 놓겠다.'],
    ],
    cue: '패링한 뒤 끊는다. 활과 종줄이 겹치는 곳은 이제 칼이 닿는다.',
    pass: '밀착 패링으로 일섬이 발동했습니다. 사수가 활을 놓고 종줄은 끊어졌습니다.',
    retry: '복부를 정밀 받기로 막고 일섬을 함께 예약하세요. 밀착에서 패링이 성공해야 결정타가 나갑니다.',
  },
];

export const GATE_ENDING = {
  title: '종이 울리지 않은 밤', scene: '폐허 관문 · 문 안쪽', speaker: 'fighter',
  lines: [
    ['narration', '끊어진 줄이 빗물 속에 풀린다. 사수의 활이 돌에 닿는다. 두 번 짧게, 한 번 길게. 이번에는 문 안의 손이 두드리는 소리뿐이다.'],
    ['archer', '문은 열어 줄 수 있어. 저기 남은 종은 두 개다. 하나가 울리면 다른 하나가 받아. 어느 쪽을 치는지 끝까지 봐.'],
    ['narration', '문틈으로 작은 손이 접힌 지도를 민다. 폐허 관문을 표시한 두 개의 종 아래, 문을 두드리던 손톱의 자국이 남아 있다.'],
  ],
};

export const FIGHTER_REPLIES = {
  hero: '이번에는 내가 받아낼 차례다.',
  karna: '두 번째 화살을 걸기 전에, 도끼가 닿는 데까지 간다.',
  sera: '문 안쪽으로 밀어내게 둘 순 없어. 방패를 내리기 전에 한 걸음 더.',
  ines: '숨을 두 번 고르고 있다. 그 사이면 한 걸음은 되겠어.',
  liv: '장병기 끝이 닿는 데까지. 걸음은 한 번이면 돼.',
};

export function readGatePrologue(storage) {
  try {
    const status = (storage ?? window.localStorage).getItem(STORAGE_KEY);
    return status === 'completed' || status === 'skipped' ? status : null;
  } catch {
    return null;
  }
}

export function saveGatePrologue(status, storage) {
  try {
    if (status !== 'completed' && status !== 'skipped') return;
    const target = storage ?? window.localStorage;
    if (target.getItem(STORAGE_KEY) !== 'completed') target.setItem(STORAGE_KEY, status);
  } catch {
    // The prologue and map remain playable when storage is unavailable.
  }
}

export function createGatePractice(index, fighter, checkpoint) {
  const lesson = GATE_LESSONS[index];
  const battle = createBattle(`gate-prologue:${lesson.id}`, { startDistance: lesson.distance, fighter, fatigue: false });
  const hand = lesson.hand.map((kind, i) => kind === 'precise' ? 'lesson-precise' : `lesson-${i + 1}`);
  return {
    ...battle,
    turn: index + 1,
    player: { ...battle.player, hp: checkpoint?.player.hp ?? battle.player.hp },
    enemy: { ...battle.enemy, hp: checkpoint?.enemy.hp ?? [60, 60, 56, 40][index] },
    distance: checkpoint?.distance ?? lesson.distance,
    cards: Object.fromEntries(hand.map((uid, i) => [uid, { uid, kind: lesson.hand[i] }])),
    hand, deck: [], discard: [],
    intent: {
      patternId: `gate-${lesson.id}`, label: lesson.intent, distance: lesson.distance, retreat: false, aim: 0,
      shots: lesson.shots.map((shot) => ({ ...shot, weights: { ...shot.weights } })),
    },
  };
}

export function gatePracticeTasks(index, analysis) {
  const task = (text, done) => ({ text, done });
  if (index === 0) return [
    task('위쪽 줄에 넓은 가드', analysis.shots[0].guard >= 1 && analysis.covers.some((cover) => cover.kind === 'wide')),
  ];
  if (index === 1) return [
    task('가슴에 정밀 받기', analysis.preciseZone === 4),
    task('돌파 예약', analysis.move === 'advance'),
  ];
  if (index === 2) return [
    task('붉은 오른 어깨에 정밀 받기', analysis.preciseZone === 2),
    task('오른 팔에 보조 받기 · CONNECT', analysis.connect === 1 && analysis.covers.some((cover) => cover.zone === 5 && cover.kind === 'assist')),
    task('돌파 예약', analysis.move === 'advance'),
  ];
  return [task('복부에 정밀 받기', analysis.preciseZone === 7), task('일섬 예약', analysis.finisher)];
}

export function reviewGatePractice(index, { state, events, analysis }) {
  const tasks = gatePracticeTasks(index, analysis);
  const shots = events.filter((event) => event.type === 'shot');
  const answered = shots.length === GATE_LESSONS[index].shots.length && shots.every((shot) => shot.kind !== 'hit');
  const nextLesson = GATE_LESSONS[index + 1];
  const reached = !nextLesson || state.distance === nextLesson.distance;
  const finished = index !== 3 || (state.phase === 'won' && shots.some((shot) => shot.finisher));
  return { passed: tasks.every((task) => task.done) && answered && reached && finished, shots, state };
}
