// 몬스터 기믹의 공용 도구 (작가 2026-12-26: "모든 몬스터 및 엘리트 보스들이 특별한 기믹이 있게").
// 이번 턴 공격은 늘 모두 보인다. 그래서 기믹은 숨기는 것이 아니라, 내가 한 일이 다음 공격을 바꾸는 것이다.
//
// 규칙 하나는 순수 함수 둘이다. 상태에는 숫자와 배열만 남고(enemy.rule), 함수는 id로 찾는다.
//   plan(ctx)  지금 기억으로 이번 공격을 짠다 → { move, beats, note, tone, armor, break, fixed, retreat, gauge, marks, fx }
//   learn(ctx, r)  이번 턴에 있었던 일로 다음 기억을 만든다 → { ...기억, push, bind, heal }
import { createCursor, seedFrom } from '../rng.js';
import { ZONES, isOrthogonal } from '../zones.js';

export const s = (zone, power = 0) => ({ kind: 'straight', zones: [zone], power });
export const a = (zone, power = 0) => ({ kind: 'arc', zones: [zone], power });
export const p = (zone, power = 0) => ({ kind: 'pierce', zones: [zone], power });
export const g = (...zones) => ({ kind: 'ground', zones: zones.flat() });
export const native = (source = 0, power = 0) => ({ kind: 'native', source, power });
/** 한 자세에서 이어 쏘는 연사. gaps: 앞 발과의 사이(초), power: 발마다 더하는 피해, red: 관통인 순번 */
export const burst = (zones, { gaps = .2, power = 0, red } = {}) => ({ kind: 'burst', zones, gaps, power, red });
/** 한 발의 힘을 여러 조각이 나눠 갖는다 */
export const shards = (zones, power = 0) => ({ kind: 'burst', zones, gaps: .15, power, split: true });
/** 나갔다가 돌아오며 또 친다 */
export const back = (out, home, power = 0) => ({ kind: 'back', zones: [out, home], power: [0, power] });

export const row = z => Math.floor(z / 3), col = z => z % 3;
export const cell = (r, c) => r * 3 + c;
export const mirror = z => cell(row(z), 2 - col(z));
export const flip = z => cell(2 - row(z), col(z));
export const beside = z => ZONES.map(x => x.id).filter(x => isOrthogonal(x, z));
export const word = z => ZONES[z].short;
export const words = list => [...new Set(list)].map(word).join(', ');
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const uniq = list => [...new Set(list)];

/** 쌓이는 눈금을 되돌리는 힘: 패링 하나에 한 칸, 패링이 없어도 모두 막으면 한 칸. 패링이 유일한 답이 되지 않게 한다 */
export const calm = r => Math.min(3, r.parries.length || (r.perfect ? 1 : 0));

/** 열린 틈: 약한 한 발만 오고, 내가 준 피해는 1.5배다 */
export const open = (zone, note, more = {}) => ({ beats: [s(zone, -4)], tone: 'open', armor: 1.5, note, ...more });

/** 전투와 턴에 묶인 뽑기. 같은 전투는 다시 해도 같은 순서다. */
export function dice(state) {
  const { seed, encounter } = state;
  const cursor = (k, salt) => createCursor(seedFrom(`${seed}:${encounter.id}:rule:${salt}:${k}`));
  return {
    at: (k, list, salt = 0) => list[cursor(k, salt).int(list.length)],
    /** 서로 다른 부위 count개 */
    spread: (k, count, from = [0, 1, 2, 3, 4, 5, 6, 7, 8], salt = 0) => {
      const cur = cursor(k, 'spread' + salt), left = [...from], out = [];
      while (left.length && out.length < count) out.push(...left.splice(cur.int(left.length), 1));
      return out;
    },
  };
}
