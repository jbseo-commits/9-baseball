import { fighterFor } from '../engine/fighters.js';
import { FIGHTER_STORIES } from './gate-fighter-stories.js';

export const STORY_START = { node: 'wake', discoveries: [], response: null };
const edge = (id, label, next, target) => ({ id, label, next, target });
const line = (text, speaker = 'narrator') => [speaker, text];
const hasFinal = (word) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 !== 0;
const objectParticle = (word) => hasFinal(word) ? '을' : '를';
const subjectParticle = (word) => hasFinal(word) ? '이' : '가';

// Dialogue accompanies events in the stage. No passage is needed to explain an unseen rescue.
export function storyScene(state, fighterId) {
  const f = fighterFor(fighterId);
  const polite = f.id !== 'hero';
  const scenes = {
    wake: { chapter: '이름 없는 밤', title: '숨이 돌아왔다.', shot: 'wake', sound: '빗물 사이로, 다시 뛰는 심장.',
      lines: [line('분명 마지막 숨을 내쉬었는데. 차가운 빗물, 젖은 돌바닥.'), line('…여긴 어디지? 숨이 쉬어지는데, 심장이 낯설게 뛴다.', 'fighter')],
      actions: [edge('breathe', '숨을 들이쉰다', 'weapon', 'hero')] },
    weapon: { chapter: '낯선 몸', title: '내 손이 아니다.', shot: 'rise', sound: '젖은 옷이 돌바닥에서 떨어진다.',
      lines: [line('이 흉터… 내 손이 아니야. 문설주의 빗금을 보니 손이 먼저 칼자루를 찾아.', 'fighter'), line('거기 너! 고개 숙여. 벽의 흰 선보다 머리가 높으면 망루에서 쏴!', 'voice')],
      actions: [edge('take', `${f.weapon}${objectParticle(f.weapon)} 쥔다`, 'courtyard', 'hero')] },
    courtyard: { chapter: '사선 아래의 삶', title: '누가 나를 불렀다.', shot: 'courtyard', sound: '두 번, 한 번. 문 너머로 기침이 샌다.',
      lines: [line('여기선 다들 멀리서 쏘고 숨어. 검은 금지됐는데… 그거 진짜야?', 'voice'), line('이쪽이야. 낮게, 벽을 따라 와.', 'voice')],
      actions: [edge('door', '목소리를 따라간다', 'door', 'door'), edge('arrows', '화살을 살핀다', 'arrows', 'arrows'), edge('marks', '흰 선을 살핀다', 'marks', 'marks')] },
    arrows: { chapter: '화살촉의 각인', title: '二十步', shot: 'arrows', sound: '손끝에서 부서지는 화살깃.',
      lines: [line('스무 걸음. 이름 대신, 사거리가 새겨져 있다.'), line(`${f.weapon}${subjectParticle(f.weapon)} 닿는 건… 한 걸음.`, 'fighter')],
      actions: [edge('listen', '문 안의 숨소리를 따라간다', 'door', 'door'), ...(!state.discoveries.includes('marks') ? [edge('look-back', '흰 선도 살펴본다', 'marks', 'marks')] : [])] },
    marks: { chapter: '벽에 남은 글', title: '장날에도 고개를 들지 마시오.', shot: 'marks', sound: '흰 선 아래에만 남은 손자국.',
      lines: [line('이 작은 손자국 옆에 빗금이 수십 겹이야. 칼끝을 대면… 꼭 맞겠어.', 'fighter')],
      actions: [edge('listen', '기침한 사람에게 다가간다', 'door', 'door'), ...(!state.discoveries.includes('arrows') ? [edge('look-arrows', '화살의 각인도 살핀다', 'arrows', 'arrows')] : [])] },
    door: { chapter: '문 하나의 거리', title: '쪽문 안에, 아직 누군가 있다.', shot: 'door', sound: '똑, 똑. 잠시 뒤, 한 번 더.',
      lines: [line('나, 여기 갇혔어. 큰 문 쪽에도… 콜록. 거긴 사람이 더 많아.', 'voice'), line('들리면 나처럼 두드려 줄래?', 'voice')],
      actions: [edge('knock', '같은 박자로 두드린다', 'answer', 'door'), edge('water', '물병을 문틈으로 밀어 준다', 'answer', 'bottle')] },
    answer: { chapter: '처음 나눈 것', title: state.response === 'water' ? '기침이 멎었다.' : '두드림이 돌아온다.', shot: state.response === 'water' ? 'water' : 'knock',
      sound: state.response === 'water' ? '물을 삼키는 소리. 한결 고른 숨.' : '같은 박자. 이번에는 조금 또렷하게.',
      lines: [line(state.response === 'water' ? '살겠다… 나는 연이야. 고마워.' : '들었어. 나는 연이야. 이제 혼자는 아니네.', 'yeon'), line('문고리 조심해! 우리 사이가 스무 걸음도 안 돼. 종이 울리면 둘 다 굳어 버려.', 'yeon')],
      actions: [edge('latch', '종줄을 따라 시선을 올린다', 'warning', 'rope')] },
    warning: { chapter: '하나로 묶인 사람들', title: '문을 열면, 종이 울린다.', shot: 'warning', sound: '문고리가 흔들린다. 작은 종이 딸랑, 한 번 울린다.',
      lines: [line('종이 울렸는데 넌 어떻게 움직여? 손 떼! 큰 종까지 울리면 망루가 쪽문을 쏜다!', 'archer'), line('저 쇠고리에 줄을 걸면 종이 안 울리겠군. 사수 옆까지만 가면 돼.', 'fighter')],
      actions: [edge('approach', '문에서 물러나 사수를 마주한다', 'battle', 'archer')] },
  };
  const base = scenes[state.node] ?? scenes.wake;
  if (polite && state.node === 'door') return { ...base, lines: [
    line('여기요! 쪽문 뒤에… 콜록. 큰 문에도 사람들이 갇혔어요.', 'voice'),
    line('들리면 같은 박자로 두드려 주세요.', 'voice'),
  ] };
  if (polite && state.node === 'answer') return { ...base, lines: [
    line(state.response === 'water' ? '아, 살겠다. 고마워요. 전 연이에요.' : '들었어요! 전 연이에요. 저 혼자인 줄 알았어요.', 'yeon'),
    line('문고리에 종줄이 걸렸어요. 우리처럼 스무 걸음 안에 있으면 종이 울릴 때 둘 다 굳어요.', 'yeon'),
  ] };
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

// The last line answers what this player actually looked at before the bell: the white line, the range, or only the breath.
export function closingLine({ discoveries }) {
  if (discoveries.includes('marks')) return '지도를 건네는 연의 고개가, 흰 선보다 높았다.';
  if (discoveries.includes('arrows')) return '二十步라 새긴 화살이, 한 걸음 앞에 꺾여 떨어져 있었다.';
  return '혼자 들이쉬던 숨 곁에, 숨소리 하나가 더 있었다.';
}

export function gateStoryScene(index, state, fighterId, secured = false) {
  const water = state.response === 'water';
  const f = fighterFor(fighterId);
  const { weapon } = f;
  const closing = line(closingLine(state));
  const scenes = [
    { chapter: '첫 번째 사선', title: '한 걸음의 시작', shot: 'face', sound: '화살촉이 어깨 높이에서 멈춘다.',
      lines: [line('스무 걸음이야. 그 무기로는 닿지도 않아. 더 오지 마.', 'archer'), line('내가 여기서 버틸게. 화살을 막으면서 저 쇠고리까지만 가 줘!', 'yeon')], action: '무기를 들어 올린다' },
    { chapter: '막아낸 틈', title: '연은 아직 거기 있다.', shot: water ? 'signal-water' : 'signal-knock', sound: water ? '물병을 내려놓고 걸쇠를 받치는 소리.' : '문 안에서 다시, 같은 박자.',
      lines: [line(water ? '물병, 돌려줘야 하니까. 꼭 돌아와.' : '똑, 똑… 똑. 들리지? 나도 여기서 버틸게.', 'yeon'), line('시위를 놓는 순간에 한 걸음. 이 몸은 그 박자를 알아.', 'fighter')], action: '받아내고, 다가간다' },
    { chapter: '가까워져야 보이는 것', title: '그의 발목도 묶여 있다.', shot: 'ankle', sound: '쇠테가 당겨지고 종추가 흔들린다.',
      lines: [line('칼 치워! 한 발만 더 물러서도 내 발이 종줄을 당긴다고!', 'archer'), line('잠깐만 버텨 줘. 내가 안에서 빗장을 받치면 저 사람도 풀 수 있어.', 'yeon')], action: '두 화살을 넘어간다' },
    secured ? { chapter: '함께 버티는 무게', title: '줄은 이제 움직이지 않는다.', shot: 'secured', sound: water ? '연이 걸쇠를 받친다. 줄이 고정된다.' : '똑, 똑… 똑. 같은 박자에 줄이 고정된다.',
      lines: [line('잡았어! 이제 줄을 끊어도 종은 안 울려!', 'yeon'), line('잠깐… 시위에 아직 한 발이 남았어!', 'archer')], action: '풀려난 마지막 화살을 막는다' }
      : { chapter: '마지막 한 뼘', title: '먼저, 종줄을 고정한다.', shot: 'cooperate', sound: '연이 버티는 걸쇠. 팽팽한 줄.',
        lines: [line(`스무 걸음이 한 걸음이 됐다. ${weapon}${subjectParticle(weapon)} 닿는다.`), line(water ? '내가 셀게. 하나, 둘… 지금!' : '아까 그 박자에 맞춰. 내가 먼저 두드릴게.', 'yeon')], action: '연과 함께 종줄을 고정한다' },
    { chapter: '울리지 않은 종', title: '쪽문 하나가 열렸다.', shot: water ? 'reunion-water' : 'reunion-knock', sound: '끊어진 줄. 열린 문. 가까이서 들리는 숨.',
      lines: [line(water ? '빈 물병, 돌려줄게. 손 떨리는 건… 나만 그런가?' : '똑, 똑… 똑. 이제 얼굴 보고 대답하네. 아직도 손이 떨려.', 'yeon'), line('…나도 그래. 그런데 사수 양반, 내 검에 뭐가 묻었나?', 'fighter'),
        line('그 문양… 그 기사단은 그날 밤에 다 죽었는데.', 'archer')], action: '연이 펼친 지도를 본다' },
    { chapter: '다음 사선', title: '이름을 기억하는 사람', shot: 'map', sound: '젖은 지도가 펼쳐진다. 비는 조금 잦아든다.',
      lines: [line('큰 문까지 같이 가자. 다음 초소의 쌍종도 멈춰 줘. 지도에 앞길 메모를 적어 뒀어.', 'yeon'),
        line(water ? '또 문 너머에서 누가 기침하면, 오늘처럼 물부터 건네 줘.' : '또 문 너머에서 누가 숨죽이고 있으면, 오늘처럼 먼저 두드려 줘.', 'yeon'), closing], action: '지도를 받아 잿빛 국경으로' },
  ];
  const base = scenes[index];
  const story = FIGHTER_STORIES[f.id];
  if (!story) return base;
  // Keep the visible choice's immediate payoff and the physical staging of the rope.
  if (index === 4) return { ...base, ...story.reunion, lines: [
    line(water ? '빈 물병, 돌려드릴게요. 다음엔 제가 물을 가져올게요.' : '똑, 똑… 똑. 이제 누가 대답해 주셨는지 알겠어요.', 'yeon'),
    ...story.reunion.lines] };
  if (index === 5) return { ...base, ...story.map, lines: [...story.map.lines, closing] };
  if (index === 1) return { ...base, ...story.exchanges[1], lines: [
    line(water ? '물병 돌려드려야 하니까, 꼭 돌아오셔야 해요.' : '똑, 똑… 똑. 들리세요? 저 아직 여기 있어요.', 'yeon'),
    ...story.exchanges[1].lines,
  ] };
  if (index === 3 && !secured) return { ...base, lines: [
    base.lines[0], line(water ? '제가 셀게요. 하나, 둘… 지금이에요!' : '아까 그 박자예요. 제가 먼저 두드릴게요.', 'yeon'),
  ] };
  const exchange = story.exchanges[index];
  return { ...base, ...exchange, ...(index === 0 ? { lines: [base.lines[0], ...exchange.lines] } : {}) };
}
