// 첫 전투 실행 무대의 계산만 모은 곳. Pixi 없이 시험한다. 좌표는 480x270 화면 기준, 각도는 라디안.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = u => u * u * (3 - 2 * u);

/** 어두워질 때는 빠르게, 계획으로 돌아올 때는 조금 느리게. */
export function easeMix(mix, on, dt, reduced = false) {
  if (reduced) return Number(on);
  return clamp(mix + (on ? dt / .16 : -dt / .28));
}

export const PULL = Object.freeze({ wide: .74, tall: .92, foot: 222 });

/**
 * 카메라 뒤에 붙는 축소. 배경은 그대로 두고 전투면만 바닥선을 축으로 줄여, 같은 성문 앞에서 몸이 작아지고
 * 빈 공간이 넓어진다. mix 0이면 받은 값을 그대로 돌려준다.
 */
export function pullback({ z, x, y }, mix, tall = false) {
  const k = 1 + ((tall ? PULL.tall : PULL.wide) - 1) * smooth(mix);
  return { z: z * k, x: 240 + (x - 240) * k, y: PULL.foot + (y - PULL.foot) * k };
}

/** 가까운 풀과 사슬도 함께 어두워진다. */
export function sceneTint(mix) {
  const channel = to => Math.round(255 + (to - 255) * mix);
  return channel(58) * 65536 + channel(40) * 256 + channel(52);
}

// 궤적 한 개: 중심에서 r 거리의 초승달(arc) 또는 곧은 쐐기(line). delay/life는 초.
const arc = (r, from, to, thick, more) => ({ type: 'arc', r, from, to, thick, squash: 1, tilt: 0, delay: 0, life: .34, ...more });
const line = (angle, back, front, thick, more) => ({ type: 'line', angle, back, front, thick, delay: 0, life: .3, ...more });

