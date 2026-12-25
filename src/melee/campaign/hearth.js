import { storagePrefix } from '../storage-scope.js';
// At the postern. A choice belongs to the current deck checkpoint, but a
// finished letter belongs to its fighter even if the next battle goes badly.
// Only the optional guard affects draw order. Letters never change combat.
import { ENEMIES } from './route.js';
import { hasGuard, mergeTraces, openingChoices, rememberEncounter, traceFor } from './return-traces.js';
import { bossReunion } from './road-voices.js';
import { bossCue, fireEvents, mergeFire } from './fire-talk.js';
import { ZONES } from '../engine/zones.js';
import { WATCHTOWER_ARCHER } from '../engine/content.js';

export const hasHearth = fighter => fighter === 'hero' || fighter === 'liv';
const pair = (hero, liv) => ({ hero, liv });
const pages = [
  {
    title: pair('문틈의 불빛', '빈 배 한 척'),
    ask: pair('문 안에 내 키만 한 애가 있어. 네가 오면 어떻게 알려 줄까?', '건너편에 배를 기다리는 애가 있어요. 언제 나오라고 할까요?'),
    choices: [
      { id: 'shelter', label: '한 전투에서 가드·패링 3회', test: (_, s) => s.parries + s.guards >= 3,
        answer: pair('세 번 받아 낼게', '세 번 울려 줄게'),
        letter: pair('세 번째 쇳소리에 문틈에서 작은 손이 나왔다. 손바닥엔 숯으로 그린 칼 한 자루가 있었다.', '쇳소리가 세 번 울렸다. 갈대 사이로 삐죽 솟은 노가 좌우로 흔들렸다.') },
      { id: 'passage', label: '망루의 사수 격파', test: (r, _, won) => won && r.index === 0,
        answer: pair('화살이 멎으면 불을 켜', '활시위가 풀리면 밀어'),
        letter: pair('사수의 활이 내려갔다. 쪽문 아래로 손톱만 한 불빛이 새어 나왔다. 안쪽에서도 등을 켠 거다.', '활시위가 조용해진 틈에 작은 배가 건너왔다. 뱃전엔 맨발로 밟은 젖은 자국이 남았다.') },
    ],
  },
  {
    title: pair('빗장 너머', '두 번째 손님'),
    ask: pair('그 애 혼잔 줄 알았거든. 문 밑으로 보이는 신발만 열 켤레야.', '이번엔 배에 못 탄 사람이 있어요. 안고 있는 짐을 두고 갈 순 없대요.'),
    choices: [
      { id: 'signal', label: '한 전투에서 패링 3회', test: (_, s) => s.parries >= 3,
        answer: pair('내가 시선을 끌게', '소리로 길을 낼게'),
        letter: pair('튕겨 낸 화살이 돌에 부딪힐 때마다 신발이 한 켤레씩 쪽문으로 옮겨 갔다.', '물 위에서 튄 소리를 따라 짐이 먼저 떠왔다. 안에는 씨감자가 가득했다.') },
      { id: 'bolt', label: '1막 보스 격파', test: (r, _, won) => won && r.index === 3,
        answer: pair('다 같이 문을 밀자', '수레째 실어 가자'),
        letter: pair('쌍종이 멎었다. 무거운 줄 알았던 문이 손끝만 대도 열렸다. 안에서 열 사람이 밀고 있었다.', '큰 문이 열리자 수레 한 대가 굴러 나왔다. 선착장까지 굴러간 바퀴 자국 사이에 씨감자 한 알이 떨어져 있었다.') },
    ],
  },
  {
    title: pair('돌아올 자리', '선착장에 남은 것'),
    ask: pair('다들 나갈 채비를 하는데 그 애만 문지방에 앉아 있어. 널 기다린대.', '배는 다 건넜어요. 그런데 그 애가 씨감자 하나를 꼭 돌려달래요.'),
    choices: [
      { id: 'whole', label: '피해 없이 한 전투 승리', test: (_, s, won) => won && s.damageTaken === 0,
        answer: pair('멀쩡한 얼굴을 보여 줄게', '흠집 하나 없이 보낼게'),
        letter: pair('멀쩡한 네 얼굴을 본 아이가 처음으로 투정을 부렸다. “늦었잖아.” 연이 웃음을 터뜨렸다.', '상처 하나 없는 씨감자에 하얀 싹이 돋았다. 아이는 선착장 옆에 밭을 일구겠다고 했다.') },
      { id: 'ember', label: '2막 보스 격파', test: (r, _, won) => won && r.index === 6,
        answer: pair('밤길을 밝혀 줄게', '얼어붙은 밭을 녹이자'),
        letter: pair('가마의 불씨가 길을 밝힌 밤. 아이는 제 등을 문밖에 걸었다. 이번에는 네가 길을 잃지 말라고.', '가마에서 가져온 온기가 언 땅을 풀었다. 선착장 밭에서 자란 첫 감자는 뱃삯으로 남겨 두었다.') },
    ],
  },
];

