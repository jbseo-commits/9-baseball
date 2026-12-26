// 예전에 패링 확률을 올리던 효과를 손으로 패링하는 규칙의 말로 옮긴다 (engine/timing.js). 5%p마다 반격 +1, 최대 +6 (가안)
export const TOUCH_CAP = 6;
export const touchGain = bonus => Math.max(0, Math.min(TOUCH_CAP, Math.round(bonus * 20)));
/** '이 범위' + 0.12 -> '이 범위를 맞추면 반격 +2' */
export const touchText = (where, bonus) => `${where} 맞추면 반격 +${touchGain(bonus)}`;
