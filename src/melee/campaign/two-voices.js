import { EGO_ORDERS, EGO_PERSONAS, TENDENCIES, egoRefusal } from '../engine/ego.js';
import { ZONES } from '../engine/zones.js';
import { traceFor } from './return-traces.js';

// The hearth is shared by both modes. Only words and scars already committed
// there can cross the gate. A new order can still be refused on its own merits.
const echoes = {
  hero: {
    rebuff: ['손바닥이 위로 가게. 그래, 그거다.', '두 번, 잊지 않았다.'],
    mend: ['왼손은 비워 뒀다.', '네 눈에 맡기지.'],
    concord: ['빈 박자는 네 몫이다.', '내가 먼저 세지. 하나.'],
    looseEnd: ['그 애한테 닿을 만큼 길게.', '칼집을 당겨. 들린다.'],
    needle: ['네가 찍은 점이 보인다.', '이번엔 옆을 찔러 보지.'],
    knock: ['두 번 쳐라. 대답은 내가.', '오늘은 안에서 열어 주지.'],
    bruise: ['성한 팔은 내가 맡지.', '그 손, 장갑 안에 아직 있다.'],
    chalk: ['오늘은 빗자루보다 높이.', '뒤꿈치 내려. 내가 받지.'],
    water: ['마개는 네가 열어라.', '물은 반씩, 기억하지?'],
  },
  liv: {
    rebuff: ['손등에 한 번. 알았어.', '조금만 더 기다려 줘.'],
    mend: ['같이 숨 쉬는 거, 좋다.', '발소리로도 널 알아.'],
    concord: ['내가 부르면 대답해 줘.', '응, 이번엔 네가 먼저.'],
    bramble: ['가시 사이로 길이 보여.', '손바닥은 이제 괜찮아.'],
    latch: ['내가 걸면, 네가 당겨.', '그 고리 아직도 따뜻해.'],
    knock: ['응, 물 밑에서도 들려.', '두 번만 쳐. 데리러 갈게.'],
    bruise: ['이번엔 셋까지 셀게.', '배 얘기, 마저 해 줄게.'],
    fare: ['돌 하나, 잘 간직하고 있어.', '앞자린 네 거야.'],
    rope: ['모래가 아직도 묻어 있네.', '이번엔 내 쪽을 묶을게.'],
  },
};

export function bondAtGate(fighter, memory, enemy, path, index = 0) {
  if (!memory || !Object.hasOwn(echoes, fighter)) return null;
  const trace = traceFor(memory, enemy);
  const talk = memory.talks?.findLast(t => Object.hasOwn(echoes[fighter], t.id));
  return {
    fighter, trace, path, index, spot: ZONES[trace?.wound]?.short,
    heard: memory.talks?.some(t => t.id === 'mend' || t.id === 'concord') ?? false,
    trusted: !!memory.kept?.length || !!memory.traces?.some(t => t.answered),
    answer: talk && echoes[fighter][talk.id][talk.pick],
  };
}

// She can ask for help against a habit she can actually resist. No change
// to the planner, trust value or auto-play when the player lets it pass.
export function askForHelp(bond, relationship, battle, active, order, trust) {
  if (!bond || relationship?.phase === 'rift' || relationship?.phase === 'hurt') return null;
  if (relationship?.phase !== 'mended' && !bond.heard && !bond.path?.united &&
      !['wait', 'change', 'insist'].includes(bond.path?.answer)) return null;
  if (battle.encounter?.tier !== 'boss' && battle.player.hp * 2 > battle.player.maxHp) return null;
  const liv = bond.fighter === 'liv';
  for (const habit of active) {
    if (!EGO_PERSONAS[bond.fighter]?.includes(habit) || !TENDENCIES[habit].when(battle)) continue;
    const key = Object.keys(EGO_ORDERS).find(k => EGO_ORDERS[k] === TENDENCIES[habit].kind);
    if (key === order || egoRefusal(battle, bond.fighter, key, trust)) continue;
    const line = key === 'guard' ? '내가 또 얕봤군. 굳혀, 한마디만.'
      : key === 'press' ? '나 또 멈췄어. 몰아쳐, 해 줄래?'
      : liv ? '나 좀 붙잡아 줘. 버텨, 하고.' : '내가 앞서면 버텨, 하고 불러.';
    return { key, line };
  }
  return null;
}

