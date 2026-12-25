import { storagePrefix } from '../storage-scope.js';
import { createBattle } from '../engine/battle.js';
import { CARD_DEFS, deckEntryKind } from '../engine/content.js';
import { fighterFor } from '../engine/fighters.js';
import { AIM_NOTE, bellShot, FIGHTER_LESSONS, precise, UPGRADE_NOTE } from './gate-fighter-lessons.js';

const STORAGE_KEY = storagePrefix + 'melee:gate-prologue:v1';
const fighterStorageKey = (fighter) => `${STORAGE_KEY}:${fighter}`;
const validStatus = (status) => status === 'completed' || status === 'skipped';

// 멀리서 버티면 사수가 더 오래 겨눈다. 둘째 싸움에서 조준 한 칸을 실제로 켜 두고 말로도 짚는다.
export const GATE_LESSONS = [
  {
    id: 'guard', distance: 'far', hand: ['wide'], intent: '상단을 훑는 화살',
    shots: [{ weights: { 0: 0.25, 1: 0.5, 2: 0.25 }, profile: 'sweep', red: null }],
    title: '종이 울리기 전',
    cue: '어깨일까, 머리일까. 위쪽 한 줄을 다 가리자.',
    pass: '세 칸을 한 줄로 가려 첫 발을 받아냈습니다.',
    retry: '주황색 칸은 화살이 들어올 수 있는 곳입니다. 넓은 가드 한 장을 위쪽 줄에 놓으세요.',
  },
  {
    id: 'advance', distance: 'far', hand: ['precise'], intent: '가슴을 향한 직사', aim: 1, note: AIM_NOTE,
    shots: [bellShot(4)],
    title: '두 번째 화살 전까지',
    cue: '가슴으로 온다. 몸이 기억하는 박자에 맞춰 파고들자.',
    pass: '정밀 패링에 성공해 돌파가 발동했고, 중거리까지 들어갔습니다.',
    retry: '손패의 정밀 받기로 패링하고 돌파를 예약하세요. 연사 중 한 발이라도 맞으면 전진할 수 없습니다.',
  },
  {
    id: 'pierce', distance: 'mid', hand: ['precise', 'assist'], intent: '관통탄과 뒤따르는 화살',
    shots: [bellShot(2, 'heavy'), bellShot(5)],
    title: '당겨 놓은 줄',
    cue: '붉은 촉은 가드를 뚫는다. 첫발을 튕겨야 해.',
    pass: '관통탄은 정밀 패링으로 넘겼습니다. 두 칸을 이어서 다음 화살을 튕길 확률도 올랐습니다. 돌파로 밀착했습니다.',
    retry: '붉은 칸에는 정밀 받기, 이웃한 주황 칸에는 보조 받기를 놓으세요. 둘을 잇고 돌파까지 예약하면 기력 3을 사용합니다.',
  },
  {
    // 줄을 베기 전의 한 합: 십자 가드와 단련한 전용기
    id: 'knot', distance: 'close', hand: ['precise', 'cut', 'ironPoint+'], intent: '가슴과 복부로 이어지는 두 발', scene: 3,
    shots: [bellShot(4), bellShot(7)],
    title: '활을 밀어낸다', note: UPGRADE_NOTE,
    cue: '한 발은 튕기고, 한 발은 막는다. 그 틈에 찌른다.',
    tasks: [
      precise('가슴', 4),
      ['두 발을 덮는 커트 가드', a => a.covers.some(c => c.kind === 'cut' && c.cells.includes(7)), 'cut', 7],
    ],
    followup: 'ironPoint',
    pass: '십자 가드로 두 발을 받고 철야 찌르기로 활을 밀어냈습니다.',
    retry: '가슴에 정밀 받기, 복부에 커트 가드를 놓고 철야 찌르기+를 예약하세요.',
  },
  {
    id: 'finish', secured: true, scene: 3, distance: 'close', hand: ['precise'], intent: '복부를 노리는 낮은 화살',
    shots: [bellShot(7, 'drop')],
    title: '마지막 울림',
    cue: '줄을 잡았다. 복부로 오는 화살을 쳐내고 끊자.',
    pass: '밀착 패링으로 일섬이 발동했습니다. 사수가 활을 놓고 종줄은 끊어졌습니다.',
    retry: '복부를 정밀 받기로 막고 일섬을 함께 예약하세요. 밀착에서 패링이 성공해야 결정타가 나갑니다.',
  },
];

// 검사와 리브는 마지막 일섬에 쓰러지도록 맞춘 체력이다 (tests/melee/gate-prologue.test.js)
const LESSON_HP = { hero: 90, liv: 90 };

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

export function gateResponse(fighter, storage) {
  if (readGatePrologue(storage, fighter) !== 'completed') return null;
  try {
    const value = (storage ?? window.localStorage).getItem(fighterStorageKey(fighter) + ':reply');
    return value === 'water' || value === 'knock' ? value : null;
  } catch { return null; }
}

export function saveGatePrologue(status, storage, fighter = 'hero', response) {
  try {
    if (!validStatus(status)) return;
    const target = storage ?? window.localStorage;
    if (readGatePrologue(target, fighter) === 'completed') return;
    target.setItem(fighterStorageKey(fighter), status);
    if (status === 'completed' && ['hero', 'liv'].includes(fighter) && ['knock', 'water'].includes(response))
      target.setItem(fighterStorageKey(fighter) + ':reply', response);
  } catch {
    // The prologue and map remain playable when storage is unavailable.
  }
}

