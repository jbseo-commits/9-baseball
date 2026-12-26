import { RESERVES } from '../engine/focus.js';

// 2장 모닥불의 말 (가안). 연은 검사에게 반말, 리브에게 존댓말을 쓴다. 사수는 누구에게나 짧게 말한다.
// 새 이름은 한 장면에 둘까지만 붙인다. 정하지 않은 설정(나의 정체, 전생, 나루, 연의 정체)은 건드리지 않는다.
export const ARCHER_NAME = '관문의 사수';
const pair = (hero, liv) => ({ hero, liv });

const SCENES = {
  pile: { title: '이 몸이 아는 것', lines: {
    hero: [['나', '검사는 자면서도 손을 움직인다. 세어 보니 열 가지 동작이 되풀이된다.']],
    liv: [['나', '리브는 자면서도 손을 움직인다. 세어 보니 열 가지 동작이 되풀이된다.']] } },
  deck: { title: '두 가지 싸움', lines: {
    hero: [['검은 검사', '꿈에서 두 번 싸웠다. 둘 다 내 손이었어. …넌 어느 쪽이 나 같나?']],
    liv: [['리브', '꿈에서 두 번 싸웠어. 둘 다 내 손이었는데, 넌 어느 쪽이 좋아?']] } },
  range: { title: '빚은 갚는다', lines: {
    hero: [[ARCHER_NAME, '발목 풀어 준 빚은 갚는다. 천천히 쏴 줄 테니 막아 봐. 촉은 뭉툭하게 갈았어.'], ['검은 검사', '좋다. 덤벼.']],
    liv: [[ARCHER_NAME, '발목 풀어 준 빚은 갚는다. 천천히 쏴 줄 테니 막아 봐. 촉은 뭉툭하게 갈았어.'], ['리브', '살살 부탁해요!']] } },
  break: { title: '박자를 끊는 법', lines: {
    hero: [[ARCHER_NAME, '쓸 만하군. 더 쏘고 싶으면 ‘연습·도전’으로 와. 그런데 큰 문 순찰대는 나랑 달라. 저마다 버릇이 있어.'], [ARCHER_NAME, '이름이 뜨면 그것부터 읽어. 첫 발을 제대로 끊으면 뒤가 멈춘다. 흉내 내 볼 테니 봐.']],
    liv: [[ARCHER_NAME, '쓸 만하군. 더 쏘고 싶으면 ‘연습·도전’으로 와. 그런데 큰 문 순찰대는 나랑 달라. 저마다 버릇이 있어.'], [ARCHER_NAME, '이름이 뜨면 그것부터 읽어. 첫 발을 제대로 끊으면 뒤가 멈춘다. 흉내 내 볼 테니 봐.']] } },
  trade: { title: '무엇을 내줄까', lines: {
    hero: [[ARCHER_NAME, '순찰대에서 본 동작 셋이다. 하나만 가져가. 대신 손에 남는 동작 하나는 버려.']],
    liv: [[ARCHER_NAME, '순찰대에서 본 동작 셋이다. 하나만 가져가. 대신 손에 남는 동작 하나는 버려.']] } },
  rest: { title: '불가의 세 밤', lines: {
    hero: [['연', '내일은 큰 문이야. 오늘 밤은 어떻게 보낼래?']],
    liv: [['연', '내일은 큰 문이에요. 오늘 밤은 어떻게 보내실래요?']] } },
  leave: { title: '불이 잦아든다', lines: {
    hero: [['연', '오늘 나눈 이야기는 내가 적어 둘게. 돌아오면 같이 읽자.']],
    liv: [['연', '오늘 나눈 이야기는 제가 적어 둘게요. 돌아오면 같이 읽어요.']] } },
};
export const nightScene = (id, fighter) => ({ title: SCENES[id].title, lines: SCENES[id].lines[fighter === 'liv' ? 'liv' : 'hero'] });

/** 더미를 넘길 때마다 한 줄. fatigue: 이번에 다시 섞이며 잃은 체력 */
export function pileLine({ deck, fatigue }, turns) {
  if (fatigue) return `열 가지를 다 썼다. 처음부터 다시 섞이고, 숨이 차서 체력이 ${fatigue} 깎인다. 길게 싸울수록 더 깎인다.`;
  return turns ? `쓴 동작은 버린다. 아직 ${deck}가지가 남았다.` : '한 번에 셋이 떠오르고, 쓸 수 있는 기력도 셋이다.';
}

// 과녁의 합마다 사수가 하는 말. 앞 합이 어땠는지에 먼저 답한다.
const SHOTS = {
  gather: () => '양팔이다. 막아 봐.',
  spend: ({ reserve, was, watch }) => `${was === false ? '떨림이 덜 찼군. 내가 채워 줬다.' : '막은 떨림이 무기에 남았지?'} 그게 ${reserve}다. ${watch ? '이번엔 저걸 실어서 받을 거야.' : `위의 ‘${reserve}’를 누르고 받아 봐.`}`,
  floor: ({ watch }) => `이번엔 발밑이 울린다. 막지 말고 비켜.${watch ? '' : ' ‘장판 회피’를 골라.'}`,
  precise: () => '첫째 버릇. 첫 발을 정밀 받기로 끊어.',
  connect: ({ was }) => `${was ? '봤지? 뒤가 멈췄어.' : '놓쳤군. 괜찮아.'} 둘째. 첫 발을 나란히 이은 방어로 막아.`,
  evade: ({ was }) => `${was ? '그거야.' : '아깝군.'} 셋째. 첫 발이 바닥이면 비켜서 끊어.`,
  open: () => '끊으면 다음 턴에 이렇게 틈이 난다. 지금 베어!',
};
export function rangeLine(id, { was, fighter, watch }) {
  return SHOTS[id]({ was, watch, reserve: RESERVES[fighter].name });
}
export const TAP_LINE = '화살이 닿는 순간 화면을 누르면 되받아친다.';

/** 흙바닥에 그린 동작이 무엇을 내주고 무엇을 얻는지 한마디로 */
export function cardPrice({ strike, hpCost, exhaust, stack }, axis) {
  return [strike && '막지 않고 먼저 친다', hpCost && '피를 내고 힘을 얻는다', exhaust && '한 번 쓰면 사라진다', stack && `${axis}이 무기에 쌓인다`.replace('가시이', '가시가')].filter(Boolean);
}
export const AXIS = pair('검흔', '가시');
export const REST = {
  rest: ['그냥 잔다', '1막의 야영을 아껴 둔다'], upgrade: ['날을 간다', '동작 하나를 단련한다'], remove: ['불에 태운다', '동작 하나를 버린다'],
};