export function roadReply(bond) {
  const { fighter, spot, trace } = bond;
  const liv = fighter === 'liv';
  if (trace.answered) return liv ? '매듭 하나 풀었어. 연이랑 그물 짤 실이 생겼네.' : '여기, 숯으로 칠한 자리. 이제 길을 그려도 되겠군.';
  if (spot) return liv ? '저번엔 ' + spot + ' 쪽이었지. 이번엔 자루를 조금 짧게 쥘게.'
    : spot + ' 쪽, 네가 봐 줘. 난 저 손을 보지.';
  return liv ? '이번에도 떨려. 그래도 지난번엔 여기까지 왔잖아.' : '한 번 겨뤄 본 손이다. 이번엔 놓치지 마.';
}

// The latest unresolved refusal can cross a checkpoint. Do not infer assent
// from an ordinary turn in which the order had nothing to suppress.
export function nextUnderstanding(prior, pending, next) {
  if (pending.decision.refused) return { order:pending.order, phase:'rift' };
  if (prior?.phase !== 'rift' || pending.given === false) return prior;
  const reply = pending.order === 'free' ? 'wait' : prior.order !== pending.order ? 'change'
    : pending.decision.held.length ? 'insist' : null;
  if (!reply) return prior;
  return { order:prior.order, reply, phase:next.delta < 0 ? 'hurt' : 'mended' };
}

// Only an accepted battle result carries these memories into the next battle.
// No sync, cards, RNG or combat power are carried forward.
export function rememberRoad(prior, exchange, battle, ego) {
  const recent = exchange?.understanding;
  const key = recent?.phase === 'rift' ? 'rift' : recent?.phase === 'hurt' ? 'hurt' : recent?.reply;
  const united = !!exchange?.united;
  const count = value => Number.isInteger(value) && value > 0 ? Math.min(2, value) : 0;
  const refusals = ego ? Math.min(2, count(prior?.refusals) + count(exchange?.refusals)) : 0;
  return {
    mode:ego ? 'ego' : 'deck', united:united || !!prior?.united, lastUnited:united,
    answer:key ?? prior?.answer, order:recent?.order ?? prior?.order,
    ...(refusals ? { refusals } : {}),
    ...(ego && (prior?.reconciled || recent?.phase === 'mended') ? { reconciled:true } : {}),
    guarded:!!exchange?.scar || !!prior?.guarded,
    parries:(Number(prior?.parries) || 0) + battle.stats.parries,
    guards:(Number(prior?.guards) || 0) + battle.stats.guards,
  };
}