export function hearthEntry(id, fighter) {
  const page = pages.find(p => p.choices.some(c => c.id === id));
  if (!page || !hasHearth(fighter)) return null;
  const c = page.choices.find(item => item.id === id);
  return { id, title: page.title[fighter], answer: c.answer[fighter], label: c.label, letter: c.letter[fighter] };
}

// See one side of each story before offering the roads not taken.
export function nextPage(kept, fighter) {
  if (!hasHearth(fighter)) return null;
  const page = pages.find(p => p.choices.every(c => !kept.includes(c.id)))
    ?? pages.find(p => p.choices.some(c => !kept.includes(c.id)));
  if (!page) return null;
  const other = page.choices.some(c => kept.includes(c.id));
  return { title: page.title[fighter], question: page.ask[fighter], other,
    choices: page.choices.filter(c => !kept.includes(c.id)).map(c => hearthEntry(c.id, fighter)) };
}

const blank = () => ({ returns: 0, kept: [], last: null });
const key = fighter => `${storagePrefix}melee:hearth:v1:${fighter}`;
const validCount = n => Number.isSafeInteger(n) && n >= 0 && n < 1e9;
function decode(value, fighter) {
  if (!validCount(value?.returns) || !Array.isArray(value.kept)) return blank();
  const kept = [...new Set(value.kept.filter(id => hearthEntry(id, fighter)))];
  const v = value.last;
  const last = v && validCount(v.index) && v.index < 10 && typeof v.won === 'boolean'
    && (v.index === 0 ? v.enemy === null : Object.hasOwn(ENEMIES, v.enemy))
    ? { index: v.index, won: v.won, enemy: v.enemy, parries: validCount(v.parries) ? v.parries : 0,
        wound: validCount(v.wound) && v.wound < 9 ? v.wound : null, bond: v.bond === true,
        delivered: kept.includes(v.delivered) ? v.delivered : null } : null;
  // Early v1 saves retained only their last opponent. Credit exactly the
  // one defeat we can verify, without assuming anything about older runs.
  const oldLoss = value.traces == null && value.returns > 0 && last && !last.won;
  const traces = oldLoss
    ? [{ enemy: last.enemy, at: value.returns, falls: 1, wound: last.wound, best: last.parries }]
    : Array.isArray(value.traces) ? value.traces.filter(t => t?.at <= value.returns) : [];
  return { returns: value.returns, kept, last, ...mergeTraces(traces), ...mergeFire(fighter, value.returns, value) };
}

const recovery = fighter => key(fighter) + ':pending';

function readSlot(fighter, pending) {
  try {
    const raw = pending ? sessionStorage.getItem(recovery(fighter)) : localStorage.getItem(key(fighter));
    return raw ? decode(JSON.parse(raw), fighter) : null;
  } catch { return null; }
}

// A late retry from another tab must not roll back a newer return or
// extinguish any lanterns. Keep the order of letters on the newer road.
function merge(fighter, a, b, writing = false) {
  if (!b) return a;
  const newer = b.returns > a.returns || (b.returns === a.returns && b.kept.length > a.kept.length);
  const [first, second] = newer ? [b, a] : [a, b];
  // Keep the newest cue order, but prefer the first persisted answer if two tabs disagree.
  const fire = mergeFire(fighter, first.returns,
    { cues: first.cues, talks: writing ? b.talks : a.talks },
    { cues: second.cues, talks: writing ? a.talks : b.talks });
  return { ...first, ...mergeTraces(first.traces, second.traces), ...fire, kept: [...new Set([...first.kept, ...second.kept])] };
}

export function pendingHearth(fighter) {
  return !!readSlot(fighter, true);
}

