import { hex } from '../../vendor/pixelfx/core/index.js';

// 연속 베기의 빛 (가안): 모여드는 기, 발밑 고리, 타마다 길게 선 섬광, 갈라진 바닥. 논리 픽셀로 그린다.
const colors = { hero: ['#811332', '#fa294c', '#ffbf8a'], liv: ['#7a4310', '#ffb52e', '#fff3b0'] };
for (const id of Object.keys(colors)) colors[id] = colors[id].map(c => hex(c));
const white = hex('#fffced');
const sat = n => Math.min(1, Math.max(0, n));
const ease = u => 1 - (1 - sat(u)) ** 3;
const TAU = Math.PI * 2;

function ring(p, x, y, rx, ry, color, alpha, width = 1) {
  if (alpha < .02 || rx < 1) return;
  const n = Math.ceil(TAU * Math.max(rx, ry));
  for (let i = 0; i < n; i++) {
    const c = Math.cos(i / n * TAU), s = Math.sin(i / n * TAU);
    for (let j = 0; j < width; j++) p.blend(x + (rx - j) * c, y + (ry - j) * s, color, alpha);
  }
}

// 가운데가 굵고 양 끝이 뾰족한 섬광
function spike(p, angle, length, width, ramp, alpha) {
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let d = -length; d <= length; d += .7) {
    const w = width * (1 - Math.abs(d) / length) ** 1.4;
    for (let j = -Math.floor(w); j <= w; j++) {
      p.blend(d * c - j * s, d * s + j * c, Math.abs(j) < Math.max(1, w * .45) ? white : ramp[1], alpha);
    }
    if (Math.round(d) % 4 === 0) p.glow(d * c, d * s, 5, ramp[1], .3 * alpha);
  }
}

/** 원점은 몸 가운데. 빛줄기와 두 고리가 몸으로 모여든다. */
export const chainCharge = {
  meta: { duration: .6 },
  draw(p, t, { fighter, dur = .44 }) {
    const u = t / dur;
    if (u >= 1) return;
    const ramp = colors[fighter] ?? colors.hero;
    const show = sat(u * 6) * sat((1 - u) * 7);
    p.glow(0, 0, 34 + 30 * u, ramp[1], (.25 + .6 * u) * show);
    for (const [k, r] of [[0, 92], [1, 66]]) ring(p, 0, 4, r - (r - 24 - k * 6) * u, (r - (r - 24 - k * 6) * u) * .94, ramp[1], (.42 + .4 * u) * show, k ? 1 : 2);
    for (let i = 0; i < 34; i++) {
      const a = i * 2.39996, far = 64 + i * 29 % 44;
      const r = far - (far - 18) * ease(sat(u * 1.25 - i % 5 * .05)) ;
      const c = Math.cos(a), s = Math.sin(a) * .92, len = 8 + i % 4 * 3 + 7 * u;
      p.line(c * r, s * r, c * (r + len), s * (r + len), ramp[1], show);
      p.line(c * r, s * r + 1, c * (r + len * .5), s * (r + len * .5) + 1, ramp[2], show);
      p.disc(c * r, s * r, 1.3, i % 3 ? ramp[2] : white, show);
      p.glow(c * r, s * r, 6, ramp[1], .45 * show);
    }
  },
};

/** 원점은 발밑. 연속 베기가 끝날 때까지 바닥에 남는 고리. */
export const chainFloor = {
  meta: { duration: 4 },
  draw(p, t, { fighter, dur }) {
    if (t >= dur) return;
    const ramp = colors[fighter] ?? colors.hero;
    const show = sat(t / .22) * sat((dur - t) / .3);
    const beat = .82 + .18 * Math.sin(t * 17);
    ring(p, 0, 0, 66, 10, ramp[1], .82 * show * beat, 2);
    ring(p, 0, 0, 47, 6.6, ramp[1], .6 * show);
    ring(p, 0, 0, 30, 4, ramp[2], .34 * show * beat);
    p.glowLine(-44, 0, 44, 0, 9, ramp[1], .3 * show * beat);
  },
};

