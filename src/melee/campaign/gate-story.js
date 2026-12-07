// Local, replayable narrative state. It never writes expedition or tutorial completion saves.
import { fighterFor } from '../engine/fighters.js';

export const STORY_START = Object.freeze({ node: 'wake', discoveries: [], response: null });
const edge = (id, label, next, note) => ({ id, label, next, note });
const line = (text, speaker = 'narration') => [speaker, text];

const WEAPON_MEMORY = {
  hero: '손바닥에 처음 보는 굳은살이 있다. 곁에 떨어진 장검을 보자, 손가락이 먼저 자루를 찾는다.',
  karna: '손등의 흉터가 낯설다. 젖은 돌 위의 도끼는 두 손으로 들어야 할 만큼 큰데, 몸은 그 무게를 알고 있다.',
  sera: '팔에 방패 끈의 자국이 깊다. 짧은 검보다 먼저 방패를 당기는 버릇. 내 기억에는 없는 움직임이다.',
  ines: '손목 안쪽에 낯선 흉터가 있다. 단검 하나를 집자 빈손이 저절로 두 번째 단검을 찾는다.',
  liv: '낯선 굳은살 위로 빗물이 흐른다. 긴 장병기를 짚고 일어나자, 발이 익숙한 간격으로 벌어진다.',
};

export function storyScene(state, fighterId = 'hero') {
  const fighter = fighterFor(fighterId);
  const objectParticle = (fighter.weapon.charCodeAt(fighter.weapon.length - 1) - 0xAC00) % 28 ? '을' : '를';
  const scenes = {
    wake: {
      chapter: '이름 없는 밤', title: '숨이\n돌아왔다.', mood: 'wake', focus: 'ground',
      sound: '빗소리. 가까운 곳에서, 다시 뛰는 심장.',
      lines: [line('마지막으로 기억하는 것은 숨이 멎던 순간이다.'), line('지금은 차가운 물이 입술 사이로 들어온다. 누군가의 손이 돌바닥을 짚고 있다. 내 손이다.')],
      actions: [edge('breathe', '숨을 들이쉰다', 'weapon')],
    },
    weapon: {
      chapter: '이름 없는 밤', title: '이 몸은\n기억하고 있다.', mood: 'weapon', focus: 'fighter',
      sound: '젖은 옷감. 돌바닥에서 떨어지는 쇠의 무게.',
      lines: [line(WEAPON_MEMORY[fighter.id]), line('내가 누구였는지는 떠오르지 않는다. 이대로 누워 있으면 안 된다는 것만 안다.')],
      actions: [edge('take', `${fighter.weapon}${objectParticle} 쥔다`, 'courtyard', '손끝의 감각을 따라 일어난다')],
    },
    courtyard: {
      chapter: '낯선 세계의 높이', title: '사람이 서 있던\n높이에만.', mood: 'search', focus: 'gate',
      sound: '바람에 구르는 화살대. 문 너머에서 기침 한 번.',
      lines: [line('뜰에는 부러진 화살이 가득하다. 벽에 남은 흰 선 아래로는 발자국이 길게 이어진다.'), line('문 안에서 기침이 들린다. 곧바로 누군가 입을 틀어막는 소리.')],
      actions: [edge('arrows', '부러진 화살을 살핀다', 'arrows', '왜 칼자국은 하나도 없을까'), edge('marks', '벽의 흰 선을 따라간다', 'marks', '발자국들이 유난히 낮다'), edge('door', '기침 소리 쪽으로 간다', 'door')],
    },
    arrows: {
      chapter: '낯선 세계의 높이', title: '싸움은\n멀리서 끝났다.', mood: 'search', focus: 'ground',
      sound: '손끝에서 부서지는 화살깃.',
      lines: [line('빗물 속에서 화살 하나를 뒤집는다. 촉에는 이름 대신 거리가 새겨져 있다. 스무 걸음. 서른 걸음.'), line('벽에는 화살과 탄흔, 타 버린 원형 자국이 겹친다. 무기가 서로 부딪친 흔적은 없다.')],
      actions: [edge('listen', '문 안의 숨소리를 따라간다', 'door'), edge('look-back', '흰 선도 살펴본다', 'marks')],
    },
    marks: {
      chapter: '낯선 세계의 높이', title: '여기서는\n몸을 낮춰 산다.', mood: 'search', focus: 'wall',
      sound: '옷이 돌에 쓸리는 소리. 멀리서 당겨지는 활시위.',
      lines: [line('흰 선 옆에 작은 글씨가 남아 있다. 「장날에도 고개를 들지 마시오.」 그 아래에는 아이 키만 한 손자국들이 줄지어 있다.'), line('누군가는 물건을 사고, 짐을 나르고, 집에 돌아가면서도 사격 높이 아래로 몸을 숙여야 했다.')],
      actions: [edge('listen', '기침한 사람에게 다가간다', 'door'), ...(!state.discoveries.includes('arrows') ? [edge('look-arrows', '화살의 각인도 살핀다', 'arrows')] : [])],
    },
    door: {
      chapter: '문 하나의 거리', title: '아직\n누군가 있다.', mood: 'door', focus: 'door',
      sound: '똑, 똑. 잠시 뒤, 한 번 더.',
      lines: [line('문틈에 손가락이 걸린다. 바로 옆에는 빗물을 받아 둔 작은 물병. 안쪽 손은 거기까지 닿지 않는다.'), line('거기… 사람 있어?', 'voice')],
      actions: [edge('knock', '같은 박자로 두드린다', 'answer', '말없이, 혼자가 아니라고 답한다'), edge('water', '물병을 문틈으로 밀어 준다', 'answer', '먼저 목을 축일 수 있도록')],
    },
    answer: {
      chapter: '문 하나의 거리', title: state.response === 'water' ? '손이\n물병을 받는다.' : '두드림이\n돌아온다.', mood: 'answer', focus: 'door',
      sound: state.response === 'water' ? '작게 삼키는 소리. 기침이 멎는다.' : '같은 박자. 이번에는 조금 또렷하게.',
      lines: state.response === 'water'
        ? [line('병이 문 안으로 사라진다. 물을 삼키는 동안, 두 사람 모두 아무 말도 하지 않는다.'), line('고마워. 나는 연이야. …그런데 문은 당기지 마.', 'yeon')]
        : [line('안쪽 손가락이 멈춘다. 잠시 뒤 같은 박자가 돌아온다.'), line('들었어. 나는 연이야. 거기 있어 줘. …문은 당기지 말고.', 'yeon')],
      actions: [edge('latch', '문을 묶은 것을 살핀다', 'warning')],
    },
    warning: {
      chapter: '문 하나의 거리', title: '문은\n종에 묶여 있었다.', mood: 'warning', focus: 'archer',
      sound: '시위가 풀린다. 문짝에 박히는 화살.',
      lines: [line('문고리에 감긴 줄을 따라 시선을 든다. 위쪽 종 아래에서 금속이 반짝인다. 곧바로 화살 하나가 문짝에 박힌다.'), line('거기서 떨어져. 그 문 열면 망루에서 이쪽을 본다.', 'archer'), line('사수는 계단 위에서 한 발도 내려오지 않는다. 연의 손이 문 안쪽으로 사라진다.')],
      actions: [edge('approach', '문에서 물러나, 사수를 본다', 'battle')],
    },
  };
  return scenes[state.node] ?? scenes.wake;
}