export function readHearth(fighter, run, live) {
  if (!hasHearth(fighter)) return blank();
  const stored = merge(fighter, readSlot(fighter, false) ?? blank(), readSlot(fighter, true));
  const memory = merge(fighter, stored, live);
  // A successful checkpoint write can precede a failed letter write.
  const promise = run?.fighter === fighter && restorePromise(run);
  if (promise && promise.at != null && !memory.kept.includes(promise.id))
    return { ...memory, kept: [...memory.kept, promise.id], last: null };
  return memory;
}

export function saveHearth(fighter, memory) {
  if (!hasHearth(fighter)) return false;
  const value = JSON.stringify(merge(fighter, memory, readHearth(fighter), true));
  try {
    localStorage.setItem(key(fighter), value);
    if (localStorage.getItem(key(fighter)) !== value) throw new Error('Return not persisted');
  } catch {
    try { sessionStorage.setItem(recovery(fighter), value); } catch { /* UI holds the unsaved letter */ }
    return false;
  }
  try { sessionStorage.removeItem(recovery(fighter)); } catch { /* storage disabled */ }
  return true;
}

export function restorePromise(run) {
  const choice = run.gatePromise;
  if (!choice || !hasHearth(run.fighter)) return undefined;
  const ready = run.index === 0 && !run.pending && !run.failed && !run.finished && hasGuard(run, choice.opening) ? { opening: choice.opening } : {};
  if (choice.id === 'pass') return { id: 'pass', ...ready };
  if (!hearthEntry(choice.id, run.fighter)) return undefined;
  const { id, at } = choice;
  const required = { passage: 0, bolt: 3, ember: 6 }[id];
  return validCount(at) && (at < run.index || (run.pending && at === run.index))
    && (required == null || at === required) ? { id, at } : { id, ...ready };
}

export function selectPromise(run, memory, id, opening) {
  if (run.index !== 0 || run.pending || run.failed || run.finished || run.gatePromise || !hasHearth(run.fighter)) return run;
  if (id !== 'pass' && !nextPage(memory.kept, run.fighter)?.choices.some(c => c.id === id)) return run;
  const ready = openingChoices(run, memory).includes(opening) ? { opening } : {};
  return { ...run, gatePromise: { id, ...ready } };
}

// Called only on the first accepted transition from a battle. A failed
// defence can still keep a promise, but a retreat cannot count as a loss.
export function settleHearth(memory, before, after, stop, battle, bond, response, voice) {
  if (!before.deck || before === after || before.pending || before.failed || before.finished || !hasHearth(before.fighter))
    return { run: after, memory };
  const promise = before.gatePromise;
  const test = pages.flatMap(p => p.choices).find(c => c.id === promise?.id)?.test;
  const earned = test && promise.at == null && !memory.kept.includes(promise.id)
    && test(before, battle?.stats ?? {}, !after.failed);
  const run = earned ? { ...after, gatePromise: { id: promise.id, at: before.index } } : after;
  const kept = earned ? [...memory.kept, promise.id] : memory.kept;
  const hit = battle?.log?.at(-1)?.shots?.findLast(s => /^[0-8]:hit/.test(s));
  const last = { index: before.index, enemy: stop.enemy ?? null, won: !!after.finished,
    wound: after.failed && hit ? Number(hit[0]) : null, parries: battle?.stats?.parries ?? 0,
    bond: !!bond, delivered: run.gatePromise?.at != null ? run.gatePromise.id : null };
  const traced = rememberEncounter(memory, last.enemy, after.failed, last.parries, last.wound);
  if (!after.failed && !after.finished) return { run, memory: earned ? { ...traced, kept, last: null } : traced };
  return { run, memory: { ...traced, ...fireEvents(traced, before, last, response, battle, voice), returns: memory.returns + 1, kept, last } };
}

export const foeName = last => ENEMIES[last?.enemy]?.name ?? WATCHTOWER_ARCHER;
const toLiv = (fighter, hero, liv) => fighter === 'liv' ? liv : hero;

