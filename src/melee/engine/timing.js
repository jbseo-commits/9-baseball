// 타이밍 패링 시험판 (?timing=1, 작가 요청 2026-12-25 "리듬게임처럼, 정확한 타이밍이면 화려한 공격 아니면 막기만").
// 두 규칙을 비교한다. 숫자는 모두 가안이고, 주소에 timing이 없으면 아무것도 바뀌지 않는다.
//   pure   작가 방식: 카드와 상관없이 같은 판정. 맞추면 화려한 패링, 아니면 막기만
//   cards  카드 방식: 카드의 패링 확률이 판정 너비. 완벽하면 화려한 패링, 좋음이면 보통 패링, 정밀 받기는 늘 패링
export const TIMING_RULES = Object.freeze({
  pure: { name: '감각', text: '맞추면 화려한 패링, 아니면 막기만' },
  cards: { name: '카드', text: '패링 확률이 높은 카드일수록 판정이 넓다' },
  off: { name: '자동', text: '지금 방식. 확률로 패링한다' },
});
export const LATE = .08; // 닿은 뒤에 봐주는 시간(초). 이보다 늦으면 이미 막은 것이다
export const PERFECT = .05;
export const REACH = .4; // 이보다 이르게 누른 것은 헛손질로 세지 않는다
const PURE = .11;

/** 이 화살은 눌러서 패링할 수 있나: 카드로 가렸고, 바닥 공격이나 관통탄이 아니다. */
export const timed = shot => !!shot.covered && !shot.ground && !shot.red;

/** 성공으로 쳐 주는 앞쪽 폭(초) */
export const windowOf = (rule, chance = 0) => rule === 'pure' ? PURE : Math.round((.06 + .14 * Math.min(1, chance)) * 1000) / 1000;

/** offset: 닿는 순간과의 차이(초). 이르면 음수. 'perfect' | 'good' | 'miss' */
export function grade(rule, offset, chance) {
  const wide = windowOf(rule, chance);
  if (offset < -wide || offset > Math.min(wide, LATE)) return 'miss';
  return Math.abs(offset) <= PERFECT ? 'perfect' : 'good';
}

/** 누른 결과가 정하는 막기: { kind, showy } */
export function timedDefense(rule, mark, chance) {
  const hit = mark === 'perfect' || mark === 'good';
  if (rule === 'pure') return { kind: hit ? 'parry' : 'guard', showy: hit };
  return { kind: hit || chance >= 1 ? 'parry' : 'guard', showy: mark === 'perfect' };
}

/** 지금 누른 것이 어느 화살인가. targets: [{ shot, offset, chance }] 중 아직 판정하지 않은 것 */
export function pickTarget(targets) {
  return targets.filter(x => x.offset >= -REACH && x.offset <= LATE).sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset))[0] ?? null;
}