/** 싸움 순서와 이야기 장면을 잇는다. 검사와 리브는 셋째 장면(줄 고정) 앞뒤로 전용기와 일섬을 한 합씩 치른다. */
export function gateSceneFor(fighter, chapter, secured = false) {
  const lessons = gateLessons(fighter), lesson = lessons[chapter];
  if (!lesson) return { index: chapter - lessons.length + 4, secured: true };
  return lesson.scene == null ? { index: chapter, secured } : { index: lesson.scene, secured: !!lesson.secured };
}

export function createGatePractice(index, fighter, checkpoint) {
  const lessons = gateLessons(fighter);
  const lesson = lessons[index];
  const original = lessons === GATE_LESSONS;
  const battle = createBattle(`gate-prologue:${lesson.id}`, {
    startDistance: lesson.distance, fighter, fatigue: false,
    ...(original && !lesson.followup ? {} : { expeditionDeck: lesson.hand }),
  });
  const hand = lesson.hand.map((entry, i) => deckEntryKind(entry) === 'precise' ? 'lesson-precise' : `lesson-${i + 1}`);
  const enemyHp = LESSON_HP[fighterFor(fighter).id] ?? 180;
  return {
    ...battle,
    turn: index + 1,
    player: { ...battle.player, hp: checkpoint?.player.hp ?? battle.player.hp },
    enemy: { ...battle.enemy, hp: checkpoint?.enemy.hp ?? enemyHp, aim: lesson.aim ?? 0, maxHp: enemyHp },
    ...(!battle.pilot ? {} : { pilot: { ...battle.pilot, opening: checkpoint?.pilot?.opening ?? null }, stats: { ...battle.stats, evades: 0 } }),
    distance: checkpoint?.distance ?? lesson.distance,
    cards: Object.fromEntries(hand.map((uid, i) => {
      const entry = lesson.hand[i], kind = deckEntryKind(entry);
      return [uid, { uid, kind, ...(kind !== entry ? { plus: true } : {}) }];
    })),
    hand, deck: [], discard: [],
    intent: {
      patternId: `gate-${lesson.id}`, label: lesson.intent, distance: lesson.distance, retreat: false, aim: lesson.aim ?? 0,
      shots: lesson.shots.map((shot) => ({ ...shot, weights: { ...shot.weights } })),
    },
  };
}

export function gatePracticeTasks(index, analysis, fighter) {
  const task = (text, done, kind, zone) => ({ text, done, kind, zone });
  const lesson = gateLessons(fighter)[index];
  if (lesson.tasks) {
    const tasks = lesson.tasks.map(([text, done, kind, zone, optional]) =>
      ({ ...task(text, done(analysis), kind, zone), optional }));
    if (lesson.followup) tasks.push(task(`${CARD_DEFS[lesson.followup].name} 예약`, analysis.followup?.kind === lesson.followup, lesson.followup));
    return tasks;
  }
  if (lesson.id === 'guard') return [
    task('위쪽 줄에 넓은 가드', analysis.shots[0].guard >= 1 && analysis.covers.some((cover) => cover.kind === 'wide'), 'wide', 1),
  ];
  if (lesson.id === 'advance') return [
    task('가슴에 정밀 받기', analysis.preciseZone === 4, 'precise', 4),
    task('돌파 예약', analysis.move === 'advance', 'advance'),
  ];
  if (lesson.id === 'pierce') return [
    task('붉은 오른 어깨에 정밀 받기', analysis.preciseZone === 2, 'precise', 2),
    task('오른 팔에 보조 받기', analysis.connect === 1 && analysis.covers.some((cover) => cover.zone === 5 && cover.kind === 'assist'), 'assist', 5),
    task('돌파 예약', analysis.move === 'advance', 'advance'),
  ];
  return [task('복부에 정밀 받기', analysis.preciseZone === 7, 'precise', 7), task('일섬 예약', analysis.finisher, 'finisher')];
}

export function reviewGatePractice(index, { state, events, analysis }, fighter = state.player.fighter) {
  const lessons = gateLessons(fighter);
  const lesson = lessons[index];
  const tasks = gatePracticeTasks(index, analysis, fighter);
  const shots = events.filter((event) => event.type === 'shot');
  const answered = shots.length === lesson.shots.length && shots.every((shot) => shot.kind !== 'hit');
  const nextLesson = lessons[index + 1];
  const reached = !nextLesson || state.distance === nextLesson.distance;
  const finished = !lesson.secured || (state.phase === 'won' && shots.some((shot) => shot.finisher));
  const usedTechnique = !lesson.followup || events.some((event) => event.type === 'followup' && event.kind === lesson.followup);
  // The cross can also parry unaided. Require the real sweep rather than a
  // particular put-down order or a second card on one prescribed cell.
  const omitted = tasks.find(task => !task.done && !task.optional);
  const remedy = omitted ?? (!usedTechnique && tasks.find(task => task.optional && !task.done));
  const missing = omitted?.text;
  const passed = !missing && answered && reached && finished && usedTechnique;
  // A successful exchange goes directly to the next camera cue. Keep its outcome on that scene.
  let receipt = null;
  if (passed) {
    const parry = shots.some(shot => shot.kind === 'parry');
    const step = state.distance !== lesson.distance && (state.distance === 'mid' ? '중거리' : '밀착');
    const action = lesson.followup && CARD_DEFS[lesson.followup].name;
    const finish = shots.some(shot => shot.finisher);
    if (finish) receipt = '밀착 패링 → 일섬';
    else if (step) receipt = (parry && analysis.move ? '무피격 패링' : action || '방어') + ' → ' + step;
    else receipt = shots.length + '발 방어' + (action ? ' → ' + action : '');
  }
  return { passed, shots, state, missing, remedy: remedy || null, receipt };
}
