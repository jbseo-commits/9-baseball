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
    lines: [...base.lines, ['inner', '대답하고 싶은데 내 목소리는 안 나온다. 문을 두드리는 모습을 떠올려 볼까?']],
    actions: base.actions.map(choice => ({ ...choice, label: choice.id === 'water' ? '물병을 건네는 모습을 떠올린다' : '문을 두드리는 모습을 떠올린다' })),
  };
  if (story.node === 'answer') return { ...base, lines: [
    ['inner', story.response === 'water' ? '떠올린 대로, 이 사람 손이 물병을 건넸다. 내 생각이 닿는다!' :
      '떠올린 대로, 이 사람 손이 문을 두드렸다. 내 생각이 닿는다!'],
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
  if (last.order !== 'free') return 'held';
  return 'trusted';
}

const answers = {
  hero: {
    hurt: '아까 맞은 데는 괜찮아. 다음 화살도 네가 먼저 봐 줘.',
    refused: '내가 고집을 부렸군. 그래도 네 말은 다 들렸어.',
    held: '네가 말려 줘서 덜 다쳤다. 이번에도 부탁한다.',
    trusted: '믿고 맡겨 줘서 고맙다. 다음 화살도 봐 줘.',
    heard: '네가 알려 준 덕에 봤다. 저 사람, 발목이 줄에 묶여 있어.',
  },
  liv: {
    hurt: '조금 따갑네. 그래도 네 목소리는 놓치지 않았어.',
    refused: '들었어. 발이 안 떨어졌을 뿐이야. 한 번만 더 불러 줄래?',
    held: '네가 말을 걸어 주니까, 떨리던 손이 멎었어.',
    trusted: '나를 믿고 기다려 줬구나. 이번엔 네 말대로 해 볼게.',
    heard: '네가 알려 준 덕에 봤어. 저 사람, 발목이 줄에 묶여 있어.',
  },
};

// 네 싸움을 마친 뒤 큰 문까지 기억할 한 가지. 1장에서는 누구나 다치므로 '다쳤다'는 고르지 않는다.
export function gateMemory(rounds) {
  const own = rounds.filter(r => !r.united);
  if (own.some(r => r.decision.refused)) return 'refused';
  return own.some(r => r.order !== 'free') ? 'held' : 'trusted';
}

// 싸움 사이의 짧은 장면. 방금 실제로 일어난 일에만 답한다 (가안).
const between = {
  hero: {
    hurt: spot => `${spot}에 한 발 맞았군. 이 정도는 괜찮아.`, whole: '한 발도 안 맞았군. …네가 본 대로였어.',
    sound: '그냥 막으면 화살은 떨어진다. 제대로 튕기면, 쏜 사람한테 돌아가지.',
    gap: '쏘고 나면 다음 화살을 꺼내느라 틈이 생긴다. 그때 다가가지.',
    kin: '…너도 갇혀 있었군. 조금만 버텨.', cut: '가만히 있어. 줄만 끊을 테니.',
  },
  liv: {
    hurt: spot => `${spot}, 따끔하네. 그래도 네 목소리는 들렸어.`, whole: '안 맞았어! 나 방금, 숨도 안 쉬고 있었어.',
    sound: '그냥 막으면 화살은 툭 떨어져. 잘 튕기면, 쏜 사람한테 돌아가고!',
    gap: '쏘고 나면 다음 화살을 꺼내느라 틈이 생겨. 그때 가면 돼.',
    kin: '당신도 갇혀 있었군요. 조금만 버텨요!', cut: '가만히 계세요. 줄만 끊을게요.',
  },
};

export function egoExchange(step, story, fighter, echo, wound = null) {
  const liv = fighter === 'liv';
  const water = story.response === 'water';
  const say = between[liv ? 'liv' : 'hero'];
  const yeon = (hero, polite) => ['yeon', liv ? polite : hero];
  switch (step) {
    case 'wound':
      return { ...gateStoryScene(1, story, fighter), chapter: '첫 싸움이 끝났다', title: wound ? '한 발 맞았다' : '한 발도 안 맞았다',
        lines: [
          ['fighter', wound ? say.hurt(wound) : say.whole],
          yeon('괜찮아? 문에 붙어서 숨 좀 돌려!', '괜찮으세요? 문에 붙어서 숨 좀 돌리세요!'),
          ['fighter', say.sound],
        ], action: '다시 활 든 사람을 본다' };
    case 'gap': // 연과 전사가 말하는 장면이라 문 앞을 비춘다
      return { ...gateStoryScene(1, story, fighter), chapter: '점점 세지는 화살', title: '멀리 있으면 더 아프다',
        lines: [
          ['inner', '저 사람, 점점 오래 겨눈다. 오래 겨눈 화살은 더 아프다. 어서 다가가야 한다.'],
          water ? yeon('물 마셔! 한 모금이면 돼. 숨부터 고르고.', '물 드세요! 한 모금이면 돼요. 숨부터 고르고요.')
            : yeon('천천히 숨 쉬어! 똑, 똑… 똑. 이렇게.', '천천히 숨 쉬세요! 똑, 똑… 똑. 이렇게요.'),
          ['fighter', say.gap],
        ], action: '“지금이야, 다가가!”' };
    case 'face':
      return { ...gateStoryScene(0, story, fighter),
        lines: [['archer', '멈춰! 더 다가오면 쏜다.'], ['inner', '저 활을 지나야 줄에 닿는다. 이 사람 혼자 괜찮을까?']],
        action: '화살이 어디로 올지 본다' };
    case 'ankle':
      return { ...gateStoryScene(2, story, fighter),
        lines: [
          ['fighter', answers[fighter][echo]],
          ['archer', '오지 마! 내 발목에도 줄이 묶여 있어. 내가 한 발만 움직여도 종이 울린다고!'],
          ['fighter', say.kin],
        ], action: '저 사람도 풀어 주러 간다' };
    case 'secured':
      return { ...gateStoryScene(3, story, fighter, true),
        lines: [
          water ? yeon('물 마시니까 힘이 나! 줄은 내가 꽉 잡았어. 이제 끊어도 종이 안 울려.', '물 마시니까 힘이 나요! 줄은 제가 꽉 잡았어요. 이제 끊어도 종이 안 울려요.')
            : yeon('똑, 똑… 똑! 줄은 내가 꽉 잡았어. 이제 끊어도 종이 안 울려.', '똑, 똑… 똑! 줄은 제가 꽉 잡았어요. 이제 끊어도 종이 안 울려요.'),
          ['fighter', say.cut],
        ], action: '“지금이야, 줄을 끊어!”' };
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
