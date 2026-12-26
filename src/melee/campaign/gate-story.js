import { fighterFor } from '../engine/fighters.js';
import { FIGHTER_STORIES } from './gate-fighter-stories.js';

export const STORY_START = { node: 'wake', discoveries: [], response: null };
const edge = (id, label, next, target) => ({ id, label, next, target });
const line = (text, speaker = 'narrator') => [speaker, text];
const hasFinal = (word) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 !== 0;
const objectParticle = (word) => hasFinal(word) ? '을' : '를';
const subjectParticle = (word) => hasFinal(word) ? '이' : '가';

// Dialogue accompanies events in the stage. No passage is needed to explain an unseen rescue.
// 처음 하는 사람은 '문' 장면부터 본다(환영 → door). 그래서 1장의 규칙은 문 앞에서부터 한 번에 하나씩만 나온다:
// 연이 갇혔다 → 문에 묶인 줄이 종으로 이어진다 → 종이 울리면 몸이 굳는다 → 줄은 활 든 사람 옆에 있다 → 그 사람도 묶여 있다 → 연이 줄을 잡아 주면 끊는다.
// 물건마다 이름은 하나다(문, 줄, 종, 활 든 사람). 말하는 사람은 그 장면에 보여야 한다. (글은 가안, 작가 요청 2026-12-26)
export function storyScene(state, fighterId) {
  const f = fighterFor(fighterId);
  const polite = f.id !== 'hero';
  const scenes = {
    wake: { chapter: '이름 없는 밤', title: '숨이 돌아왔다.', shot: 'wake', sound: '빗물 사이로, 다시 뛰는 심장.',
      lines: [line('분명 숨이 끊어졌는데 눈이 떠졌다. 빗물이 고인 돌바닥 위다.'), line('…여긴 어디지? 난 분명 죽었는데.', 'fighter')],
      actions: [edge('breathe', '숨을 들이쉰다', 'weapon', 'hero')] },
    weapon: { chapter: '낯선 몸', title: '내 손이 아니다.', shot: 'rise', sound: '젖은 옷이 돌바닥에서 떨어진다.',
      lines: [line('이 흉터… 내 손이 아니야. 그런데 손이 저절로 무기를 찾는군.', 'fighter'), line('거기 너! 고개 숙여. 벽에 그은 흰 선보다 높으면 화살이 날아와!', 'voice')],
      actions: [edge('take', `${f.weapon}${objectParticle(f.weapon)} 쥔다`, 'courtyard', 'hero')] },
    courtyard: { chapter: '흰 선 아래', title: '누가 나를 불렀다.', shot: 'courtyard', sound: '두 번, 한 번. 문 너머로 기침이 샌다.',
      lines: [line('너, 검을 들었네? 여기선 다들 멀리서 활만 쏘는데.', 'voice'), line('이쪽 문으로 와! 벽에 붙어서, 몸 낮추고.', 'voice')],
      actions: [edge('door', '목소리를 따라간다', 'door', 'door'), edge('arrows', '화살을 살핀다', 'arrows', 'arrows'), edge('marks', '흰 선을 살핀다', 'marks', 'marks')] },
    arrows: { chapter: '화살촉의 각인', title: '스무 걸음', shot: 'arrows', sound: '손끝에서 부서지는 화살깃.',
      lines: [line('화살촉에 ‘스무 걸음’이라고 새겨져 있다. 그보다 가까이 오면 쏜다는 뜻이다.'), line(`${f.weapon}${subjectParticle(f.weapon)} 닿으려면… 한 걸음까지 붙어야 해.`, 'fighter')],
      actions: [edge('listen', '문 안의 숨소리를 따라간다', 'door', 'door'), ...(!state.discoveries.includes('marks') ? [edge('look-back', '흰 선도 살펴본다', 'marks', 'marks')] : [])] },
    marks: { chapter: '벽에 남은 글', title: '장날에도 고개를 들지 마시오.', shot: 'marks', sound: '흰 선 아래에만 남은 손자국.',
      lines: [line('손자국이 전부 흰 선 아래에 있어. 다들 고개도 못 들고 다녔군.', 'fighter'), line('빗금 모양 칼자국이 수십 겹이야. …내 검 끝과 딱 맞아.', 'fighter')],
      actions: [edge('listen', '기침한 사람에게 다가간다', 'door', 'door'), ...(!state.discoveries.includes('arrows') ? [edge('look-arrows', '화살의 각인도 살핀다', 'arrows', 'arrows')] : [])] },
    door: { chapter: '똑, 똑… 똑', title: '문 안에 누가 갇혀 있다.', shot: 'door', sound: '똑, 똑… 똑. 누가 안에서 문을 두드린다.',
      lines: [line('거기 누구 있어? 콜록… 나 여기 갇혔어!', 'voice'), line('내 말 들리면, 이 문 좀 두드려 줄래?', 'voice')],
      actions: [edge('knock', '문을 두드린다', 'answer', 'door'), edge('water', '물병을 문틈으로 넣어 준다', 'answer', 'bottle')] },
    answer: { chapter: '처음 나눈 말', title: state.response === 'water' ? '기침이 멎었다.' : '안에서 대답이 왔다.', shot: state.response === 'water' ? 'water' : 'knock',
      sound: state.response === 'water' ? '물을 삼키는 소리. 한결 고른 숨.' : '똑, 똑… 똑. 안에서 똑같이 두드린다.',
      lines: [line(state.response === 'water' ? '살겠다… 고마워. 난 연이야. 문 여는 것 좀 도와줄래?' : '들었어! 난 연이야. 문 여는 것 좀 도와줄래?', 'yeon'),
        line('잠깐, 그냥 당기면 안 돼! 문고리에 묶인 줄이 저 위에 있는 종으로 이어져 있어.', 'yeon'),
        line('종이 울리면 가까이 있는 사람은 몸이 굳어 버려. 너도, 나도.', 'yeon')],
      actions: [edge('latch', '줄을 따라 위를 올려다본다', 'warning', 'rope')] },
    warning: { chapter: '줄이 이어진 곳', title: '종 옆에서 누가 활을 쏜다!', shot: 'warning', sound: '화살이 문에 박혔다.',
      lines: [line('조심해! 저 사람이 종을 지키고 있어. 누가 문을 건드리면 활을 쏴.', 'yeon'), line('저 줄만 풀면 문이 열리겠군. 그러려면 저 사람 옆까지 가야 해.', 'fighter')],
      actions: [edge('approach', '활 든 사람에게 다가간다', 'battle', 'archer')] },
  };
  const base = scenes[state.node] ?? scenes.wake;
  if (polite && state.node === 'door') return { ...base, lines: [
    line('거기 누구 계세요? 콜록… 저 여기 갇혔어요!', 'voice'),
    line('제 말 들리면, 이 문 좀 두드려 주세요!', 'voice'),
  ] };
  if (polite && state.node === 'answer') return { ...base, lines: [
    line(state.response === 'water' ? '아, 살겠다. 고마워요. 전 연이에요. 문 여는 것 좀 도와주실래요?' : '들었어요! 전 연이에요. 문 여는 것 좀 도와주실래요?', 'yeon'),
    line('잠깐, 그냥 당기면 안 돼요! 문고리에 묶인 줄이 저 위에 있는 종으로 이어져 있어요.', 'yeon'),
    line('종이 울리면 가까이 있는 사람은 몸이 굳어 버려요. 저도, 그쪽도요.', 'yeon'),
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
  if (discoveries.includes('arrows')) return '‘스무 걸음’이라 새긴 화살이, 한 걸음 앞에 꺾여 떨어져 있었다.';
  return '혼자였던 숨소리 곁에, 숨소리 하나가 더 있었다.';
}

export function gateStoryScene(index, state, fighterId, secured = false) {
  const water = state.response === 'water';
  const f = fighterFor(fighterId);
  const { weapon } = f;
  const closing = line(closingLine(state));
  const scenes = [
    { chapter: '문 앞의 싸움', title: '첫 번째 화살', shot: 'face', sound: '활이 천천히 당겨진다.',
      lines: [line('멈춰! 더 다가오면 쏜다.', 'archer'), line('화살을 막으면서, 한 걸음씩 다가가자.')], action: '화살을 막을 준비를 한다' },
    { chapter: '첫 화살을 막았다', title: '쏘고 나면 틈이 생긴다.', shot: water ? 'signal-water' : 'signal-knock', sound: water ? '연이 물병을 꼭 쥐고 있다.' : '똑, 똑… 똑. 연이 문을 두드린다.',
      lines: [line(water ? '물병, 꼭 돌려줄 거야. 그러니까 무사히 돌아와!' : '똑, 똑… 똑. 잘 막았어! 나 여기서 기다릴게.', 'yeon'), line('쏘고 나면 다음 화살을 꺼내느라 틈이 생겨. 그때 다가간다.', 'fighter')], action: '틈을 노려 다가간다' },
    { chapter: '가까이 와서 본 것', title: '저 사람도 묶여 있다.', shot: 'ankle', sound: '줄이 당겨지자 종이 흔들린다.',
      lines: [line('오지 마! 내 발목에도 줄이 묶여 있어. 내가 한 발만 움직여도 종이 울린다고!', 'archer'), line('…너도 갇혀 있었군. 조금만 버텨.', 'fighter')], action: '화살을 막고 더 다가간다' },
    secured ? { chapter: '연이 잡은 줄', title: '이제 끊어도 된다.', shot: 'secured', sound: '연이 줄을 꽉 붙잡았다. 종이 멈췄다.',
      lines: [line('꽉 잡았어! 이제 줄을 끊어도 종이 안 울려.', 'yeon'), line('잠깐! 활에 걸린 화살이 한 발 남았어. 곧 날아가!', 'archer')], action: '마지막 화살을 막는다' }
      : { chapter: '한 걸음 앞', title: '줄을 그냥 끊으면 종이 울린다.', shot: 'cooperate', sound: '줄이 팽팽하다.',
        lines: [line(`이제 한 걸음 앞이다. ${weapon}${subjectParticle(weapon)} 닿는다.`), line(water ? '줄은 내가 잡을게! 하나, 둘, 셋 하면 끊어!' : '줄은 내가 잡을게! 똑, 똑… 똑 소리가 나면 끊어!', 'yeon')], action: '연이 줄을 잡을 때까지 버틴다' },
    { chapter: '울리지 않은 종', title: '문이 열렸다.', shot: water ? 'reunion-water' : 'reunion-knock', sound: '종은 끝까지 울리지 않았다.',
      lines: [line(water ? '빈 물병, 돌려줄게. 고마워! 아직도 손이 떨려.' : '똑, 똑… 똑. 이제 얼굴 보고 인사하네. 고마워!', 'yeon'), line('거기, 발목은 괜찮나? …왜 내 검을 그렇게 보지?', 'fighter'),
        line('그 검에 새긴 무늬… 그 무늬를 쓰던 기사단은 하룻밤에 다 죽었는데.', 'archer')], action: '연이 펼친 지도를 본다' },
    { chapter: '다음 문', title: '큰 문 안에도 사람들이 있다.', shot: 'map', sound: '연이 젖은 지도를 펼친다.',
      lines: [line('큰 문 안에도 사람들이 갇혀 있어. 거긴 쌍종이라고, 종이 두 개나 걸려 있어. 같이 멈추러 가자.', 'yeon'),
        line(water ? '가는 길은 지도에 적어 뒀어. 또 누가 갇혀 있으면, 오늘처럼 물부터 건네 줘.' : '가는 길은 지도에 적어 뒀어. 또 누가 갇혀 있으면, 오늘처럼 먼저 두드려 줘.', 'yeon'), closing], action: '지도를 받는다' },
  ];
  const base = scenes[index];
  const story = FIGHTER_STORIES[f.id];
  if (!story) return base;
  // Keep the visible choice's immediate payoff and the physical staging of the rope.
  if (index === 4) return { ...base, ...story.reunion, lines: [
    line(water ? '빈 물병, 돌려드릴게요. 고마워요! 아직도 손이 떨려요.' : '똑, 똑… 똑. 이제 얼굴 보고 인사하네요. 고마워요!', 'yeon'),
    ...story.reunion.lines] };
  if (index === 5) return { ...base, ...story.map, lines: [...story.map.lines, closing] };
  if (index === 1) return { ...base, ...story.exchanges[1], lines: [
    line(water ? '물병, 꼭 돌려드릴 거예요. 그러니까 무사히 돌아오세요!' : '똑, 똑… 똑. 잘 막으셨어요! 저 여기서 기다릴게요.', 'yeon'),
    ...story.exchanges[1].lines,
  ] };
  if (index === 3 && !secured) return { ...base, lines: [
    base.lines[0], line(water ? '줄은 제가 잡을게요! 하나, 둘, 셋 하면 끊으세요!' : '줄은 제가 잡을게요! 똑, 똑… 똑 소리가 나면 끊으세요!', 'yeon'),
  ] };
  const exchange = story.exchanges[index];
  return { ...base, ...exchange, ...(index === 0 ? { lines: [base.lines[0], ...exchange.lines] } : {}) };
}