/** 원점은 무기 끝. 섬광이 먼저 서고, 살이 퍼지고, 고리가 넓어진다. */
export const chainHit = {
  meta: { duration: .5 },
  draw(p, t, { fighter, index = 0, last = false, slam = false }) {
    const ramp = colors[fighter] ?? colors.hero;
    const size = last ? 1.3 : 1;
    const flash = sat(1 - t / .15);
    if (flash > 0) {
      const angle = slam ? -.95 : index % 2 ? -1.52 : -1.36;
      spike(p, angle, (62 + 14 * flash) * size, 4.6 * flash * size, ramp, .3 + .7 * flash);
      p.disc(0, 0, 9 * flash * size, white, flash);
      p.glow(0, 0, 30 * size, ramp[1], .6 * flash);
    }
    const open = sat((t - .02) / .14), fade = 1 - sat((t - .06) / .13);
    if (open > 0 && fade > 0) for (let i = 0; i < 26; i++) {
      const a = i * TAU / 26 + (i % 2) * .05, r = 7 + 10 * open;
      const end = (13 + 15 * ease(open) - i % 3 * 3) * size;
      p.line(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * end, Math.sin(a) * end, ramp[2], fade * .9);
    }
    const u = sat(t / .42), r = (10 + 54 * ease(u)) * size;
    ring(p, 0, 0, r, r, ramp[u < .3 ? 2 : 1], (1 - u) * .8, u < .5 ? 2 : 1);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39996, d = (12 + (i * 31 % 40) + 26 * ease(u)) * size;
      p.blend(Math.cos(a) * d, Math.sin(a) * d + 18 * u * u, ramp[1 + i % 2], (1 - u) * .95);
    }
    // 뒤로 흐르는 속도선
    const w = sat(t / .3);
    for (let i = 0; i < 9; i++) {
      const y = -58 + (i * 37 % 88), x = 40 - (i * 53 % 90) - 90 * w;
      const len = 14 + i % 4 * 9;
      p.line(x - len, y, x, y, i % 3 ? ramp[1] : white, .5 * Math.sin(Math.PI * w));
    }
  },
};

/** 원점은 바닥의 접촉점. 달아오른 금이 양옆으로 달리고 불티가 오른다. */
export const chainCrack = {
  meta: { duration: 1.15 },
  draw(p, t, { fighter }) {
    const ramp = colors[fighter] ?? colors.hero;
    const grow = ease(t / .14), fade = sat((1.15 - t) / .55);
    const heat = sat(1 - t / .5);
    for (let b = 0; b < 7; b++) {
      const side = b % 3 === 0 ? -1 : 1, slope = ((b * 5 % 7) - 3) * .055;
      const reach = (side < 0 ? 38 : 74) - b * 5;
      let x = 0, y = 0;
      for (let j = 1; j <= 7; j++) {
        if (j / 7 > grow) break;
        const nx = side * reach * j / 7, ny = slope * Math.abs(nx) + ((b * 13 + j * 7) % 5 - 2) * .9;
        p.line(x, y + 1, nx, ny + 1, ramp[0], .85 * fade);
        p.line(x, y, nx, ny, heat > .55 ? white : ramp[heat > .2 ? 2 : 1], fade);
        x = nx; y = ny;
      }
    }
    p.glowLine(-30 * grow, 0, 66 * grow, 0, 9, ramp[1], (.25 + .5 * heat) * fade);
    const wave = sat(t / .4);
    ring(p, 0, 0, 20 + 88 * ease(wave), 4 + 12 * ease(wave), ramp[2], .7 * (1 - wave));
    for (let i = 0; i < 18; i++) {
      const u = sat((t - i % 6 * .05) / .8);
      if (!u || u === 1) continue;
      p.blend(-34 + i * 41 % 104 + 4 * Math.sin(i + t * 6), -(8 + i * 17 % 52) * u, ramp[1 + i % 2], Math.sin(Math.PI * u));
    }
  },
};