export const SHARD_LIFE = .95;
export const BLOWS = Object.freeze({
  // 칼이 화살을 받아내는 순간: 몸보다 큰 금빛 초승달이 적 쪽으로 열린다
  parry: { ink: 0x3a1206, color: 0xffb43c, core: 0xfff6d2, shards: 15, aim: -.35, spread: 1.5, speed: 300,
    cuts: [arc(88, -2.35, .98, 34, { squash: .8, tilt: -.3, lead: -26 }), arc(104, 1.35, 3.0, 12, { squash: .62, lead: -26, delay: .04, life: .3 }), line(-.12, 128, 205, 9, { life: .2 })] },
  guard: { ink: 0x0a1626, color: 0x6fb4dc, core: 0xeefcff, shards: 8, aim: -.5, spread: 1.7, speed: 210,
    cuts: [arc(84, -1.35, .95, 19, { squash: .95, life: .26 }), line(.08, 72, 96, 6, { life: .16 })] },
  // 받은 영상으로 막을 때: 큰 자취는 그림에 있다. 패링은 불꽃 조각만, 가드는 날에 부딪힌 짧은 빛만 남긴다
  swat: { ink: 0x3a1206, color: 0xffb43c, core: 0xfff6d2, shards: 15, aim: -.35, spread: 1.5, speed: 300, cuts: [] },
  brace: { ink: 0x0a1626, color: 0x6fb4dc, core: 0xeefcff, shards: 7, aim: -.5, spread: 1.7, speed: 190,
    cuts: [line(1.35, 26, 30, 7, { life: .15 }), line(.08, 30, 44, 4, { life: .13 })] },
  // 되돌린 화살이 지나는 길
  reply: { ink: 0x2a0c08, color: 0xff9a34, core: 0xfff2c6, shards: 0, aim: 0, spread: 0, speed: 0,
    cuts: [line(0, 60, 300, 17, { life: .3, grow: .11 }), line(0, 20, 250, 6, { life: .4, delay: .03, shift: 15 }), line(0, 40, 220, 4, { life: .4, delay: .05, shift: -13 })] },
  // 맞은 자리: 교차하는 큰 베기 둘
  // 큰 면은 몸 뒤에 두고 심지 하나만 몸을 지난다. 피해 숫자와 적의 자세가 가려지지 않는다
  strike: { ink: 0x3b0410, color: 0xff3d3a, core: 0xfff0dc, shards: 18, aim: -.2, spread: 1.25, speed: 340,
    cuts: [line(-.62, 120, 150, 24, { life: .34 }), line(-.62, 84, 120, 5, { over: true, life: .16 }), line(.42, 105, 175, 18, { delay: .055, life: .36 }), arc(96, -1.25, 1.2, 15, { delay: .03, life: .3 })] },
  // 찌른 자리: 몸을 지나 뒤로 곧게 빠진다. 고리(chain-fx.js pierceRings)가 주인공이라 가늘게 둔다
  pierce: { ink: 0x3b0410, color: 0xff3d3a, core: 0xfff0dc, shards: 12, aim: 0, spread: .5, speed: 360,
    cuts: [line(0, 40, 210, 13, { life: .26, grow: .07 }), line(0, 10, 150, 4, { life: .3, delay: .03, shift: 17 }), line(0, 20, 130, 4, { life: .3, delay: .05, shift: -15 })] },
  // 칼이 지나간 자취가 이미 그림에 있는 베기 (일도양단): 궤적을 겹쳐 긋지 않고 조각만 튄다
  cleft: { ink: 0x3b0410, color: 0xff3d3a, core: 0xfff0dc, shards: 20, aim: .5, spread: 1.1, speed: 360, cuts: [] },
  lunar: { ink: 0x140c30, color: 0x8f74ff, core: 0xf6f0ff, shards: 14, aim: 0, spread: .6, speed: 380, cuts: [] },
  gleam: { ink: 0x2a1606, color: 0xe8ac45, core: 0xfff0bd, shards: 20, aim: .3, spread: 1.2, speed: 340, cuts: [] },
  // 리브가 벤 자리: strike와 tap의 금빛
  reap: { ink: 0x2a1606, color: 0xe8ac45, core: 0xfff0bd, shards: 18, aim: -.2, spread: 1.25, speed: 340,
    cuts: [line(-.62, 84, 120, 5, { over: true, life: .16 }), arc(96, -1.25, 1.2, 15, { delay: .03, life: .3 })] },
  prick: { ink: 0x2a1606, color: 0xe8ac45, core: 0xfff0bd, shards: 9, aim: -.2, spread: 1.1, speed: 260,
    cuts: [line(-.62, 58, 76, 12, { life: .2 }), line(-.62, 44, 62, 3, { over: true, life: .1 })] },
  // 받아치기의 접촉: 작고 짧게 긋는다. 가장 큰 빛은 센 공격의 몫이고, 맞는 자세가 가려지면 안 된다
  tap: { ink: 0x3b0410, color: 0xff3d3a, core: 0xfff0dc, shards: 9, aim: -.2, spread: 1.1, speed: 260,
    cuts: [line(-.62, 58, 76, 12, { life: .2 }), line(-.62, 44, 62, 3, { over: true, life: .1 })] },
  // 약하게 맞은 자리. 움찔하는 자세가 보이도록 몸보다 작게 긋는다
  nick: { ink: 0x21040a, color: 0xc81f33, core: 0xffd9cb, shards: 6, aim: Math.PI + .25, spread: 1, speed: 210,
    cuts: [line(.2, 66, 46, 10, { life: .18 }), line(.2, 44, 34, 3, { over: true, life: .1 })] },
  hurt: { ink: 0x21040a, color: 0xc81f33, core: 0xffd9cb, shards: 13, aim: Math.PI + .25, spread: 1.1, speed: 270,
    cuts: [line(.2, 150, 110, 17, { life: .2 }), line(.2, 96, 80, 4, { over: true, life: .1 }), line(-.5, 70, 80, 8, { delay: .03, life: .17 })] },
  loose: { ink: 0x120a10, color: 0xe8b98a, core: 0xfff3dd, shards: 0, aim: 0, spread: 0, speed: 0,
    cuts: [line(0, 40, 190, 7, { life: .2, grow: .07 })] },
  heavyLoose: { ink: 0x2b0408, color: 0xff3a2c, core: 0xffe3c2, shards: 7, aim: Math.PI, spread: .8, speed: 240,
    cuts: [line(0, 90, 270, 21, { life: .3, grow: .08 }), arc(70, 2.2, 4.1, 12, { life: .28 })] },
  dash: { ink: 0x07131c, color: 0x79c9d6, core: 0xf0ffff, shards: 9, aim: Math.PI - .3, spread: .7, speed: 190,
    cuts: [line(0, 210, 60, 12, { life: .4 }), line(0, 170, 40, 5, { life: .44, shift: -34, delay: .03 }), line(0, 190, 20, 4, { life: .46, shift: 22, delay: .05 })] },
  // 붉은 창이 되어 파고드는 길
  rush: { ink: 0x3b0410, color: 0xff3d3a, core: 0xfff0dc, shards: 9, aim: Math.PI - .3, spread: .7, speed: 210,
    cuts: [line(0, 210, 60, 10, { life: .34 }), line(0, 170, 40, 4, { life: .38, shift: -30, delay: .03 }), line(0, 190, 20, 4, { life: .4, shift: 24, delay: .05 })] },
  // 리브의 달리기: 영상처럼 금빛으로
  sprint: { ink: 0x2a1606, color: 0xd9993c, core: 0xffe9ad, shards: 9, aim: Math.PI - .3, spread: .7, speed: 190,
    cuts: [line(0, 210, 60, 12, { life: .4 }), line(0, 170, 40, 5, { life: .44, shift: -34, delay: .03 }), line(0, 190, 20, 4, { life: .46, shift: 22, delay: .05 })] },
});

