// 결정한 뒤의 큰 화면 구도 (가안). 계획은 부위를 눌러야 하므로 가까이 두고, 합이 오가는 동안만 카메라가 물러난다.
// 가까이 선 주인공은 많이 작아지고 그 뒤의 보스는 덜 작아져, 같은 그림으로 몸집 차이가 드러난다.
// 규칙·거리·시간은 읽기만 한다. mix가 0이면 받은 화면을 그대로 돌려준다. QA: ?wide=0

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = u => u * u * (3 - 2 * u);
const FOOT = 226;
export const LABEL_TOP = 84; // 적 머리 위 글자가 올라갈 수 있는 끝. 그 위에는 공격 순서가 있다

// k: 전투면 축소, grow: 적 몸집. tall은 폭이 좁은 세로 화면의 값이다.
const boss = (grow, tallGrow) => ({ k: .54, tall: .72, grow, tallGrow });
export const SHOTS = Object.freeze({
  opening: { k: .62, tall: .86, grow: 1, tallGrow: 1 },
  'BELL-B01': boss(2.15, 1.5),
  'KILN-B01': boss(2.15, 1.45),
  'ASH-B01': boss(2, 1.5),
});

export const easeShot = (mix, on, dt) => clamp(mix + (on ? dt / .3 : -dt / .42));

/** 지금 프레임의 축소와 적 몸집. 가까이 붙어 이미 커진 적(scale)은 덜 키워 머리가 위쪽 정보에 닿지 않게 한다. */
export function shotAt(shot, mix, tall = false, scale = 0) {
  const u = smooth(mix), full = tall ? shot.tallGrow : shot.grow;
  const grow = Math.max(1, full * Math.min(1, .87 / Math.max(.01, scale)));
  const near = tall ? shot.tall : shot.k, k = 1 + (near - 1) * u;
  // 화면에 보이는 적 크기(k × 몸집)가 고르게 변해야 물러나는 도중 부풀지 않는다
  return { k, grow: Math.max(1, (1 + (near * grow - 1) * u) / k), u };
}

/** 베고 지나간 뒤 설 수 있는 오른쪽 끝. 넓어진 만큼 큰 몸 너머까지 간다. 세로 화면은 그 폭이 없다. */
export const shotWidth = (width, { k }, tall = false) => tall ? width : width / 2 + width / 2 / k;

/** 커진 몸은 뒤로만 자란다. 주인공과 닿는 앞쪽 윤곽은 제자리에 있다. */
export const growPush = (front, scale, grow) => Math.max(0, -front) * scale * (grow - 1);

/** 발을 바닥선에 둔 채 전투면을 줄이고, 두 몸이 차지한 폭을 화면 가운데로 옮긴다. */
export function wideView({ z, x, y }, { k, u }, [left, right]) {
  if (!u) return { z, x, y };
  const zoom = z * k, near = 240 + (x - 240) * k;
  const centred = 240 - (left + right) / 2 * zoom;
  return { z: zoom, x: near + (centred - near) * u, y: FOOT + (y - FOOT) * k };
}
