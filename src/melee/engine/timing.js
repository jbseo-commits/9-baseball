// 타이밍 패링 (작가 확정 2026-12-26, 감각 방식): 카드로 막은 화살은 늘 막는다. 닿는 순간에 맞춰 누르면 패링하고 반격한다.
// 판정은 카드와 상관없이 모두 같다. 예전에 패링 확률을 올리던 효과는 맞췄을 때의 반격 피해가 된다.
// 확률로 정하던 방식은 설정의 '자동 패링'으로 남는다: timing을 넘기지 않으면 예전 그대로다. 숫자는 모두 가안이다.
import { TUNING } from './content.js';
import { touchGain } from './touch-text.js';

export const WINDOW = .11; // 닿기 전 이만큼(초)부터 성공
export const LATE = .08; // 닿은 뒤에 봐주는 시간(초). 이보다 늦으면 이미 막은 것이다
export const REACH = .4; // 이보다 이르게 누른 것은 헛손질로 세지 않는다

/** 이 화살은 눌러서 패링할 수 있나: 카드로 가렸고, 바닥 공격이나 관통탄이 아니다. */
export const timed = shot => !!shot.covered && !shot.ground && !shot.red;

/** offset: 닿는 순간과의 차이(초). 이르면 음수 */
export const grade = offset => offset >= -WINDOW && offset <= LATE ? 'hit' : 'miss';

/** 맞췄을 때 더해지는 반격 피해: 예전 패링 확률 보너스 5%p마다 1, 확정이던 자리는 가장 크다 */
export const touchBonus = chance => touchGain(chance - TUNING.baseParry);

/** 막은 결과. mark: 'hit' | 'miss' | 'auto'(넘기기: 확률로 정한다) | undefined(안 누름). rolled: 확률로 정했을 때의 결과 */
export function timedDefense(mark, chance, rolled) {
  if (mark === 'hit') return { kind: 'parry', showy: true, bonus: touchBonus(chance) };
  return { kind: chance >= 1 || mark === 'auto' && rolled === 'parry' ? 'parry' : 'guard', showy: false, bonus: 0 };
}

/** 지금 누른 것이 어느 화살인가. targets: [{ shot, offset }] 중 아직 판정하지 않은 것 */
export function pickTarget(targets) {
  return targets.filter(x => x.offset >= -REACH && x.offset <= LATE).sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset))[0] ?? null;
}
