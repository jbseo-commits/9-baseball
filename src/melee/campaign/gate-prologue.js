import { createBattle } from '../engine/battle.js';
import { CARD_DEFS, deckEntryKind } from '../engine/content.js';
import { fighterFor } from '../engine/fighters.js';
import { bellShot, FIGHTER_LESSONS } from './gate-fighter-lessons.js';

const STORAGE_KEY = 'melee:gate-prologue:v1';
const fighterStorageKey = (fighter) => `${STORAGE_KEY}:${fighter}`;
const validStatus = (status) => status === 'completed' || status === 'skipped';

export const GATE_LESSONS = [
  {
    id: 'guard', distance: 'far', hand: ['wide'], intent: '상단을 훑는 화살',
    shots: [{ weights: { 0: 0.25, 1: 0.5, 2: 0.25 }, profile: 'sweep', red: null }],
    title: '종이 울리기 전',
    cue: '어깨 높이로 화살이 훑고 지나간다. 넓은 가드로 위쪽 세 부위를 한 번에 가려라.',
    pass: '몸이 기억하던 각도대로 첫 화살을 받아냈다.',
    retry: '주황색 칸이 화살이 오는 자리다. 넓은 가드를 위쪽 줄에 놓아 세 부위를 함께 막아라.',
  },
  {
    id: 'advance', distance: 'far', hand: ['precise'], intent: '가슴을 향한 직사',
    shots: [bellShot(4)],
    title: '두 번째 화살 전까지',
    cue: '가슴을 노린 직사. 정밀 받기로 튕겨내며 돌파를 예약해 한 걸음 파고들어라.',
    pass: '정밀 패링으로 화살을 흘려보내고 중거리까지 단숨에 파고들었다.',
    retry: '가슴 칸에 정밀 받기를 놓고 돌파를 함께 예약해라. 한 발이라도 맞으면 전진할 수 없다.',
  },
  {
    id: 'pierce', distance: 'mid', hand: ['precise', 'assist'], intent: '관통탄과 뒤따르는 화살',
    shots: [bellShot(2, 'heavy'), bellShot(5)],
    title: '당겨 놓은 줄',
    cue: '붉은 관통탄과 뒤따르는 화살. 오른 어깨에 정밀 받기, 바로 아래 오른 팔에 보조 받기를 이어 CONNECT하고 돌파를 예약해라.',
    pass: '관통탄을 튕겨내고 이어 붙인 방어로 두 번째 화살까지 넘겼다. 이제 검이 닿는다.',
    retry: '붉은 칸(오른 어깨)에 정밀 받기, 이웃한 오른 팔에 보조 받기를 붙여 연결하고 돌파까지 예약해라.',
  },
  {
    id: 'finish', distance: 'close', hand: ['precise'], intent: '복부를 노리는 낮은 화살',
    shots: [bellShot(7, 'drop')],
    title: '마지막 울림',
    cue: '풀려난 마지막 낮은 화살. 복부를 정밀 받기로 받아내고 일섬으로 종줄과 사선을 끊어라.',
    pass: '밀착 패링 뒤 일섬이 종줄을 갈랐다. 사수가 활을 떨어뜨리며 검의 문양을 응시한다.',
    retry: '복부 칸에 정밀 받기를 놓고 일섬을 함께 예약해라. 밀착 패링이 성공해야 결정타가 터진다.',
  },
];

export function gateLessons(fighter) {
  return FIGHTER_LESSONS[fighterFor(fighter).id] ?? GATE_LESSONS;
}

export function readGatePrologue(storage, fighter = 'hero') {
  try {
    const target = storage ?? window.localStorage;
    const status = target.getItem(fighterStorageKey(fighter)) ?? (fighter === 'hero' ? target.getItem(STORAGE_KEY) : null);
    return validStatus(status) ? status : null;
  } catch {
    return null;
  }
}

export function saveGatePrologue(status, storage, fighter = 'hero') {
  try {
    if (!validStatus(status)) return;
    const target = storage ?? window.localStorage;
    if (readGatePrologue(target, fighter) !== 'completed') target.setItem(fighterStorageKey(fighter), status);
  } catch {
    // The prologue and map remain playable when storage is unavailable.
  }
}

export function createGatePractice(index, fighter, checkpoint) {
  const lessons = gateLessons(fighter);
  const lesson = lessons[index];
  const original = lessons === GATE_LESSONS;
  const battle = createBattle(`gate-prologue:${lesson.id}`, {
    startDistance: lesson.distance, fighter, fatigue: false,
    ...(original ? {} : { expeditionDeck: lesson.hand }),
  });
  const hand = lesson.hand.map((entry, i) => entry === 'precise' ? 'lesson-precise' : `lesson-${i + 1}`);
  const enemyHp = original ? [60, 60, 56, 40][index] : 180;
  return {
    ...battle,
    turn: index + 1,
    player: { ...battle.player, hp: checkpoint?.player.hp ?? battle.player.hp },
    enemy: { ...battle.enemy, hp: checkpoint?.enemy.hp ?? enemyHp, ...(original ? {} : { maxHp: enemyHp }) },
    ...(original ? {} : { pilot: { ...battle.pilot, opening: checkpoint?.pilot?.opening ?? null }, stats: { ...battle.stats, evades: 0 } }),
    distance: checkpoint?.distance ?? lesson.distance,
    cards: Object.fromEntries(hand.map((uid, i) => {
      const entry = lesson.hand[i], kind = deckEntryKind(entry);
      return [uid, { uid, kind, ...(kind !== entry ? { plus: true } : {}) }];
    })),
    hand, deck: [], discard: [],
    intent: {
      patternId: `gate-${lesson.id}`, label: lesson.intent, distance: lesson.distance, retreat: false, aim: 0,
      shots: lesson.shots.map((shot) => ({ ...shot, weights: { ...shot.weights } })),
    },
  };
}

export function gatePracticeTasks(index, analysis, fighter) {
  const task = (text, done) => ({ text, done });
  const lesson = gateLessons(fighter)[index];
  if (lesson.tasks) {
    const tasks = lesson.tasks.map(([text, done]) => task(text, done(analysis)));
    if (lesson.followup) tasks.push(task(`${CARD_DEFS[lesson.followup].name} 예약`, analysis.followup?.kind === lesson.followup));
    return tasks;
  }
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

export function reviewGatePractice(index, { state, events, analysis }, fighter = state.player.fighter) {
  const lessons = gateLessons(fighter);
  const lesson = lessons[index];
  const tasks = gatePracticeTasks(index, analysis, fighter);
  const shots = events.filter((event) => event.type === 'shot');
  const answered = shots.length === lesson.shots.length && shots.every((shot) => shot.kind !== 'hit');
  const nextLesson = lessons[index + 1];
  const reached = !nextLesson || state.distance === nextLesson.distance;
  const finished = lesson.id !== 'finish' || (state.phase === 'won' && shots.some((shot) => shot.finisher));
  const usedTechnique = !lesson.followup || events.some((event) => event.type === 'followup' && event.kind === lesson.followup);
  return { passed: tasks.every((task) => task.done) && answered && reached && finished && usedTechnique, shots, state };
}
