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
  const polite = ['karna', 'sera', 'ines'].includes(f.id);
  const scenes = {
    wake: { chapter: '이름 없는 밤', title: '숨이 돌아왔다.', shot: 'wake', sound: '빗물 사이로, 다시 뛰는 심장.',
      lines: [line('분명 마지막 숨을 내쉬었는데. 차가운 빗물, 젖은 돌바닥.'), line('…여긴 어디지? 숨이 쉬어지는데, 심장이 낯설게 뛴다.', 'fighter')],
      actions: [edge('breathe', '눈을 뜨고 손을 본다', 'weapon', 'hero')] },
    weapon: { chapter: '낯선 몸', title: '내 손이 아니다.', shot: 'rise', sound: '젖은 옷이 돌바닥에서 떨어진다.',
      lines: [line('이 흉터… 내 손이 아니야. 그런데 문설주의 빗금을 보자마자 검을 잡는 감각이 먼저 올라온다.', 'fighter'), line('거기, 일어나지 마! 벽의 흰 선보다 머리가 높으면 망루에서 쏴!', 'voice')],
      actions: [edge('take', `${f.weapon}${objectParticle(f.weapon)} 쥔다`, 'courtyard', 'hero')] },
    courtyard: { chapter: '사선 아래의 목소리', title: '누가 나를 불렀다.', shot: 'courtyard', sound: '문 안에서 두 번. 잠시 뒤, 한 번 더.',
      lines: [line('여기선 다들 멀리서 쏘고 숨어. 진짜 칼을 들고 서 있는 사람은… 금지된 물건인데 처음 봐.', 'voice'), line('이쪽이야, 벽에 붙어! 여기서 멈춰 서 있으면 그대로 맞아!', 'voice')],
      actions: [edge('door', '목소리를 따라간다', 'door', 'door'), edge('arrows', '박힌 화살을 살핀다', 'arrows', 'arrows'), edge('marks', '벽의 흰 선을 살핀다', 'marks', 'marks')] },
    arrows: { chapter: '화살촉의 각인', title: '二十步', shot: 'arrows', sound: '손끝에서 부서지는 화살깃.',
      lines: [line('화살촉마다 이름 대신 사거리가 새겨져 있다. 스무 걸음.'), line(`스무 걸음 밖에서 쏘는 세상인가. 이 ${f.weapon}${subjectParticle(f.weapon)} 닿는 건… 한 걸음뿐인데.`, 'fighter')],
      actions: [edge('listen', '문 안의 목소리로 간다', 'door', 'door'), edge('look-back', '벽의 흰 선도 본다', 'marks', 'marks')] },
    marks: { chapter: '벽에 남은 글', title: '장날에도 고개를 들지 마시오.', shot: 'marks', sound: '흰 선 아래에만 남은 손자국.',
      lines: [line('흰 선 아래로만 사람들의 손자국이 빼곡하다. 아까 본 문설주의 빗금은 가까이서 보니 한두 줄이 아니라 수십 겹이다.'), line('누군가 이 문 앞에서 셀 수 없이 칼끝을 그었군. …손끝이 저릴 만큼 익숙하다.', 'fighter')],
      actions: [edge('listen', '목소리가 난 문으로 간다', 'door', 'door'), ...(!state.discoveries.includes('arrows') ? [edge('look-arrows', '화살촉도 살핀다', 'arrows', 'arrows')] : [])] },
    door: { chapter: '문 하나의 거리', title: '쪽문 안에, 아직 누군가 있다.', shot: 'door', sound: '똑, 똑. 잠시 뒤, 한 번 더.',
      lines: polite
        ? [line('쪽문 안이에요. 숨었다가 갇혔어요. 본문 안쪽엔 아직 사람들이 더 남아 있어요.', 'voice'), line('…사수가 아니라 사람이 맞으면, 제가 두드린 대로 답해 주세요.', 'voice')]
        : [line('쪽문 안이야. 숨었다가 갇혔어. 본문 안쪽엔 아직 사람들이 더 남아 있어.', 'voice'), line('…사수가 아니라 사람이 맞으면, 내가 두드린 대로 답해 줘.', 'voice')],
      actions: [edge('knock', '같은 박자로 두드린다', 'answer', 'door'), edge('water', '물병을 문틈으로 밀어 준다', 'answer', 'bottle')] },
    answer: { chapter: '처음 나눈 것', title: state.response === 'water' ? '기침이 멎었다.' : '두드림이 돌아온다.', shot: state.response === 'water' ? 'water' : 'knock',
      sound: state.response === 'water' ? '물을 삼키는 소리. 한결 고른 숨.' : '같은 박자. 이번에는 조금 또렷하게.',
      lines: polite
        ? [line(state.response === 'water' ? '살겠어요… 저는 연이에요. 누구인지도 모를 텐데 먼저 손을 내밀어 줘서 고마워요.' : '들었어요. 저는 연이에요. 같은 박자로 답해 준 건 처음이에요.', 'yeon'), line('문고리는 당기지 마세요! 손잡이 위에 묶인 종줄을 보세요.', 'yeon')]
        : [line(state.response === 'water' ? '살겠다… 나는 연이야. 누구인지도 모를 텐데 먼저 손을 내밀어 줘서 고마워.' : '들었어. 나는 연이야. 같은 박자로 답해 준 건 네가 처음이야.', 'yeon'), line('문고리는 당기지 마! 손잡이 위에 묶인 종줄을 봐.', 'yeon')],
      actions: [edge('latch', '종줄을 따라 시선을 올린다', 'warning', 'rope')] },
    warning: { chapter: '금지된 거리', title: '문을 열면, 종이 울린다.', shot: 'warning', sound: '팽팽해지는 줄. 작은 종이 낮게 한 번 울린다.',
      lines: [line('검을 내려놔! 종이 울렸는데… 왜 넌 굳지 않지?! 줄이 끝까지 당겨지면 본문 쌍종까지 울린다!', 'archer'), line('…종소리가 들리는데도 몸이 안 멈춰. 줄을 고정하면 본문 종은 안 울린다는 거네. 그럼 저 사수 옆까지만 가면 돼.', 'fighter')],
      actions: [edge('approach', '검을 들고 사수를 마주한다', 'battle', 'archer')] },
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
  const polite = ['karna', 'sera', 'ines'].includes(f.id);
  const closing = line(closingLine(state));
  const scenes = [
    { chapter: '첫 번째 사선', title: '한 걸음의 시작', shot: 'face', sound: '화살촉이 어깨 높이에서 멈춘다.',
      lines: [line('스무 걸음이야. 그 무기로는 닿지도 않아. 더 오지 마.', 'archer'), line('화살을 받아내면서 걸어 들어가! 사수 옆 쇠고리에 줄을 걸어야 종이 멈춰.', 'yeon'), line('몸이 먼저 궤적을 읽고 있다. …해보지.', 'fighter')], action: '무기를 들어 올린다' },
    { chapter: '막아낸 틈', title: '몸이 먼저 아는 틈', shot: water ? 'signal-water' : 'signal-knock', sound: water ? '물병을 내려놓고 걸쇠를 받치는 소리.' : '문 안에서 다시, 같은 박자.',
      lines: [line(polite
        ? (water ? '물병, 꼭 돌려드려야 하니까 무사히 오세요!' : '똑, 똑… 똑. 들리세요? 저도 안쪽에서 버틸게요.')
        : (water ? '물병, 꼭 돌려줘야 하니까 무사히 와!' : '똑, 똑… 똑. 들리지? 나도 안쪽에서 버틸게.'), 'yeon'),
      line('다음 시위를 거는 찰나에 거리를 좁힌다. 이 몸은 그 박자를 알고 있어.', 'fighter')], action: '받아내고, 다가간다' },
    { chapter: '가까워져야 보이는 것', title: '그의 발목도 묶여 있다.', shot: 'ankle', sound: '쇠테가 당겨지고 종추가 흔들린다.',
      lines: [line('더 가까이 오지 마! 내가 안 쏘면 저 종이 대신 울리고, 내 발목의 쇠테도—', 'archer'), line('발목이 묶여 있었나. 그렇다면 더 빨리 끝내 주지.', 'fighter'), line('안쪽 걸쇠는 내가 받칠게! 붉은 화살만 조심해!', 'yeon')], action: '두 화살을 넘어간다' },
    secured ? { chapter: '함께 버티는 무게', title: '줄은 이제 움직이지 않는다.', shot: 'secured', sound: water ? '연이 걸쇠를 받친다. 줄이 고정된다.' : '똑, 똑… 똑. 같은 박자에 줄이 고정된다.',
      lines: [line('잡았어! 이제 줄을 끊어도 종은 안 울려!', 'yeon'), line('잠깐… 그 검의 문양, 설마—', 'archer')], action: '풀려난 마지막 화살을 막는다' }
      : { chapter: '마지막 한 뼘', title: '먼저, 종줄을 고정한다.', shot: 'cooperate', sound: '연이 버티는 걸쇠. 팽팽한 줄.',
        lines: [line(`스무 걸음이 한 걸음이 됐다. ${weapon}${subjectParticle(weapon)} 닿는다.`), line(polite
          ? (water ? '제가 셀게요. 하나, 둘… 지금 걸어 주세요!' : '아까 그 박자에 맞춰 주세요. 제가 먼저 두드릴게요.')
          : (water ? '내가 셀게. 하나, 둘… 지금 걸어!' : '아까 그 박자에 맞춰. 내가 먼저 두드릴게.'), 'yeon')], action: '연과 함께 종줄을 고정한다' },
    { chapter: '울리지 않은 종', title: '그 기사단은 끝났는데', shot: water ? 'reunion-water' : 'reunion-knock', sound: '끊어진 줄. 열린 문. 가까이서 들리는 숨.',
      lines: [line(polite
        ? (water ? '빈 물병, 돌려드릴게요. 손 떨리는 건… 저만 그런가요?' : '똑, 똑… 똑. 이제 얼굴 보고 답하네요. 아직도 손이 떨려요.')
        : (water ? '빈 물병, 돌려줄게. 손 떨리는 건… 나만 그런가?' : '똑, 똑… 똑. 이제 얼굴 보고 대답하네. 아직도 손이 떨려.'), 'yeon'),
      line('…내 손도 아직 얼얼해. 그런데 저 사수가 내 검을 보고 멈칫했어.', 'fighter'),
      line('…그 기사단은 그날 밤 끝났는데. 어째서 그 검이 여기서 다시…', 'archer')], action: '연이 펼친 지도를 본다' },
    { chapter: '다음 사선', title: '관문 너머로', shot: 'map', sound: '젖은 지도가 펼쳐진다. 비는 조금 잦아든다.',
      lines: [line('난 여기 남을게. 본문은 아직 쌍종이 막고 있어. 안쪽 사람들도, 이 사수도 일으켜야지.', 'yeon'),
        line(water ? '이 지도 여백에 앞길 메모도 적어 뒀어. 본문으로 가 줘. 문 너머에서 누가 기침하면, 오늘처럼 물부터 건네 줘.' : '이 지도 여백에 앞길 메모도 적어 뒀어. 본문으로 가 줘. 문 너머에서 누가 숨죽이고 있으면, 오늘처럼 먼저 두드려 줘.', 'yeon'),
        line('알겠다. 이 검이 누구의 것이었는지도, 관문 너머에 답이 있겠지.', 'fighter'), closing], action: '지도를 받아 잿빛 국경으로' },
  ];
  const base = scenes[index];
  const story = FIGHTER_STORIES[f.id];
  if (!story) return base;
  // Keep the visible choice's immediate payoff and the physical staging of the rope.
  if (index === 4) return { ...base, ...story.reunion, lines: [base.lines[0], ...story.reunion.lines] };
  if (index === 5) return { ...base, ...story.map, lines: [...story.map.lines, closing] };
  if (index === 3 && !secured) return base;
  const exchange = story.exchanges[index];
  return { ...base, ...exchange, ...(index <= 1 ? { lines: [base.lines[0], ...exchange.lines] } : {}) };
}