// Only actions offered by the current scene can advance it. Repeated/stale pointer events are inert.
export function advanceStory(state, actionId, fighterId) {
  const action = storyScene(state, fighterId).actions.find((item) => item.id === actionId);
  if (!action || state.node === 'battle') return state;
  const discoveries = [...state.discoveries];
  if (['arrows', 'marks'].includes(action.next) && !discoveries.includes(action.next)) discoveries.push(action.next);
  return { node: action.next, discoveries, response: ['knock', 'water'].includes(actionId) ? actionId : state.response };
}

export function storyMemories(state) {
  const entries = state.discoveries.map((id) => id === 'arrows'
    ? '화살촉에는 이름 대신 사거리가 새겨져 있었다.'
    : '장날에도 고개를 들지 말라는 글. 낮은 곳에 남은 손자국.');
  if (state.response) entries.push(state.response === 'water'
    ? '연에게 물병을 건넸다. 문 너머 기침이 멎었다.'
    : '연의 두드림에 같은 박자로 답했다. 안쪽에서도 답이 왔다.');
  return entries;
}

export function gateStoryScene(index, state, fighterId) {
  const weapon = fighterFor(fighterId).weapon;
  const scenes = [
    { chapter: '첫 번째 사선', title: '멀리서는\n아무것도 닿지 않는다.', focus: 'archer', sound: '활시위가 어깨 높이에서 멈춘다.',
      lines: [line('돌아가. 그 무기를 손에 쥔 채로 여기까지 올 수는 없어.', 'archer'), line('연은 아직 문 안에 있다. 종줄의 매듭은 사수 곁에 있다. 둘 중 어느 쪽에도, 여기서는 손이 닿지 않는다.'), line('먼저 살아남는다. 무기를 들어 화살이 지나올 높이를 가린다.')],
      action: '무기를 들어 올린다' },
    { chapter: '한 걸음의 틈', title: '막아낸 자리에서\n한 걸음 더.', focus: 'fighter', sound: '떨어지는 화살. 다음 화살을 더듬는 손.',
      lines: [line('화살이 튕겨 나간다. 생각보다 큰 충격에 손끝이 저린다. 사수가 다음 화살을 거는 짧은 순간, 문 너머에서 연이 부른다.'), state.response === 'water' ? line('아직 거기 있지? 물병… 돌려줘야 해.', 'yeon') : line('똑, 똑. 한 번 더. 아까 나눈 박자가 다시 들린다.'), line('사수의 손이 가슴 높이에 멎는다. 이번에는 날아올 한 점이 보인다.')],
      action: '받아내고, 다가간다' },
    { chapter: '가까워져야 보이는 것', title: '그도\n돌아서지 못했다.', focus: 'archer', sound: '발목에서 부딪치는 쇠테. 떨리는 숨.',
      lines: [line('가까이서야 보인다. 사수의 발목 쇠테에서 나온 줄이 문빗장을 지나 종으로 올라간다. 그가 물러나도, 문을 열어도 종이 울린다.'), line('종이 울리면 문 안부터 태울 거다. 줄 건드리지 마. 더 가까이 오지 마!', 'archer'), line('사수가 줄을 몸 뒤로 감추며 붉은 촉을 건다. 그 아래에 두 번째 화살. 눈앞의 낯선 무기가 매듭에 닿는 것을, 그는 두려워하고 있다.')],
      action: '두 화살을 넘어간다' },
    { chapter: '마지막 한 뼘', title: '이 거리에서는\n손을 뻗을 수 있다.', focus: 'fighter', sound: '거칠어진 숨. 돌기둥에 눌리는 종줄.',
      lines: [line(`마침내 사수가 ${weapon}의 사정거리 안에 들어왔다. 팽팽한 종줄을 기둥에 눌러 고정한다. 이제 아래쪽을 끊어도 종으로 힘이 전해지지 않는다.`), line('움직이지 마. 마지막 화살이 걸려 있어.', 'archer'), line('겁먹은 손에서 시위가 풀린다. 낮아지는 촉을 받아낸 뒤, 활과 줄을 함께 끊을 틈은 한 번이다.')],
      action: '마지막 화살을 받아낸다' },
    { chapter: '문 안쪽', title: '처음으로\n사람에게 닿았다.', focus: 'gate', sound: '울리지 않는 종. 천천히 열리는 문.',
      lines: [line('줄이 풀린다. 사수가 쓰러져 숨을 몰아쉰다. 고개 위 종은 움직이지 않는다.'), line(state.response === 'water'
        ? '문이 조금 열린다. 빈 물병을 쥔 손이 나와, 이번에는 내 손바닥 위에 직접 올려놓는다.'
        : '문 안에서 두 번 짧게, 한 번 더. 같은 박자로 답하자 빗장이 밀린다. 이번에는 문 너머가 아닌 바로 앞에서 숨소리가 들린다.'),
      line(state.response === 'water' ? '돌려준다고 했잖아. …이번엔 같이 가자.' : '이번에는 두드리지 않아도 들리네. …같이 가자.', 'yeon')],
      action: '연에게 손을 내민다' },
    { chapter: '잿빛 국경', title: '다음 문까지,\n함께.', focus: 'gate', sound: '먼 망루까지, 빗소리만 이어진다.',
      lines: [line('연이 젖은 지도를 펼친다. 관문 너머에도 종이 두 개 더 있다. 사수는 몸을 일으키지 못한 채 북쪽을 가리킨다.'), line('하나가 울리면 다른 하나가 받아. 길을 건너려면 먼저 저 사선부터 끊어.', 'archer'), line('내가 왜 이 몸에서 깨어났는지는 아직 모른다. 지금은, 다음 문까지 함께 가야 할 사람이 있다.')],
      action: '잿빛 국경으로' },
  ];
  return { ...scenes[index], mood: index >= 4 ? 'dawn' : 'battle-story' };
}