export function closingVoice(fighter, path, clears = 3) {
  if (!path || !['hero','liv'].includes(fighter)) return null;
  const pair = (sword, hook) => fighter === 'liv' ? hook : sword;
  const deck = path.mode === 'deck';
  if (clears === 1) return deck
    ? pair('내 이름을 쓴 놈이 누군지, 다음엔 꼭 보겠다.', '인주가 아직 젖어 있었어. 나루야, 멀리 못 갔지?')
    : pair('내 이름, 너도 봤지? 나 혼자 본 게 아니지?', '너도 봤지? 나루가 내게 맡긴 인장하고 똑같았어.');
  if (clears === 2) return deck
    ? pair('두 번, 쉬고 한 번. 다음엔 내 칼자루로 답하겠다.', '두 번, 쉬고 한 번. 이번엔 내가 먼저 두드려 볼까?')
    : pair('다음엔 네가 박자를 세어 줘. 두드리는 건 내가 하지.', '다음엔 종보다 먼저 신호를 줘. 방금 들은 그 박자로.');
  if (clears > 3) return deck
    ? pair('연, 줄을 이은 곳부터 짚어 봐. 누군가 거기까지 걸어왔어.', '연, 매듭은 내가 볼게. 넌 배가 닿을 곳을 짚어 줄래?')
    : pair('내가 줄을 따라갈 테니, 넌 뒤를 봐 줘.', '또 긴 뱃길이야. 가끔은 아무 얘기나 해 줘.');
  if (deck) {
    if (path.guarded) return pair('아팠던 자릴 감싸고 여기까지 왔군. 이제 손을 펴도 되겠지.', '다친 델 또 맞을까 봐 잔뜩 웅크렸어. 이제야 숨이 쉬어져.');
    if (path.parries > path.guards) return pair('화살을 돌려보내던 손으로 종한테도 답을 했군.', '내가 돌려준 건 화살뿐이었는데… 이번엔 대답이 왔어.');
    return pair('늘 다음 화살을 기다렸는데… 이렇게 조용할 줄은.', '이제 저 소리가 들려. 물이 뱃전에 닿는 소리.');
  }
  if (path.lastUnited) return pair('방금 검을 쥔 손에 힘이 두 번 들어갔다. …너도 두드린 거지?', '너랑 나, 마지막 한 번은 정말 딱 맞았다. 그렇지?');
  switch (path.answer) {
    case 'rift': return pair('아직 네 말대로는 못 하겠다. …그래도 가지 마.', '아까는 발이 안 떨어졌어. 그래도 여기까지 같이 왔네.');
    case 'hurt': return pair('그때는 아팠다. 너한테도 아팠을까?', '아까 다쳤을 때, 너도 같이 숨을 삼켰지?');
    case 'wait': return pair('기다려 줬군. 내 손으로 두드릴 때까지.', '내가 먼저 움직일 때까지 기다려 줬구나.');
    case 'change': return pair('내가 고집을 피웠을 때, 네가 먼저 한발 물러났지. 고맙다.', '내가 머뭇거리니까 다른 길을 불러 줬지. 기억해.');
    case 'insist': return pair('끝까지 같은 말을 하더군. 덕분에 길을 잃지 않았다.', '물소리보다 네 목소리가 더 질기더라. 몇 번이고 들렸어.');
    default: return pair('이렇게 조용해지면 네 목소리도 끊길까 봐 겁이 났다.', '다 조용해졌네. 너는… 아직 들려?');
  }
}

export function lastAccord(fighter, events) {
  const shot = events.findLast(e => e.type === 'shot' && e.kind === 'parry');
  const spot = ZONES[shot?.zone]?.short;
  return { call:spot ? spot + '!' : '지금!', reply:fighter === 'liv' ? '응, 같이!' : '같이 간다.',
    shot:shot?.index ?? 0 };
}

export function bondSpeech(bond, key, order, understanding) {
  if (!bond) return null;
  const { fighter, trace, spot, trusted, answer } = bond;
  const liv = fighter === 'liv';
  const unresolved = trace && !trace.answered;
  if (key === 'leaveRoom' && understanding?.phase === 'rift' && order === 'free') {
    return liv ? '…내가 고를 때까지 기다려 줄래?' : '물러난 건가. …내게 맡기려고?';
  }
  if (key === 'obey') {
    if (understanding?.phase === 'rift') {
      if (understanding.order === order) return liv ? '또 그 말이네. …한 번만 더 말해 줘.' : '또 같은 소리군. …그래, 들었다.';
      return liv ? '그쪽이라면 갈 수 있어.' : '좋아. 이번엔 그쪽으로 간다.';
    }
    if (bond.path?.lastUnited) return liv ? '저번처럼 발을 맞춰 줘.' : '그때의 박자다. 기억하나?';
    if (answer) return answer;
    if (unresolved && spot) return spot + ' 쪽, ' + (liv ? '나도 기억해.' : '네 눈을 믿지.');
    if (trusted) return liv ? '네가 세어 줘. 그 박자에 갈게.' : '네가 짚는 곳에 칼을 두지.';
  }
  if (key === 'slap' || key === 'homeward') {
    if (unresolved && trace.falls > 1) return liv ? '또 못 돌아가면…?' : '또 그 꼴을 보라고?';
    if (trusted) return liv ? '너까지 잃긴 싫어.' : '넌 다치지 마.';
    if (unresolved) return liv ? '그날도 서둘렀어.' : '그날을 잊었나.';
  }
  if (key === 'unite' && (trusted || understanding)) return liv ? '이제 발소리가 하나야.' : '이번엔 내가 네 손을 잡았다.';
  return null;
}

