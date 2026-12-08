import { fighterFor } from '../engine/fighters.js';
import { FIGHTER_STORIES } from './gate-fighter-stories.js';

export const STORY_START = { node: 'wake', discoveries: [], response: null };
const edge = (id, label, next, target) => ({ id, label, next, target });
const line = (text, speaker = 'narrator') => [speaker, text];
const objectParticle = (word) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '을' : '를';

// Dialogue accompanies events in the stage. No passage is needed to explain an unseen rescue.
export function storyScene(state, fighterId) {
  const f = fighterFor(fighterId);
  const scenes = {
    wake: { chapter: '이름 없는 밤', title: '숨이 돌아왔다.', shot: 'wake', sound: '빗물 사이로, 다시 뛰는 심장.',
      lines: [line('분명, 마지막 숨을 내쉬었는데.')],
      actions: [edge('breathe', '숨을 들이쉰다', 'weapon', 'hero')] },
    weapon: { chapter: '낯선 몸', title: '내 손이 아니다.', shot: 'rise', sound: '젖은 옷이 돌바닥에서 떨어진다.',
      lines: [line('이 흉터… 내 손이 아닌데.', 'fighter'), line('거기! 벽에서 떨어져. 흰 선 위를 봐.', 'voice')],
      actions: [edge('take', `${f.weapon}${objectParticle(f.weapon)} 쥔다`, 'courtyard', 'hero')] },
    courtyard: { chapter: '사선 아래의 삶', title: '누가 나를 불렀다.', shot: 'courtyard', sound: '문 안에서 두 번. 잠시 뒤, 한 번 더.',
      lines: [line('저 화살 자국들 보여? 여긴 장 보러 갈 때도 기어서 갔어.', 'voice')],
      actions: [edge('door', '목소리를 따라간다', 'door', 'door'), edge('arrows', '화살을 살핀다', 'arrows', 'arrows'), edge('marks', '흰 선을 살핀다', 'marks', 'marks')] },
    arrows: { chapter: '화살촉의 각인', title: '二十步', shot: 'arrows', sound: '손끝에서 부서지는 화살깃.',
      lines: [line('스무 걸음. 이름 대신, 사거리가 새겨져 있다.')],
      actions: [edge('listen', '문 안의 숨소리를 따라간다', 'door', 'door'), edge('look-back', '흰 선도 살펴본다', 'marks', 'marks')] },
    marks: { chapter: '벽에 남은 글', title: '장날에도 고개를 들지 마시오.', shot: 'marks', sound: '흰 선 아래에만 남은 손자국.',
      lines: [line('사람들이 오간 흔적은 모두 이 선 아래에 있다.')],
      actions: [edge('listen', '기침한 사람에게 다가간다', 'door', 'door'), ...(!state.discoveries.includes('arrows') ? [edge('look-arrows', '화살의 각인도 살핀다', 'arrows', 'arrows')] : [])] },
    door: { chapter: '문 하나의 거리', title: '아직 누군가 있다.', shot: 'door', sound: '똑, 똑. 잠시 뒤, 한 번 더.',
      lines: [line('살아 있지? 내 소리 들리면, 그대로 답해 줘.', 'voice')],
      actions: [edge('knock', '같은 박자로 두드린다', 'answer', 'door'), edge('water', '물병을 문틈으로 밀어 준다', 'answer', 'bottle')] },
    answer: { chapter: '처음 나눈 것', title: state.response === 'water' ? '기침이 멎었다.' : '두드림이 돌아온다.', shot: state.response === 'water' ? 'water' : 'knock',
      sound: state.response === 'water' ? '물을 삼키는 소리. 한결 고른 숨.' : '같은 박자. 이번에는 조금 또렷하게.',
      lines: [line(state.response === 'water' ? '살겠다… 나는 연이야. 고마워.' : '들었어. 나는 연이야. 이제 혼자는 아니네.', 'yeon'), line('문은 당기지 마. 손잡이 위의 줄을 봐.', 'yeon')],
      actions: [edge('latch', '종줄을 따라 시선을 올린다', 'warning', 'rope')] },
    warning: { chapter: '하나로 묶인 사람들', title: '문을 열면, 종이 울린다.', shot: 'warning', sound: '팽팽해지는 줄. 문짝에 박히는 화살.',
      lines: [line('손 떼! 종이 울리면 망루가 이 문부터 태워.', 'archer'), line('그럼… 위쪽 줄부터 붙잡으면 되잖아.', 'fighter')],
      actions: [edge('approach', '문에서 물러나 사수를 마주한다', 'battle', 'archer')] },
  };
  const base = scenes[state.node] ?? scenes.wake;
  const variant = FIGHTER_STORIES[f.id]?.opening[state.node];
  if (!variant) return base;
  const { action, ...dialogue } = variant;
  return { ...base, ...dialogue, actions: action ? base.actions.map((item) => ({ ...item, label: action })) : base.actions };
}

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
  if (state.response) entries.push(state.response === 'water' ? '연에게 물병을 건넸다. 문 너머 기침이 멎었다.' : '연의 두드림에 같은 박자로 답했다. 안쪽에서도 답이 왔다.');
  return entries;
}

