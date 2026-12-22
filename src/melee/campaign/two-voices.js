import { ZONES } from '../engine/zones.js';
import { traceFor } from './return-traces.js';

// The hearth is shared by both modes. Only words and scars already committed
// there can cross the gate. A new order can still be refused on its own merits.
const echoes = {
  hero: {
    knock: ['두 번 쳐라. 대답은 내가.', '오늘은 안에서 열어 주지.'],
    bruise: ['성한 팔은 내가 맡지.', '그 손, 장갑 안에 아직 있다.'],
    chalk: ['오늘은 빗자루보다 높이.', '뒤꿈치 내려. 내가 받지.'],
    water: ['마개는 네가 열어라.', '물은 반씩, 기억하지?'],
  },
  liv: {
    knock: ['응, 물 밑에서도 들려.', '두 번만 쳐. 데리러 갈게.'],
    bruise: ['이번엔 셋까지 셀게.', '배 얘기, 마저 해 줄게.'],
    fare: ['돌 하나, 잘 간직하고 있어.', '앞자린 네 거야.'],
    rope: ['모래가 아직도 묻어 있네.', '이번엔 내 쪽을 묶을게.'],
  },
};

export function bondAtGate(fighter, memory, enemy) {
  if (!memory || !Object.hasOwn(echoes, fighter)) return null;
  const trace = traceFor(memory, enemy);
  const talk = memory.talks?.findLast(t => Object.hasOwn(echoes[fighter], t.id));
  return {
    fighter, trace, spot: ZONES[trace?.wound]?.short,
    trusted: !!memory.kept?.length || !!memory.traces?.some(t => t.answered),
    answer: talk && echoes[fighter][talk.id][talk.pick],
  };
}

export function roadReply(bond) {
  const { fighter, spot, trace } = bond;
  const liv = fighter === 'liv';
  if (trace.answered) return liv ? '매듭 하나 풀었어. 연이랑 그물 짤 실이 생겼네.' : '여기, 숯으로 칠한 자리. 이제 길을 그려도 되겠군.';
  if (spot) return liv ? '저번엔 ' + spot + ' 쪽이었지. 이번엔 자루를 조금 짧게 쥘게.'
    : spot + ' 쪽, 네가 봐 줘. 난 저 손을 보지.';
  return liv ? '이번에도 떨려. 그래도 지난번엔 여기까지 왔잖아.' : '한 번 겨뤄 본 손이다. 이번엔 놓치지 마.';
}

// Session only. Advance on a committed exchange, never when a tell, replay
// or paused menu is shown. A new quarrel can interrupt a reconciliation.
export function nextUnderstanding(prior, pending, next) {
  if (pending.decision.refused) return { order:pending.order, phase:'rift' };
  if (prior?.phase === 'rift' && (pending.order === 'free' || pending.decision.held.length)) {
    return { order:prior.order, phase:next.delta < 0 ? 'hurt' : 'mended' };
  }
  return prior;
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
    if (understanding?.phase === 'rift') return liv ? '이제 알겠어. 날 재촉한 게 아니구나.' : '막아선 게 아니라, 알려 준 거군.';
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
  if (understanding?.phase === 'mended') return liv ? '기다려 줘서 고마워. 자, 같이 가자.' : '손 치우란 말, 취소하지. 다음에도 부탁한다.';
  if (trace && !trace.answered) return liv ? '돌아갈 땐 여길 같이 건너자.' : '숯점을 지울 날이 오는군.';
  return answer ?? null;
}

export function guardedScar(bond, events) {
  return !!bond?.spot && events.some(e => e.type === 'shot' && e.zone === bond.trace.wound
    && !e.playerDamage && !e.pierceGuard && (e.kind === 'guard' || e.kind === 'parry'));
}
