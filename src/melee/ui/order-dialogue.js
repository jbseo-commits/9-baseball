import { shotZone } from '../engine/suggest.js';
import { ZONES } from '../engine/zones.js';
import { EGO_LINES } from './ego-mode.js';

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
    grip: '리브는 종줄만 보고 있다. 사수가 어디를 겨누는지는 나만 봤다.\n속으로라도 크게 외치면 들릴까?',
    knock: '머릿속에서 누가 외쳤어. 아까 문을 두드리게 한 것도 너야?\n난 종줄을 잡을게. 넌 사수를 봐 줄래?',
    water: '머릿속에서 누가 외쳤어. 아까 물병을 꺼내게 한 것도 너야?\n난 종줄을 잡을게. 넌 사수를 봐 줄래?',
    heard: '내 머릿속에서 네 목소리가 들려.\n난 종줄만 보느라 놓쳤어. 사수 좀 봐 줄래?',
    offer: '내가 활을 볼게.',
    skip: '종줄은 내가 잡을게. 사수는 네가 봐 줘.\n내가 겁먹고 멈추면 ‘괜찮아, 쳐’라고 해 줘.',
    together: '저 종이 또 울리면 문 안의 사람들이 굳어. 서둘러야 해.\n그런데 나, 겁이 많아. 멈춰 있으면 ‘괜찮아, 쳐’라고 해 줘.',
    trust: '나보다 먼저 화살을 봤잖아. 믿을게.\n내가 겁먹고 멈추면 ‘괜찮아, 쳐’라고 해 줘.',
    retry: '사수가 나를 겨누면 발이 안 떨어져.\n이번엔 뭐라고 해 줄래?',
    question: '나루가 누구야?',
    memory: '나랑 같이 배를 타던 사람이야. 내가 노를 저으면 뒤에서 셋을 세 줬어.\n…지금도 셋을 세면 뒤를 돌아봐. 빈 배인 줄 알면서.',
  },
  hero: {
    grip: '검사는 쪽문만 보고 있다. 사수가 어디를 겨누는지는 나만 봤다.\n속으로라도 크게 외치면 들릴까?',
    knock: '머릿속에서 누가 외쳤군. 아까 문을 두드리게 한 것도 너였나?\n난 쪽문을 지킨다. 넌 저 활을 봐 줄 수 있겠어?',
    water: '머릿속에서 누가 외쳤군. 아까 물병을 꺼내게 한 것도 너였나?\n난 쪽문을 지킨다. 넌 저 활을 봐 줄 수 있겠어?',
    heard: '…내 머릿속에서 소리친 게 너였나?\n난 쪽문을 지켜야 해. 넌 저 활을 봐 주겠어?',
    offer: '사수는 내가 볼게.',
    skip: '난 쪽문을 지킨다. 넌 저 활을 봐 줘.\n내가 방심하면 ‘몸부터 지켜’라고 해. 들을지는 내가 정한다.',
    together: '저 정도 화살은 가드 한 장이면 막아.\n…아니라고? 그럼 ‘몸부터 지켜’라고 해 봐.',
    trust: '나보다 먼저 활을 봤잖아. 그거면 돼.\n내가 방심하면 ‘몸부터 지켜’라고 해. 들을지는 내가 판단하지.',
    retry: '저 정도는 한 장이면 돼.\n…또 할 말이 있나?',
    question: '그 박자, 어떻게 알았어?',
    memory: '나도 몰라. 연을 만나기 전부터 이 손이 알고 있었어.\n두 번 두드리고, 쉬고, 한 번. …누구한테 하던 대답이었지?',
  },
};