export function afterFight(bond, won, understanding, scar) {
  if (!bond) return null;
  const { fighter, trace, spot, answer } = bond;
  const liv = fighter === 'liv';
  if (!won) {
    if (understanding?.phase === 'rift') return liv ? '화난 게 아냐. 또 혼자 남을까 봐…' : '손을 뿌리친 건 나다. 네 탓이 아냐.';
    if (trace?.falls) return liv ? '손 줘 봐. 오늘은 내가 널 데려갈게.' : '눈 감아. 이번엔 내가 불침번이다.';
    return liv ? '너도 아팠어? …내 쪽으로 기대.' : '…내 숨은 돌아왔다. 너는?';
  }
  if (scar && spot) return liv ? spot + ' 쪽으로 또 왔어. 이번엔 들렸어, 네가 부르는 소리.' : spot + ' 쪽, 이번엔 받아 냈다. 네 덕이다.';
  if (understanding?.phase === 'hurt') return liv ? '맞긴 했지만, 네 말은 들었어.' : '늦었군. 다음엔 한 호흡 먼저.';
  if (understanding?.phase === 'rift') return liv ? '아직은 무서워. 여기서 잠깐만…' : '이겼다고 아까 네 말에 동의한 건 아니다.';
  if (understanding?.phase === 'mended') {
    const replies = liv ? {
      wait:['기다려 줬지. 그래서 발이 떨어졌어.', '숨을 고를 틈이 있었어. 고마워.', '이번엔 내가 먼저 걸었네.'],
      insist:['두 번째엔 들렸어. 나더러 혼자 가라는 게 아니었구나.', '같은 소리가 들리니까 발밑이 좀 덜 흔들렸어.', '알았어, 알았어. 이제 안 잊어.'],
      change:['그렇게 다시 말해 주면 나도 갈 수 있어.', '나 때문에 길을 바꿨구나.', '돌아가도 닿을 수 있었네.'],
    } : {
      wait:['네가 손을 거둬 줘서 칼이 닿았다.', '재촉하지 않는군. 마음에 들어.', '내가 먼저 손을 내밀 줄은 몰랐지?'],
      insist:['그래, 두 번 말한 보람은 있군.', '또 버티라고? …내가 먼저 뛰어들까 봐 그랬나.', '고집은 나 못지않군. 덕분에 살았다.'],
      change:['내가 못 본 틈을 짚었군.', '손 치우란 말, 취소하지.', '아까 바꿔 부른 쪽. 거기가 맞았다.'],
    };
    return replies[understanding.reply]?.[bond.index % 3] ?? null;
  }
  if (trace && !trace.answered) return liv ? '돌아갈 땐 여길 같이 건너자.' : '숯점을 지울 날이 오는군.';
  return answer ?? null;
}

export function guardedScar(bond, events) {
  return !!bond?.spot && events.some(e => e.type === 'shot' && e.zone === bond.trace.wound
    && !e.playerDamage && !e.pierceGuard && (e.kind === 'guard' || e.kind === 'parry'));
}