export function gateStoryScene(index, state, fighterId, secured = false) {
  const water = state.response === 'water';
  const scenes = [
    { chapter: '첫 번째 사선', title: '한 걸음의 시작', shot: 'face', sound: '화살촉이 어깨 높이에서 멈춘다.',
      lines: [line('그 무기로 매듭을 끊으면 끝장이야. 더 오지 마.', 'archer'), line('종 아래 쇠고리가 보여? 거기에 줄을 걸어야 해.', 'yeon')], action: '무기를 들어 올린다' },
    { chapter: '막아낸 틈', title: '연은 아직 거기 있다.', shot: water ? 'signal-water' : 'signal-knock', sound: water ? '물병을 내려놓고 걸쇠를 받치는 소리.' : '문 안에서 다시, 같은 박자.',
      lines: [line(water ? '물병, 돌려줘야 하니까. 꼭 돌아와.' : '똑, 똑… 똑. 들리지? 나도 여기서 버틸게.', 'yeon'), line('다음 화살을 거는 동안, 앞으로.', 'fighter')], action: '받아내고, 다가간다' },
    { chapter: '가까워져야 보이는 것', title: '그의 발목도 묶여 있다.', shot: 'ankle', sound: '쇠테가 당겨지고 종추가 흔들린다.',
      lines: [line('나도 묶였다고! 그냥 끊으면 종추가 풀려!', 'archer'), line('안쪽 걸쇠는 내가 받칠게. 바깥 줄을 잡아 줘.', 'yeon')], action: '두 화살을 넘어간다' },
    secured ? { chapter: '함께 버티는 무게', title: '줄은 이제 움직이지 않는다.', shot: 'secured', sound: water ? '연이 걸쇠를 받친다. 줄이 고정된다.' : '똑, 똑… 똑. 같은 박자에 줄이 고정된다.',
      lines: [line('잡았어. 이제 잘라도 돼!', 'yeon'), line('잠깐… 시위가—', 'archer')], action: '풀려난 마지막 화살을 막는다' }
      : { chapter: '마지막 한 뼘', title: '먼저, 종줄을 고정한다.', shot: 'cooperate', sound: '연이 버티는 걸쇠. 팽팽한 줄.',
        lines: [line(`${fighterFor(fighterId).weapon}. 이제 닿을 만큼 가까워졌다.`), line(water ? '내가 셀게. 하나, 둘… 지금!' : '아까 그 박자에 맞춰. 내가 먼저 두드릴게.', 'yeon')], action: '연과 함께 종줄을 고정한다' },
    { chapter: '울리지 않은 종', title: '문 하나가 열렸다.', shot: water ? 'reunion-water' : 'reunion-knock', sound: '끊어진 줄. 열린 문. 가까이서 들리는 숨.',
      lines: [line(water ? '빈 물병, 돌려줄게. 손 떨리는 건… 나만 그런가?' : '똑, 똑… 똑. 이제 얼굴 보고 대답하네. 아직도 손이 떨려.', 'yeon'), line('…나도 그래.', 'fighter')], action: '연이 펼친 지도를 본다' },
    { chapter: '다음 사선', title: '이름을 기억하는 사람', shot: 'map', sound: '젖은 지도가 펼쳐진다. 비는 조금 잦아든다.',
      lines: [line('난 여기 남을게. 안쪽 사람들도, 저 사람도 걸을 수 있게 해야지.', 'yeon'), line('넌 이 길로 가. 다음 문에서도 누가 두드릴지 모르잖아.', 'yeon')], action: '지도를 받아 잿빛 국경으로' },
  ];
  const base = scenes[index];
  const story = FIGHTER_STORIES[fighterFor(fighterId).id];
  if (!story) return base;
  // Keep the visible choice's immediate payoff and the physical staging of the rope.
  if (index === 4) return { ...base, ...story.reunion, lines: [base.lines[0], ...story.reunion.lines] };
  if (index === 5) return { ...base, ...story.map };
  if (index === 3 && !secured) return base;
  const exchange = story.exchanges[index];
  return { ...base, ...exchange, ...(index === 1 ? { lines: [base.lines[0], ...exchange.lines] } : {}) };
}