// 둘째 싸움부터 전사가 먼저 말을 건다. 앞 싸움에서 실제로 일어난 일에만 답한다 (가안).
// 앞이 거부하고 맞은 싸움이었다면 세 지시가 곧 화해의 말이 된다: 기다리기, 말 바꾸기, 다시 말하기.
const openers = {
  hero: {
    refused: '…아까 뭐라고 했지? 다시 말해 봐.',
    held: '네 말이 들렸다. 이번엔 막기만 하지 않고 돌려보내 보지.',
    alone: '내 식대로 하다 맞았군. 할 말이 있으면 해.',
    clean: '잘 봤지? 그래도 네 눈이 있으니 낫군.',
    red: '붉은 촉은 가드를 뚫는다. 첫발을 튕겨야 해.',
    misled: '네 말대로 했다가 맞았다. …다시 잘 봐 줘.',
    plea: '이번 건 나도 보인다. 말하지 말고, 지켜봐.',
  },
  liv: {
    refused: '…무서워서 멈췄어. 숨 좀 고르고, 다시 불러 줄래?',
    held: '네가 부르니까 발이 떨어졌어. 또 불러 줄래?',
    alone: '혼자선 발이 안 떨어져. 불러 주면 갈 수 있을 것 같아.',
    clean: '이번엔 안 맞았어. 너도 숨 참고 있었지?',
    red: '붉은 촉은 뚫고 와. 튕겨 내고 다음 발도 막자.',
    misled: '네 말대로 갔다가 맞았어. …이번엔 더 잘 봐 줄래?',
    plea: '매듭이 코앞이야. ‘괜찮아, 쳐’라고 해 줄래?',
  },
};
const heard = r => r.order !== 'free' && !r.decision.refused;
const misled = r => heard(r) && r.taken > 0 && r.decision.right && r.order !== r.decision.right;
export function lastFight(rounds) {
  const last = rounds.filter(r => r.fight === rounds.at(-1)?.fight);
  if (last.some(misled)) return 'misled';
  if (last.some(r => r.decision.refused)) return 'refused';
  if (last.some(heard)) return 'held';
  return last.some(r => r.taken > 0) ? 'alone' : 'clean';
}
export function fightOpener(fighter, fight, rounds) {
  const say = openers[fighter === 'liv' ? 'liv' : 'hero'], last = lastFight(rounds);
  if (fight === 3) return say.plea;
  if (fight === 2) return last === 'refused' || last === 'misled' ? say[last] + '\n' + say.red : say.red;
  return say[last];
}
// 싸움마다 규칙 한 가지. 셋째 싸움은 답 대신 그 사람의 성향만 일러 준다.
export const FIGHT_CUES = {
  hero: ['공격은 나만 보여요. 검사는 첫 발밖에 못 봐요. 크게 맞을 땐 ‘몸부터 지켜’라고 붙잡아 주세요.',
    '또 크게 와요. 다치고 나면 검사도 말을 들어요. 버티면 치지 않고 막기만 해요.',
    '이번엔 직접 골라 보세요. 검사는 한 대쯤은 맞고 더 크게 치는 사람이에요.',
    '뻔한 공격이에요. 이럴 땐 ‘네가 정해’라고 믿어 주세요. 전용기로 틈을 열고, 다음 턴엔 일섬을 써요.'],
  liv: ['공격은 나만 보여요. 다 막을 수 있으니 ‘괜찮아, 쳐’라고 안심시켜 주세요. 다음 턴에 공격이 바뀌면 말도 바꿔요.',
    '다 막을 수 있는 공격이에요. 그런데 다친 리브는 겁이 나서 못 갈지도 몰라요.',
    '이번엔 직접 골라 보세요. 리브는 한 대만 맞아도 멈추는 사람이에요.',
    '다 막을 수 있어요. 등을 밀면 전용기로 틈을 열고, 다음 턴엔 일섬을 써요.'],
};
// 거부하고 맞은 뒤: 같은 단추가 화해의 말로 읽힌다
export const peaceOf = (key, before) => (key === 'free' ? '기다려 준다' : key === before ? '다시 말한다' : '말을 바꾼다');
/** 한 합의 합일 뒤 첫마디. 두 줄 모두 합일 전투에서 이미 쓰던 말이다. */
export const unionLine = fighter => (fighter === 'liv' ? '내가 숨을 들이쉬자 네가 내쉬었어. 딱 한 번, 같이.' : '어느 쪽 손이 먼저 움직였지? …나도 모르겠군.');

// Answer the last choice, with a distinct reply if the player took back an
// earlier instruction. Calming a tendency does not guarantee an advance.
export function afterOrders(fighter, rounds, response) {
  const liv = fighter === 'liv';
  const last = rounds.at(-1), { decision, order, taken, united } = last;
  const first = rounds[0];
  let line;
  if (united) line = unionLine(fighter);
  else if (decision.refused && decision.right && order !== decision.right) line = EGO_LINES[liv ? 'liv' : 'hero'].better;
  else if (decision.refused) {
    if (taken) line = liv ? '겁이 나서 못 갔어. 그러다 맞았네.' : '고집부리다 한 발 맞았군. 네 말을 들을 걸 그랬나.';
    else if (decision.refused.reason === 'scorn') line = '들었어. 그래도 이 정도는 한 장이면 돼.';
    else line = liv ? '네 말은 들었어. 그래도 지금은 못 가.' : '지금 물러서라니. 그럴 순 없어.';
  } else if (misled(last)) {
    line = openers[liv ? 'liv' : 'hero'].misled;
  } else if (heard(last)) {
    if (taken) line = liv ? '네 말대로 해 봤어. 아야… 이건 놓쳤네.' : '이번엔 네 말을 따랐다. 한 발은 놓쳤지만.';
    else if (liv && order === 'press') line = '네가 가라고 하니까, 발에 힘이 돌아왔어.';
    else if (!liv && order === 'hold') line = '그래. 이번엔 네 말대로 가드를 굳혔다.';
    else line = liv ? '네가 붙잡아 줘서 서두르지 않았어.' : '방금은 네 말대로 참았다.';
  } else if (order === 'free' && taken && decision.right && decision.right !== 'free') {
    line = openers[liv ? 'liv' : 'hero'].alone; // 혼자 두었다가 다쳤다
  } else if (order === 'free') {
    if (first.decision.refused) line = liv ? '아까는 겁이 났어. 이번엔 내게 맡겼구나.' : '처음엔 네 말을 흘려들었지. 이번엔 내게 맡겼군.';
    else if (first.order !== 'free') line = liv ? '이번엔 내게 맡겼네. 내 박자로 해 봤어.' : '이번엔 내게 맡겼군. 내 식대로 했다.';
    else line = liv ? '맡겨 줘서 고마워. 그래도 망설일 땐 날 좀 재촉해 줘.' : '아직 끄떡없어. 내게 맡기면 한 장으로 받는다.';
  }
  // The rhythm behind the door is what each of them has to ask about next.
  const signal = response === 'water' ? '연이 빈 물병을 두드려. 두 번, 쉬고 한 번.' : '연이 또 문을 두드려. 두 번, 쉬고 한 번.';
  return line + '\n' + signal + ' ' + (liv ? '…나루도 배에서 저렇게 세 줬는데.' : '…이 손도 아는 박자야.');
}
