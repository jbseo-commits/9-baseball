// The hand belongs to the fighter. The player notices the threat first.
// Keep the actual door choices, props, camera shots and the two locked orders.
import { storagePrefix } from '../storage-scope.js';
import { gateStoryScene, storyScene } from './gate-story.js';

export function egoOpening(story, fighter) {
  const base = storyScene(story, fighter);
  const liv = fighter === 'liv';
  if (story.node === 'wake') return { ...base, lines: [
    ['inner', '빗소리에 눈이 떠졌다. 내 숨은 분명 멎었는데, 처음 보는 사람의 눈으로 앞이 보인다.'],
    ...(liv ? base.lines : [['fighter', '…아직 숨이 붙어 있군. 내 검은?']]),
  ] };
  if (story.node === 'weapon') return { ...base, title: liv ? '매듭을 쥔 손' : '칼자루를 쥔 손', lines: [
    ['inner', '손을 움직여 보려 했다. 꿈쩍도 안 한다. 이 사람 마음대로만 움직인다.'],
    liv ? base.lines[0] : ['fighter', '이 흉터는 낯선데… 손은 검을 기억해.'],
    base.lines.at(-1),
  ], actions: [{ ...base.actions[0], label: '경고가 들린 쪽을 본다' }] };
  if (story.node === 'door') return { ...base,
    lines: [...base.lines, ['inner', '대답하고 싶은데 내 목소리는 안 나온다. 대신 머릿속으로 떠올려 볼까?']],
    actions: base.actions.map(choice => ({ ...choice, label: choice.id === 'water' ? '물병을 건네는 모습' : '문을 두드리는 모습' })),
  };
  if (story.node === 'answer') return { ...base, lines: [
    ['inner', story.response === 'water' ? '물병을 떠올리자 그 손이 정말로 물병을 꺼냈다. 내 생각이 닿는다!' :
      '두드리는 모습을 떠올리자 그 손이 정말로 문을 두드렸다. 내 생각이 닿는다!'],
    ...base.lines,
  ] };
  return base;
}

// Summarise only what happened. Refusal and injury are independent, and a
// newly pressed button can already be pointing at a different order.
export function gateEcho(rounds) {
  const last = rounds.at(-1);
  if (rounds.some(r => r.taken > 0)) return 'hurt';
  if (last.decision.refused) return 'refused';
  if (last.decision.held.length) return 'held';
  if (last.order === 'free') return 'trusted';
  return 'heard';
}

const answers = {
  hero: {
    hurt: '아까 맞은 데는 괜찮아. 다음 화살도 네가 먼저 봐 줘.',
    refused: '내 고집을 부렸지. 그래도 네 목소리 덕에 저 줄이 보였어.',
    held: '네가 날 붙들지 않았으면 저 줄까지 베었겠군.',
    trusted: '내게 맡겨 줘서 고맙다. 이번엔 네가 내 눈이 돼 줘.',
    heard: '네가 알려 준 덕에 봤다. 저 사수, 발목이 종줄에 묶여 있어.',
  },
  liv: {
    hurt: '조금 따갑네. 그래도 네 목소리는 놓치지 않았어.',
    refused: '들었어. 발이 안 떨어졌을 뿐이야. 한 번만 더 불러 줄래?',
    held: '네가 박자를 짚어 주니까, 떨리던 손이 멎었어.',
    trusted: '내 박자를 기다려 줬구나. 이번엔 내가 널 따라갈게.',
    heard: '네가 알려 준 덕에 봤어. 저 사수, 발목이 종줄에 묶여 있어.',
  },
};

export function egoExchange(step, story, fighter, echo) {
  const liv = fighter === 'liv';
  const water = story.response === 'water';
  switch (step) {
    case 'face':
      return { ...gateStoryScene(0, story, fighter), title: '시위가 먼저 움직였다.',
        lines: [
          ['yeon', liv ? '제가 안에서 빗장을 들게요. 그동안 사수 좀 막아 주세요!' :
            '내가 안에서 빗장을 들게. 그동안 저 사수 좀 막아 줘!'],
          ['fighter', liv ? '저 사람이 나루 일을 알지도 몰라. 해치지 말고 활만 놓게 하자.' :
            '빗장을 들면 연이 화살 앞에 드러나. 난 저 문을 지켜야 해.'],
        ], action: '사수의 화살촉을 본다' };
    case 'ankle':
      return { ...gateStoryScene(2, story, fighter), title: '발목에 감긴 종줄',
        lines: [
          ['fighter', answers[fighter][echo]],
          ['archer', '쏘고 싶어서 쏜 줄 알아? 이 줄 때문에 내가 한 발만 물러나도 종이 울려!'],
          ['yeon', liv ? '빗장 들었어요! 이제 저 줄이 안 당겨지게 걸어 주세요!' :
            '빗장 들었어! 이제 저 줄이 안 당겨지게 걸어 줘!'],
        ], action: water ? '연이 숨을 고를 때까지 기다린다' : '두 번, 쉬고 한 번을 속으로 센다' };
    case 'secured':
      return { ...gateStoryScene(3, story, fighter, true), title: '걸쇠가 무게를 받는다.',
        lines: [
          ['yeon', water ? (liv ? '물 한 모금 덕에 숨이 돌아왔어요. 지금이에요!' : '물 마시길 잘했다. 이젠 버틸 수 있어. 지금이야!') :
            (liv ? '똑, 똑… 똑. 잘 들렸어요. 꽉 잡았어요!' : '똑, 똑… 똑. 들었어. 꽉 잡았어!')],
          ['fighter', liv ? '갈고리에 걸렸어요. 발을 빼세요. 그래요, 천천히.' : '활을 내려. 줄만 벨 테니.'],
        ], action: liv ? '매듭을 풀어도 된다고 알린다' : '지금이야, 줄을 베!' };
    case 'reunion': return gateStoryScene(4, story, fighter);
    case 'map': {
      const map = gateStoryScene(5, story, fighter);
      return liv ? { ...map, lines: [['fighter', '참, 연. 내 이름은 리브야. 나루를 찾으면 같이 올게.'], ...map.lines] } : map;
    }
  }
}

const memoryKey = fighter => storagePrefix + 'melee:ego-prologue:v1:' + fighter;
export function readEgoGate(fighter, storage) {
  try {
    const record = JSON.parse((storage ?? window.localStorage).getItem(memoryKey(fighter)));
    if (['knock', 'water'].includes(record?.response) && Object.hasOwn(answers[fighter], record.echo)) return record;
  } catch { /* Unavailable storage cannot block the story. */ }
  return null;
}

export function rememberEgoGate(fighter, response, echo, storage) {
  if (!['knock', 'water'].includes(response) || !Object.hasOwn(answers[fighter] ?? {}, echo)) return;
  try {
    if (!readEgoGate(fighter, storage)) (storage ?? window.localStorage).setItem(memoryKey(fighter), JSON.stringify({ response, echo }));
  } catch { /* Do not change the manual tutorial or any run slot. */ }
}
