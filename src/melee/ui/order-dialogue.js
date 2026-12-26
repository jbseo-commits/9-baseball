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
    grip: '리브는 줄만 보고 있다. 화살이 어디로 올지는 나만 봤다.\n속으로라도 크게 외치면 들릴까?',
    knock: '머릿속에서 누가 외쳤어. 아까 문을 두드리게 한 것도 너야?\n난 줄을 풀러 갈게. 넌 화살을 봐 줄래?',
    water: '머릿속에서 누가 외쳤어. 아까 물병을 건네게 한 것도 너야?\n난 줄을 풀러 갈게. 넌 화살을 봐 줄래?',
    heard: '내 머릿속에서 네 목소리가 들려.\n난 줄만 보느라 놓쳤어. 넌 화살을 봐 줄래?',
    offer: '화살은 내가 볼게.',
    skip: '난 줄을 풀러 갈게. 화살은 네가 봐 줘.\n내가 겁먹고 멈추면 ‘괜찮아, 쳐’라고 해 줘.',
    together: '고마워! 그런데 나, 사실 겁이 많아.\n내가 멈춰 있으면 ‘괜찮아, 쳐’라고 해 줘.',
    trust: '나보다 먼저 화살을 봤잖아. 믿을게.\n내가 겁먹고 멈추면 ‘괜찮아, 쳐’라고 해 줘.',
    retry: '활이 나를 겨누면 발이 안 떨어져.\n이번엔 뭐라고 해 줄래?',
    question: '나루가 누구야?',
    memory: '나랑 같이 배를 타던 사람이야. 내가 노를 저으면 뒤에서 셋을 세 줬어.\n…지금도 셋을 세면 뒤를 돌아봐. 빈 배인 줄 알면서.',
  },
  hero: {
    grip: '검사는 앞만 보고 있다. 화살이 어디로 올지는 나만 봤다.\n속으로라도 크게 외치면 들릴까?',
    knock: '머릿속에서 누가 외쳤군. 아까 문을 두드리게 한 것도 너였나?\n난 앞으로 간다. 넌 화살을 봐 줄 수 있겠어?',
    water: '머릿속에서 누가 외쳤군. 아까 물병을 건네게 한 것도 너였나?\n난 앞으로 간다. 넌 화살을 봐 줄 수 있겠어?',
    heard: '…내 머릿속에서 소리친 게 너였나?\n난 앞으로 간다. 넌 화살을 봐 주겠어?',
    offer: '화살은 내가 볼게.',
    skip: '난 앞으로 간다. 넌 화살을 봐 줘.\n위험하면 ‘몸부터 지켜’라고 해. 들을지는 내가 정한다.',
    together: '저 정도 화살은 별것 아니야.\n…아니라고? 그럼 ‘몸부터 지켜’라고 해 봐.',
    trust: '나보다 먼저 화살을 봤잖아. 그거면 돼.\n위험하면 ‘몸부터 지켜’라고 해. 들을지는 내가 정하지.',
    retry: '저 정도 화살은 별것 아니야.\n…또 할 말이 있나?',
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
    red: '붉은 화살은 막아도 뚫고 들어온다. 튕겨 내야 해.',
    misled: '네 말대로 했다가 맞았다. …다시 잘 봐 줘.',
    plea: '이번 건 나도 보인다. 말하지 말고, 지켜봐.',
  },
  liv: {
    refused: '…무서워서 멈췄어. 숨 좀 고르고, 다시 불러 줄래?',
    held: '네가 부르니까 발이 떨어졌어. 또 불러 줄래?',
    alone: '혼자선 발이 안 떨어져. 불러 주면 갈 수 있을 것 같아.',
    clean: '이번엔 안 맞았어. 너도 숨 참고 있었지?',
    red: '붉은 화살은 막아도 뚫고 와. 튕겨 내야 해.',
    misled: '네 말대로 갔다가 맞았어. …이번엔 더 잘 봐 줄래?',
    plea: '이제 한 걸음 앞이야. ‘괜찮아, 쳐’라고 해 줄래?',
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
// 싸움마다 규칙 한 가지. 무엇을 누를지까지 말해 준다. 셋째 싸움은 답 대신 그 사람의 성향만 일러 준다.
export const FIGHT_CUES = {
  hero: ['화살이 많이 와요. ‘몸부터 지켜’를 눌러 주세요. 처음엔 말을 안 들을 수도 있어요. 그래도 괜찮아요.',
    '또 많이 와요. 다시 ‘몸부터 지켜’를 눌러 주세요. 한 번 다치고 나면 검사도 말을 들어요.',
    '이번엔 직접 골라 보세요. 검사는 한 대쯤 맞더라도 더 세게 치는 사람이에요.',
    '이 화살은 다 막을 수 있어요. 이럴 땐 ‘네가 정해’를 눌러 믿어 주세요.'],
  liv: ['이 화살은 다 막을 수 있어요. ‘괜찮아, 쳐’를 눌러 안심시켜 주세요.',
    '이번에도 다 막을 수 있어요. ‘괜찮아, 쳐’를 눌러 주세요. 다친 뒤라 겁이 나서 못 갈 수도 있어요. 그래도 괜찮아요.',
    '이번엔 직접 골라 보세요. 리브는 한 대만 맞아도 멈추는 사람이에요.',
    '다 막을 수 있어요. ‘괜찮아, 쳐’를 눌러 등을 밀어 주세요.'],
};
// 거부하고 맞은 뒤: 같은 단추가 화해의 말로 읽힌다
export const peaceOf = (key, before) => (key === 'free' ? '기다려 준다' : key === before ? '다시 말한다' : '말을 바꾼다');
// 1장 싸움 중의 짧은 안내. 화면 아래 한 줄만 읽어도 지금 무엇을 누를지 안다 (가안).
export function lessonCoach({ note, playing, volley, word, choose }) {
  if (note) return { refuse: { tone: 'refuse', head: '말을 안 들었어요', sub: '괜찮아요. 맞는 말이면 나중에 알아줘요' },
    obey: { tone: 'obey', head: '말을 들었어요', sub: '이제 지켜보세요' }, tell: { tone: 'tell', head: '스스로 싸워요', sub: '이제 지켜보세요' } }[note.tone] ?? note;
  if (playing || !volley) return { head: '싸우는 중', sub: '잠깐 지켜보세요' };
  return { tone: volley.kind, head: { safe: '이번엔 다 막을 수 있어요', graze: '이번엔 한 대 맞아요', heavy: '이번엔 많이 맞아요' }[volley.kind], sub: word ? `‘${word}’를 누르세요` : choose };
}
/** 싸움이 끝난 뒤 신뢰가 왜 움직였는지 한마디로. 숫자와 까닭은 '자세히'에 있다. */
export function trustLine(rounds, fighter) {
  const who = fighter === 'liv' ? '리브' : '검사', sum = rounds.reduce((n, r) => n + r.delta, 0);
  const right = rounds.filter(r => r.decision.right), good = right.filter(r => r.order === r.decision.right);
  if (sum < -0.005) return good.length ? '한 번은 맞고, 한 번은 빗나갔어요. 신뢰가 내려갔지만 다시 쌓으면 돼요.' : '이번엔 말이 빗나갔어요. 신뢰가 내려갔지만 다시 쌓으면 돼요.';
  if (sum <= 0.005) return good.length === right.length ? '맞는 말이었어요. 말을 안 듣고도 무사해서, 신뢰는 그대로예요.' : '이번엔 말이 빗나갔어요. 신뢰는 그대로예요. 화면 아래에 빛나는 말을 눌러 보세요.';
  if (good.some(r => r.decision.refused)) return `${who}가 말을 안 들었지만, 맞는 말이었어요. 그래서 신뢰가 올랐어요.`;
  return '맞는 말을 해 줘서 신뢰가 올랐어요. 신뢰가 오르면 말을 더 잘 들어요.';
}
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
    line = liv ? '네 말대로 갔다가 맞았어… 아야.' : '네 말대로 했다가 맞았군.'; // 다음 싸움의 첫마디(openers.misled)와 겹치지 않게
  } else if (heard(last)) {
    if (taken) line = liv ? '네 말대로 해 봤어. 아야… 이건 놓쳤네.' : '이번엔 네 말을 따랐다. 한 발은 놓쳤지만.';
    else if (liv && order === 'press') line = '네가 가라고 하니까, 발에 힘이 돌아왔어.';
    else if (!liv && order === 'hold') line = '그래. 이번엔 네 말대로 가드를 굳혔다.';
    else line = liv ? '네가 붙잡아 줘서 서두르지 않았어.' : '방금은 네 말대로 참았다.';
  } else if (order === 'free' && taken && decision.right && decision.right !== 'free') {
    line = liv ? '아야… 너 거기 있지? 한마디만 해 주지.' : '혼자 해 봤더니, 한 발 맞았군.'; // 혼자 두었다가 다쳤다
  } else if (order === 'free') {
    if (first.decision.refused) line = liv ? '아까는 겁이 났어. 이번엔 내게 맡겼구나.' : '처음엔 네 말을 흘려들었지. 이번엔 내게 맡겼군.';
    else if (first.order !== 'free') line = liv ? '이번엔 내게 맡겼네. 내 박자로 해 봤어.' : '이번엔 내게 맡겼군. 내 식대로 했다.';
    else line = liv ? '맡겨 줘서 고마워. 그래도 망설일 땐 날 좀 재촉해 줘.' : '아직 끄떡없어. 내게 맡기면 한 장으로 받는다.';
  }
  // The rhythm behind the door is what each of them has to ask about next.
  const signal = response === 'water' ? '연이 빈 물병을 두드려. 두 번, 쉬고 한 번.' : '연이 또 문을 두드려. 두 번, 쉬고 한 번.';
  return line + '\n' + signal + ' ' + (liv ? '…나루도 배에서 저렇게 세 줬는데.' : '…이 손도 아는 박자야.');
}
