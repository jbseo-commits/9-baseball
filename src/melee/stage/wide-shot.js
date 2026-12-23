// 보스전과 첫 전투의 큰 화면 구도 (가안). 적 몸집은 전투 내내 한 비율로 크고, 인물과 배경은 한 장면으로 묶여
// 카메라 하나가 함께 당기고 민다. 계획에서는 다가가고, 결정하면 물러난다. 따로 줄어드는 것은 없다.
// 규칙·거리·시간은 읽기만 한다. QA: ?wide=0

const W = 480, H = 270;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CENTER = 265, FOOT = 226; // 전투면에서 두 사람이 서는 자리의 가운데와 바닥선

// size: 배경에 대한 전투면 크기, grow: 적 몸집, plan: 계획 화면의 카메라 배율. tall*은 폭이 좁은 세로 화면의 값이다.
const boss = (grow, tallGrow) => ({ size: .7, tallSize: .82, grow, tallGrow, plan: 1.25 });
export const SHOTS = Object.freeze({
  opening: { size: .76, tallSize: .9, grow: 1, tallGrow: 1, plan: 1.36 },
  'BELL-B01': boss(1.65, 1.35),
  'KILN-B01': boss(1.8, 1.35),
  'ASH-B01': boss(1.7, 1.4),
});
const ACTION = { far: 1, mid: 1.02, close: 1.06 };
export const LABEL_TOP = 84; // 적 머리 위 글자가 올라갈 수 있는 끝. 그 위에는 공격 순서가 있다

/** 전투 내내 바뀌지 않는 비율. 화면을 돌릴 때만 다시 고른다. */
export const shotFor = (shot, tall = false) => ({
  size: tall ? shot.tallSize : shot.size, grow: tall ? shot.tallGrow : shot.grow, plan: shot.plan,
});

export const actionZoom = distance => ACTION[distance];

/** 커진 몸은 뒤로만 자란다. 주인공과 닿는 앞쪽 윤곽은 제자리에 있다. */
export const growPush = (front, scale, grow) => Math.max(0, -front) * scale * (grow - 1);

/** 전투면의 한 점이 배경 그림에서 놓이는 자리. */
export const onScene = ({ x, y }, { size }) => ({ x: W / 2 + (x - CENTER) * size, y: FOOT + (y - FOOT) * size });

/** 전투면 좌표의 카메라를 배경 좌표로 옮기고 그림 밖이 보이지 않게 막는다. field는 보이는 화면 폭. */
export function sceneCamera({ z, x, y }, shot, field = W) {
  const at = onScene({ x, y }, shot), zoom = Math.max(1, z), hw = field / (2 * zoom), hh = H / (2 * zoom);
  return { z: zoom, x: clamp(at.x, hw, W - hw), y: clamp(at.y, hh, H - hh) };
}

/** 배경에 붙은 전투면의 화면 변환. plane은 배경의 화면 변환이다. */
export function wideView({ z, x, y }, shot) {
  const origin = onScene({ x: 0, y: 0 }, shot);
  return { z: z * shot.size, x: x + origin.x * z, y: y + origin.y * z };
}

/** 베고 지나간 뒤 설 수 있는 오른쪽 끝. 세로 화면은 그 폭이 없다. */
export const shotWidth = ({ size }, tall = false) => tall ? W : CENTER + W / 2 / size;