/** 화면 신호 하나가 낳는 궤적. points는 무대가 읽은 현재 접점들(세계 좌표). 모르는 신호는 빈 목록이다. */
export function blowsFor(c, { ward, enemy, bow, hero } = {}) {
  if (c.type === 'contact') {
    if (c.kind === 'parry' && ward) return [{ kind: c.film ? 'swat' : 'parry', ...pick(ward) }];
    if (c.kind === 'guard' && ward) return [{ kind: c.film ? 'brace' : 'guard', ...pick(ward) }];
    return c.kind === 'hit' && hero ? [{ kind: c.lethal || c.red || c.playerDamage >= 15 ? 'hurt' : 'nick', ...pick(hero) }] : [];
  }
  if (c.type === 'arrow' || c.type === 'ordnance') {
    if (c.back) return ward && enemy ? [{ kind: 'reply', ...pick(ward), angle: aim(ward, enemy) }].map(turned) : [];
    return bow && hero ? [turned({ kind: c.red ? 'heavyLoose' : 'loose', ...pick(bow), angle: aim(bow, hero) })] : [];
  }
  if (c.type === 'outline' && c.kind !== 'finisher') return enemy ? [{ kind: c.pierce ? 'pierce' : c.drawnArc ? c.drawnArc === 'gold' ? 'gleam' : c.drawnArc === 'moon' ? 'lunar' : 'cleft' : c.kind === 'counter' ? c.gold ? 'prick' : 'tap' : c.gold ? 'reap' : 'strike', ...pick(enemy) }] : [];
  if (c.type === 'dash' && c.who !== 'archer') return hero ? [{ kind: c.rush ? 'rush' : c.sprint ? 'sprint' : 'dash', ...pick(hero) }] : [];
  return [];
}
const pick = ({ x, y }) => ({ x, y });
const aim = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const turned = ({ angle, ...blow }) => ({ ...blow, dir: angle });

/**
 * 나이 age인 궤적의 다각형 셋(잉크 테두리, 색, 흰 심)과 투명도. 끝났거나 아직이면 null.
 * dir은 숫자 1(기본 방향) 또는 진행 각도.
 */