/** 땅에 칼을 꽂은 자리에서 퍼지는 고리 (일섬). 원점은 바닥의 칼끝. 고리가 넓어지고 흙먼지가 밀려난다. */
export const plungeRing = {
  meta: { duration: 1.1 },
  draw(p, t, { fighter }) {
    const ramp = colors[fighter] ?? colors.hero, u = sat(t / .7), open = ease(u), fade = 1 - sat((t - .35) / .6);
    const flash = sat(1 - t / .16);
    if (flash > 0) {
      for (let y = 0; y < 96; y++) {
        const w = 3.4 * flash * (1 - y / 96);
        for (let j = -Math.floor(w); j <= w; j++) p.blend(j, -y, Math.abs(j) < Math.max(1, w * .5) ? white : ramp[1], flash);
      }
      p.glow(0, -20, 40, ramp[1], .6 * flash);
    }
    const rx = 14 + 104 * open, ry = 3 + 15 * open;
    ring(p, 0, 0, rx, ry, u < .25 ? white : ramp[1], .95 * fade, u < .5 ? 3 : 2);
    ring(p, 0, 0, rx * .74, ry * .72, ramp[2], .5 * fade);
    p.glowLine(-rx * .8, 0, rx * .8, 0, 10, ramp[1], .35 * fade);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996, far = .82 + (i % 5) * .06, x = Math.cos(a) * rx * far, y = Math.sin(a) * ry * far;
      const rise = (6 + i * 7 % 15) * Math.sin(Math.PI * sat(t / .95));
      p.disc(x, y - rise, (1 + i % 3) * (1 - u * .5), i % 4 ? dust[i % 2] : ramp[2], .75 * fade);
    }
  },
};
const dust = [hex('#6d5a58'), hex('#a08a80')];
const gold = ['#a8692c', '#f0b84e', '#ffe7a6'].map(c => hex(c));

/** 칼을 하늘로 들었을 때 발밑에서 피어오르는 금빛 (보스 승리). 원점은 발밑. 밝은 하늘 앞에서도 보이게 어두운 테를 두른다. */
export const raiseMotes = {
  meta: { duration: 3.2 },
  draw(p, t) {
    const show = sat(t / .12) * sat((3.2 - t) / .9), sweep = sat(t / .5);
    p.glow(0, -50, 56, gold[1], .45 * show);
    p.glowLine(0, 0, 0, -120 * sweep, 12, gold[1], .4 * show);
    for (let i = 0; i < 48; i++) {
      const life = .9 + (i % 5) * .13, age = t + i * .137, u = (age % life) / life;
      const x = -52 + (i * 41 % 104) + 6 * Math.sin(t * 2.2 + i), y = -2 - (54 + i * 13 % 84) * u;
      const alpha = show * Math.min(1, 1.6 * Math.sin(Math.PI * u)), size = i % 3 ? 1 : 2;
      for (let d = -size; d <= size; d++) {
        p.blend(x + d, y + 1, gold[0], .7 * alpha);
        p.blend(x + d, y, gold[1], alpha);
        p.blend(x, y + d, gold[1], alpha);
      }
      p.blend(x, y, gold[2], alpha);
    }
  },
};