export function welcome(fighter, memory, meta, companion) {
  const { last, returns } = memory;
  const say = (hero, liv) => toLiv(fighter, hero, liv);
  if (last && !last.won) {
    if (last.bond) return say('칼집에 맨 실이 아직 따뜻해. 이번엔 내가 먼저 당길게.', '세 매듭 다 그대로예요. 이번엔 제가 먼저 줄을 당길게요.');
    if (last.wound != null) {
      const spot = ZONES[last.wound].short;
      return returns % 2 ? say(`${spot} 쪽에 구멍이 났어. …옷만 그런 거지?`, `${spot}에 피가 나요. 잠깐만요. 제 소매를 찢으면 돼요.`)
        : say(`${spot} 쪽은 내가 기울게. 너, 바늘만 보면 움찔하잖아.`, `${spot} 쪽이 아프시죠? 오늘은 제가 노를 저을게요.`);
    }
    if (last.parries) return say(`네가 튕겨 낸 소리, 여기서도 들렸어. ${last.parries}번.`, `물소리 사이로 ${last.parries}번 들렸어요. 화살을 튕기는 소리요.`);
    return say('비 안 맞게 지붕을 좀 늘렸어. 발은 아직 젖어?', '돌계단에 줄을 묶어 뒀어요. 물살에 떠내려가실까 봐요.');
  }
  if (!last && memory.kept.length) {
    const prior = memory.kept.at(-1);
    if (prior === 'shelter' || prior === 'passage') return say('아까 그 애가 네 이름을 물었어.', '그 애가 노를 꼭 쥐고 내리지 않는 거예요.');
    if (prior === 'signal' || prior === 'bolt') return say('문 앞에 신발이 한 켤레 남았어. 우리, 주인 좀 찾아보자.', '씨감자를 세어 보니 꼭 하나가 비어요.');
    return say('오늘은 내가 장작을 안 넣었어. 그 애가 먼저 왔거든.', '저녁은 감자예요. 선착장에서 받은 첫 뱃삯이에요.');
  }
  if (meta.clears >= 3) return say('다시 울렸어. 지도에 없던 매듭이 하나 생겼어.', '끊어 둔 줄이 다시 묶였어요. 이번엔 누가 건넜을까요?');
  if (meta.clears === 2) return say('똑, 똑… 마지막 한 번은 네가 칠래?', '똑, 똑… 노 젓는 박자랑 같죠? 마지막은 부탁해요.');
  if (meta.clears === 1) return say('네 이름, 지도에도 써 줄래? 비가 와도 안 지워지게.', '종에 새겨진 이름, 뱃전에도 남겨 주실래요?');
  if (companion?.kept.length) return say('리브가 등 하나를 더 걸어 줬어. 네가 오는 길에도 보이게.', '검은 검사가 이 등을 놓고 갔어요. 선착장에서도 보여요?');
  return say('빗장이 열리던 소리, 아직 기억해.', '문틈으로 처음 보인 게 갈고리였어요. 손잡이는 한참 뒤에야 보였죠.');
}

export function memoryCut(cut, memory, stop, index, meta, fighter) {
  if (!cut || !hasHearth(fighter)) return cut;
  const { last, returns } = memory;
  if (stop.endOfAct) {
    const record = traceFor(memory, stop.enemy);
    const rematch = record ? !record.answered : last && !last.won && last.index === index && last.enemy === stop.enemy;
    if (rematch) {
      const answer = memory.talks?.find(t => t.id === bossCue(index) && t.at >= (record?.at ?? returns));
      // A reply from the fire is its own scene. Never answer it with a line
      // written for the first meeting.
      return { ...cut, reply: undefined, ...bossReunion(fighter, stop.act, record?.falls ?? 1, answer) };
    }
    if (meta.acts > stop.act) return { ...cut, reply: undefined, narration: [
      '수레가 뒷바퀴로 종줄을 밟는다. 지난번에 잘라 낸 자리에 새 매듭이 보인다.',
      '가마 어미가 네 빈 등잔을 힐끔 보더니 작은 불씨 하나를 등 뒤로 숨긴다.',
      '행렬장이 네 쪽으로 등잔을 돌린다. 유리에 네 손자국이 남아 있다.',
    ][stop.act] };
  } else if (stop.act && returns) {
    const letter = memory.kept.at(-1);
    const note = letter ? hearthEntry(letter, fighter).letter : toLiv(fighter,
      '지도 귀퉁이에 작은 칼이 그려져 있다. 칼집 옆엔 집으로 돌아가는 화살표 하나.',
      '지도에 물이 번진 줄 알았다. 연이 푸른 먹으로 그려 둔 뱃길이었다.');
    // Leave every line of the region intact. The letter is written in the
    // margin, and a later visit can still read why the locals shoot.
    return { ...cut, note: stop.act === 1 ? note : toLiv(fighter,
      '연의 글씨가 다리 앞에서 멈춘다. “돌아올 길도 그려 놨어.”',
      '연이 다리 아래에 빈 배를 그렸다. “지치시면 이걸 타고 오세요.”') };
  }
  return cut;
}