export function cutShape(cut, age, dir = 1) {
  const t = age - cut.delay;
  if (t < 0 || t >= cut.life) return null;
  const turn = dir === 1 ? 0 : dir;
  const grow = clamp(t / (cut.grow ?? .055));
  const fade = clamp((t - .07) / (cut.life - .07));
  // 처음 두 장면은 꽉 찬 덩어리, 뒤로 갈수록 꼬리부터 얇게 찢긴다
  const thick = cut.thick * (1 - fade ** 1.6);
  const alpha = 1 - fade ** 3;
  const draw = cut.type === 'arc' ? crescent : wedge;
  return {
    edge: draw(cut, turn, grow, fade, thick + 5), body: draw(cut, turn, grow, fade, thick),
    core: fade < .62 ? draw(cut, turn, grow, fade, thick * .42) : null, alpha,
  };
}

function crescent(cut, turn, grow, fade, thick) {
  const n = 20, outer = [], inner = [];
  const a0 = cut.from + (cut.to - cut.from) * fade * .55;
  const a1 = cut.from + (cut.to - cut.from) * Math.max(.3, 1 - (1 - grow) ** 2);
  const r = cut.r * (1 + .16 * fade);
  const spin = turn + cut.tilt;
  const push = (list, a, d) => {
    const x = Math.cos(a) * d, y = Math.sin(a) * d * cut.squash;
    list.push((cut.lead ?? 0) + x * Math.cos(spin) - y * Math.sin(spin), x * Math.sin(spin) + y * Math.cos(spin));
  };
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = a0 + (a1 - a0) * u;
    // 앞쪽이 두껍고 꼬리가 얇은 칼자국
    const body = thick * Math.sin(Math.PI * u ** 1.7) ** .8;
    push(outer, a, r + body * .3);
    push(inner, a, r - body * .7);
  }
  const back = [];
  for (let i = inner.length - 2; i >= 0; i -= 2) back.push(inner[i], inner[i + 1]);
  return [...outer, ...back];
}

function wedge(cut, turn, grow, fade, thick) {
  const a = turn + (cut.angle ?? 0), c = Math.cos(a), s = Math.sin(a);
  const tail = -cut.back * (1 - .75 * fade) * Math.max(.35, grow), head = cut.front * Math.max(.35, grow) * (1 + .1 * fade);
  const shift = cut.shift ?? 0, half = thick / 2;
  const mid = tail + (head - tail) * .62;
  return [[tail, shift], [mid, shift - half], [head, shift], [mid + 9, shift + half * .7]]
    .flatMap(([x, y]) => [x * c - y * s, x * s + y * c]);
}

/** 파편 하나. 다음 합까지 공중에 남아 앞 타격과 겹친다. 같은 seed는 늘 같은 그림이다. */
export function shardAt(kind, i, age, seed = 0, dir = 1) {
  const r = n => { const v = Math.sin((seed + 1) * 12.9898 + i * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
  const life = .42 + .5 * r(1);
  if (age >= life) return null;
  const turn = dir === 1 ? 0 : dir;
  const a = turn + kind.aim + (r(2) - .5) * 2 * kind.spread, v = kind.speed * (.35 + .75 * r(3));
  const travel = v * (1 - Math.exp(-3.4 * age)) / 3.4;
  const x = Math.cos(a) * travel, y = Math.sin(a) * travel + 150 * age * age;
  const u = age / life, len = (5 + 13 * r(4)) * (1 - u) + 1.5, w = (1.4 + 2.6 * r(5)) * (1 - u) + .6;
  const spin = a + age * (r(6) - .5) * 9;
  const c = Math.cos(spin), s = Math.sin(spin);
  return { alpha: 1 - u ** 3, points: [[-len, 0], [0, -w], [len, 0], [0, w]].flatMap(([p, q]) => [x + p * c - q * s, y + p * s + q * c]) };
}