/** 찌르기 직전, 칼끝 한 점으로 기운이 모인다 (상처 베기). 원점은 칼끝. */
export const pierceCharge = {
  meta: { duration: 1 },
  draw(p, t, { fighter, dur }) {
    const u = t / dur;
    if (u >= 1) return;
    const ramp = colors[fighter] ?? colors.hero, show = sat(u * 5);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996, far = 26 + i * 17 % 34, near = far * (1 - ease(sat(u * 1.3 - i % 6 * .05)));
      if (near < 2) continue;
      const x = Math.cos(a) * near, y = Math.sin(a) * near;
      p.blend(x, y, i % 4 ? ramp[1] : ramp[2], show);
      if (i % 3 === 0) { p.blend(x + 1, y, ramp[1], show); p.blend(x, y + 1, ramp[1], show); p.blend(x + 1, y + 1, ramp[1], show); }
    }
    const star = sat((u - .55) / .3) * (1 - sat((u - .9) / .1)); // 다 모이면 십자로 한 번 빛난다
    for (let d = 0; d < 17 * star; d++) {
      const color = d < 5 ? white : ramp[1], alpha = 1 - d / 19;
      p.blend(d, 0, color, alpha); p.blend(-d, 0, color, alpha); p.blend(0, d, color, alpha); p.blend(0, -d, color, alpha);
    }
    p.glow(0, 0, 8 + 12 * u, ramp[1], .5 * show * u);
  },
};

/** 찌른 자리에서 앞으로 뚫고 나가는 고리 셋. 원점은 칼끝, 적은 오른쪽. 센 공격의 빛보다 작게 둔다. */
export const pierceRings = {
  meta: { duration: .55 },
  draw(p, t, { fighter }) {
    const ramp = colors[fighter] ?? colors.hero, fade = 1 - sat((t - .16) / .34);
    const reach = 78 * ease(t / .12), thick = 3 * (1 - sat(t / .3));
    for (let x = -10; x < reach; x++) {
      const w = thick * (1 - Math.max(0, x) / 82);
      for (let j = -Math.floor(w); j <= w; j++) p.blend(x, j, Math.abs(j) < 1 ? white : ramp[1], fade);
    }
    for (const [k, delay] of [[0, 0], [1, .05], [2, .1]]) {
      const u = sat((t - delay) / .4);
      if (!u || u === 1) continue;
      const x = 14 + k * 26 + 22 * ease(u), ry = (50 - k * 13) * ease(sat(u * 2)) + 4;
      ring(p, x, 0, ry * .36, ry, u < .2 ? white : ramp[1], (1 - u ** 2) * .95, u < .6 ? 3 : 2);
    }
    for (let i = 0; i < 12; i++) {
      const u = sat(t / .4), x = -8 - i * 23 % 46 + 96 * ease(u), y = -20 + i * 29 % 41;
      p.line(x, y, x + 7 + i % 3 * 5, y, ramp[1 + i % 2], (1 - u) * .7);
    }
    p.glow(6, 0, 20, ramp[1], .5 * (1 - sat(t / .2)));
  },
};

const amber = ['#7a4a1c', '#d9993c', '#ffe9ad'].map(c => hex(c));

/** 달리는 동안 몸 뒤로 흐르는 속도선 (리브의 돌파). 원점은 몸 가운데. */
export const dashStreaks = {
  meta: { duration: .6 },
  draw(p, t, { dur = .38 }) {
    const show = sat(t / .07) * sat((dur + .08 - t) / .1);
    if (!show) return;
    for (let i = 0; i < 11; i++) {
      const y = -44 + (i * 37 % 83), run = (t * (3.4 + i % 3 * .5) + i * .29) % 1, x = -14 - 74 * run, len = 12 + i * 7 % 22;
      p.line(x - len, y, x, y, amber[i % 4 ? 1 : 2], show * Math.sin(Math.PI * run) * .9);
    }
  },
};

/** 앞발이 바닥을 긁으며 튀는 불꽃. 원점은 앞발 끝, 앞으로 튄다. */
export const skidSparks = {
  meta: { duration: .55 },
  draw(p, t) {
    for (let i = 0; i < 26; i++) {
      const age = t - i % 7 * .022, u = age / (.2 + i % 5 * .05);
      if (age < 0 || u >= 1) continue;
      const speed = 38 + i * 29 % 74, rise = 46 + i * 17 % 78;
      const x = (i % 6 - 3) + speed * age, y = Math.min(0, -rise * age + 250 * age * age), color = amber[u < .4 ? 2 : u < .75 ? 1 : 0];
      p.blend(x, y, color, 1 - u ** 3); p.blend(x - 1, y, color, .8 * (1 - u)); if (i % 3 === 0) p.blend(x - 2, y + 1, amber[1], .6 * (1 - u));
    }
    p.glow(6, -2, 14, amber[1], .7 * (1 - sat(t / .3)));
  },
};

