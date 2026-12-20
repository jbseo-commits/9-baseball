import { shotZone } from '../engine/suggest.js';
import { ZONES } from '../engine/zones.js';
import { ORDER_LABEL } from './ego-mode.js';

// The player can see the public wind-up. Nothing here reads the hidden roll,
// identifies the voice, or changes the plan before the first real order.
export function warningFor(shot) {
  if (!shot) return '활시위가 팽팽해!';
  if (shot.ground) return '발밑을 봐!';
  if (shot.red == null && Object.values(shot.weights).filter(n => n > 0).length !== 1) return '화살이 온다!';
  return ZONES[shotZone(shot)].name + ', 조심해!';
}

export const gateVoices = {
  liv: {
    grip: '낯선 손이 갈고리를 쥐고 있다. 빗물이 차다.\n사수가 활을 당긴다. 목소리가 안 나온다.',
    heard: '방금 내 머릿속에서 소리친 게 너야?\n난 종줄만 보느라 활을 놓쳤어. 좀 도와줄래?',
    offer: '내가 활을 볼게.',
    skip: '종줄은 내가 잡을게. 사수는 네가 봐 줘.\n내가 망설이면 등을 좀 떠밀어 줘.',
    together: '그럼 난 갈고리로 저 줄을 잡을게.\n내가 또 망설이면, 그때 등을 좀 떠밀어 줘.',
    trust: '나보다 먼저 화살을 봤잖아.\n저 줄이 당겨지면 종이 울려. 내가 망설이면 재촉해 줘.',
    retry: '저 줄이 팽팽해지면 발이 안 떨어져.\n이번엔 네가 뭐라고 해 줄래?',
    question: '누가 박자를 세어 줬어?',
    memory: '내가 노를 잡으면 그 애가 셋까지 세 줬어.\n…지금도 셋을 세면 뒤를 돌아봐. 빈 배인 줄 알면서.',
  },
  hero: {
    grip: '검을 쥔 건 나인데, 손은 내 말을 듣지 않는다.\n활시위가 당겨진다. 입이 떨어지지 않는다.',
    heard: '…방금 내 머릿속에서 소리친 게 너였나?\n쪽문을 살피다 활을 놓쳤다. 계속 봐 줄 수 있겠어?',
    offer: '사수는 내가 볼게.',
    skip: '난 쪽문을 지킨다. 사수의 활을 봐 줘.\n네 말은 듣겠지만, 판단은 내가 해.',
    together: '좋아. 난 저 문에 갇힌 사람을 꺼낸다.\n위험하면 알려 줘. 따를지는 내가 정해.',
    trust: '넌 나보다 먼저 활을 봤다. 그걸로 됐어.\n저 문 안에 사람이 있다. 경고는 듣되, 판단은 내가 해.',
    retry: '저 정도는 한 장이면 돼.\n…또 할 말이 있나?',
    question: '누가 두드리는 거지?',
    memory: '두 번 두드리고, 숨을 한 번 쉬고, 다시 한 번.\n누군지 모르겠어. 그런데 내 손은 벌써 대답하고 있군.',
  },
};

// Answer the last choice, with a distinct reply if the player took back an
// earlier instruction. Calming a tendency does not guarantee an advance.
export function afterOrders(fighter, rounds) {
  const liv = fighter === 'liv';
  const { decision, order, taken } = rounds.at(-1);
  const first = rounds[0];
  let line;
  if (decision.refused) {
    if (taken) line = liv ? '겁이 나서 못 갔어. 그러다 맞았네.' : '내 고집에 한 발 내줬군. 네 경고는 들었어.';
    else if (decision.refused.reason === 'scorn') line = '들었어. 그래도 이 정도는 한 장이면 돼.';
    else line = liv ? '네 말은 들었어. 그래도 지금은 못 가.' : '지금 물러서라니. 그럴 순 없어.';
  } else if (decision.held.length) {
    if (taken) line = liv ? '네 말대로 해 봤어. 아야… 이건 놓쳤네.' : '이번엔 네 말을 따랐다. 한 발은 놓쳤지만.';
    else if (decision.held.includes('hesitate')) line = '네가 가라고 하니까, 발에 힘이 돌아왔어.';
    else if (decision.held.includes('bravado')) line = '그래. 이번엔 네 말대로 가드를 굳혔다.';
    else line = liv ? '네가 붙잡아 줘서 서두르지 않았어.' : '방금은 네 말대로 참았다.';
  } else if (order === 'free') {
    if (first.decision.refused) line = liv ? '아까는 겁이 났어. 이번엔 내게 맡겼구나.' : '처음엔 네 말을 흘려들었지. 이번엔 내게 맡겼군.';
    else if (first.order !== 'free') line = liv ? '이번엔 내게 맡겼네. 내 박자로 해 봤어.' : '이번엔 내게 맡겼군. 내 식대로 했다.';
    else line = liv ? '맡겨 줘서 고마워. 그래도 망설일 땐 날 좀 재촉해 줘.' : '아직 끄떡없어. 내게 맡기면 한 장으로 받는다.';
  } else if (decision.active.includes('hesitate')) line = '버티는 건 쉬워. 어려운 건 첫발을 떼는 거야.';
  else if (decision.active.includes('bravado')) line = '버티라고? 이 정도는 가드 한 장이면 족해.';
  else line = '‘' + ORDER_LABEL[order] + '’라… ' + (liv ? '이번엔 내가 해 볼게.' : '지금은 내 식대로 한다.');
  return line + '\n' + (liv ? '…배에서도 등 뒤로 박자를 세는 목소리가 들렸어.' : '쉿. 누가 쪽문을 두드린다.');
}
