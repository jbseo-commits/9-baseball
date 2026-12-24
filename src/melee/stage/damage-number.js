// 피해 숫자 (작가 확정 2026-12-24, docs/melee/ART-BRIEF.ko.md): 셀수록 크고, 확 커졌다 제 크기로 줄며, 적의 머리 위에 뜬다.
// 글꼴 점을 그대로 늘리면 주변보다 굵은 네모가 섞인다. 모서리를 다듬어 키워 도트 한 칸의 크기를 지킨다.
import { hex } from '../../vendor/pixelfx/core/index.js';
import { rasterText, textWidth } from '../../vendor/pixelfx/core/font.js';
import { inks } from './impact-debris.js';

export const NUMBER_SIZE = Object.freeze({ light: 2, strong: 3, slam: 3 });
const POP = .06;
const edge = hex('#170d14');
const TONES = {
  deal: { top: hex('#ffffff'), body: hex('#e9e2dc'), foot: hex('#b9aeb0') },
  crit: { top: hex('#fffbd6'), body: hex('#ffe34d'), foot: hex('#f0a92b') },
  hurt: { top: hex('#ffd6c8'), body: hex('#ff6f5e'), foot: hex('#c8323c') },
};

const grid = (w, h, at) => ({ w, h, at: (x, y) => x >= 0 && y >= 0 && x < w && y < h && at[y * w + x] === 1, data: at });

// Scale2x / Scale3x: 대각선 이웃이 같을 때만 모서리를 채운다
function scale(src, k) {
  const out = new Uint8Array(src.w * k * src.h * k);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const p = src.at(x, y), b = src.at(x, y - 1), d = src.at(x - 1, y), f = src.at(x + 1, y), h = src.at(x, y + 1);
    const corner = [
      [0, 0, d === b && b !== f && d !== h ? d : p], [k - 1, 0, b === f && b !== d && f !== h ? f : p],
      [0, k - 1, d === h && d !== b && h !== f ? d : p], [k - 1, k - 1, h === f && d !== h && b !== f ? f : p],
    ];
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const c = corner.find(([cx, cy]) => cx === i && cy === j);
      if (c ? c[2] : p) out[(y * k + j) * src.w * k + x * k + i] = 1;
    }
  }
  return grid(src.w * k, src.h * k, out);
}

// 획을 한 칸 두껍게. 테두리에 먹혀 가늘어 보이지 않게 한다
const bold = (m, n) => {
  if (!n) return m;
  const out = new Uint8Array((m.w + n) * m.h);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w + n; x++) if (m.at(x, y) || m.at(x - n, y)) out[y * (m.w + n) + x] = 1;
  return grid(m.w + n, m.h, out);
};

const cache = new Map();
/** 글자 덩어리 한 장: 2·3배는 한 번에, 4배는 두 번에 나눠 다듬는다. */
export function numberMask(text, size) {
  const key = size + ':' + text;
  if (!cache.has(key)) {
    const w = textWidth(text, 'big'), dots = new Uint8Array(w * 7);
    rasterText(text, 'big', (x, y) => { dots[y * w + x] = 1; });
    const base = grid(w, 7, dots);
    if (cache.size > 160) cache.clear();
    cache.set(key, bold(size === 4 ? scale(scale(base, 2), 2) : size > 1 ? scale(base, size) : base, size > 1 ? 1 : 0));
  }
  return cache.get(key);
}

/** 지금 그릴 배율. 맞는 순간 한 단계 크고 곧 제 크기로 돌아온다. */
export const numberScale = (weight, t, still) => (NUMBER_SIZE[weight] ?? 2) + (!still && t < POP ? 1 : 0);

// 센 타의 숫자 뒤에 튀는 핏자국. 적의 재질을 따르므로 종지기에게는 쇳가루, 뿌리에게는 수액이 된다
function splash(p, t, w, h, { material, seed, weight, still }, a) {
  const c = inks[material ?? 'blood'], open = still ? 1 : Math.min(1, .5 + t / .1);
  const reach = (w / 2 + (weight === 'slam' ? 17 : 10)) * open;
  const n = Math.round(h * .42);
  for (let j = -n; j <= n; j++) {
    const jag = Math.sin(j * 2.3 + seed) * 5 + Math.sin(j * 5.1 + seed * 1.7) * 3;
    const span = reach * Math.sqrt(1 - (j / (n + 1)) ** 2) + jag;
    p.rect(-span - 1, -h / 2 + j, span * 2 + jag, 1, c[0], a * .92);
    p.rect(-span + 1, -h / 2 + j, span * 2 + jag - 4, 1, c[j < 0 ? 2 : 1], a * .92);
  }
  for (let i = 0; i < (weight === 'slam' ? 7 : 4); i++) {
    const side = i % 2 ? 1 : -1, d = reach + 3 + (i * 37 + seed) % 13;
    const y = -h / 2 + (i * 53 + seed) % h - h / 2, r = 1 + (i + seed) % 3;
    p.rect(side * d - r, y, r * 2, r, c[0], a);
    p.rect(side * d - r + 1, y, r * 2 - 2 || 1, 1, c[2], a);
    // 흘러내리는 줄기
    if (i < 3) p.rect(side * reach * (.2 + i * .23), -h * .12, 2, Math.min(4 + i * 3, 2 + t * 34), c[1], a);
  }
}

export const damageNumber = {
  meta: { duration: .78 },
  draw(p, t, o) {
    const { value, weight, tone, still } = o;
    const m = numberMask(String(value), numberScale(weight, t, still)), ink = TONES[tone] ?? TONES.deal;
    const a = Math.min(1, (.78 - t) / .16), left = -Math.round(m.w / 2), rim = weight === 'light' && tone !== 'hurt' ? 1 : 2;
    if (weight !== 'light' && tone !== 'hurt') splash(p, t, m.w, m.h, o, a);
    for (let y = -rim; y < m.h + rim; y++) for (let x = -rim; x < m.w + rim; x++) {
      if (m.at(x, y)) p.dot(left + x, y - m.h, y < m.h * .3 ? ink.top : y < m.h * .72 ? ink.body : ink.foot, a);
      else for (let j = -rim, near = false; j <= rim && !near; j++) for (let i = -rim; i <= rim; i++) {
        if (Math.abs(i) + Math.abs(j) <= rim && m.at(x + i, y + j)) { p.dot(left + x, y - m.h, edge, a); near = true; break; }
      }
    }
  },
};