const moonTones = ['#8d8878', '#c9c3ad', '#ece6cf'].map(c => hex(c));
const seas = [[-.35, -.25, .3], [.2, -.45, .2], [.38, .1, .26], [-.1, .3, .22], [-.55, .25, .14], [.1, -.05, .13]];
/** 인물 뒤에 떠오르는 달. 달밤의 찌르기와 달밤의 회전에서만 뜬다. 원점은 달의 가운데. */
export const moonRise = {
  meta: { duration: 3.6 },
  draw(p, t, { dur = 1.2, k = 1 }) {
    const show = sat(t / .25) * sat((dur - t) / .3), r = 46 * k, rise = 10 * (1 - ease(t / .5));
    if (show < .02) return;
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
      const d = Math.hypot(x, y) / r;
      if (d > 1) continue;
      const sea = seas.some(([a, b, s]) => Math.hypot(x / r - a, y / r - b) < s);
      p.blend(x, y + rise, moonTones[d > .93 ? 0 : sea ? 1 : 2], show * .92);
    }
    p.glow(0, rise, r * 1.25, moonTones[1], .3 * show);
  },
};

// 달빛 관통: 칼끝에서 적까지 뻗는 보랏빛 한 줄기. 닿은 자리에 세로로 선 고리와 검은 조각을 남긴다.
const violet = ['#3a2a78', '#7c67d8', '#c4b8ff', '#faf7ff'].map(c => hex(c)), shade = hex('#120d1c');
export const moonBeam = {
  meta: { duration: .5 },
  draw(p, t, { len, drop = 0 }) {
    const u = t / .5, run = sat((t + .02) / .035), fade = 1 - sat((u - .35) / .65);
    if (u >= 1) return;
    const end = Math.round((len + 26) * run), wide = Math.round(7 * (1 - u * .8));
    for (let x = 0; x <= end; x++) {
      const y = Math.round(drop * Math.min(1, x / len)), near = Math.min(1, x / 18, (end - x) / 12 + .2);
      const h = Math.max(0, Math.round(wide * near) - ((x * 7 + Math.floor(t * 40)) % 11 === 0 ? 2 : 0));
      for (let k = -h; k <= h; k++) {
        const d = Math.abs(k) / Math.max(1, h);
        p.blend(x, y + k, violet[d < .3 ? 3 : d < .55 ? 2 : d < .85 ? 1 : 0], fade * (d < .85 ? 1 : .7));
      }
    }
    if (run < 1) return;
    const grow = sat(t / .16), ry = 10 + 22 * grow, rx = 3 + 5 * grow;
    for (let a = 0; a < 72; a++) { // 닿은 자리의 고리 두 겹
      const c = Math.cos(a / 36 * Math.PI), s = Math.sin(a / 36 * Math.PI);
      if (a % 9 < 2) continue;
      p.blend(Math.round(len + c * rx), Math.round(drop + s * ry), violet[2], fade);
      p.blend(Math.round(len - 12 + c * rx * .7), Math.round(drop + s * ry * .6), violet[1], fade * .9);
    }
    for (let i = 0; i < 14; i++) { // 뒤로 흩어지는 검은 조각과 빛
      const v = 60 + (i * 37) % 90, x = Math.round(len + 6 + v * t), y = Math.round(drop + ((i * 23) % 44 - 22) * (.4 + u));
      p.blend(x, y, i % 3 ? violet[3] : shade, fade);
      p.blend(x - 1, y, i % 3 ? violet[1] : shade, fade * .8);
    }
    p.glow(len, drop, 26, violet[1], .8 * fade);
  },
};
