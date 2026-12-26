// 몬스터 기믹의 눈에 보이는 상태: 켜진 등불의 수, 차오른 물, 닫힌 문, 자란 뿌리.
// 글을 읽지 않아도 "지금 어떤 상태인가"가 보이게 한다. 초당 12장으로 도는 도트 층이라 그림체와 맞고 가볍다.
import { Painter } from '../../vendor/pixelfx/core/painter.js';
import { hex } from '../../vendor/pixelfx/core/color.js';
import { clearFrame } from '../../vendor/pixelfx/core/index.js';

export const RULE_FPS = 12;
const ramp = (...colors) => colors.map(hex);
// 어두운 테 → 본색 → 밝은 면 → 빛
const INK = {
  brass: ramp('#2a1712', '#8a4a22', '#e8a03c', '#fff0b4'), ember: ramp('#2c0f14', '#9c2a1c', '#ff7a2a', '#ffe9a0'),
  water: ramp('#0e1a2c', '#1c5a70', '#46c8c4', '#e2fff8'), glass: ramp('#101a2e', '#2a6c86', '#76e2dc', '#f2ffff'),
  leaf: ramp('#17170f', '#4a4a1c', '#a0a83a', '#f0f2a0'), ink: ramp('#160f22', '#4c2460', '#b056b8', '#ffd8f0'),
  iron: ramp('#141722', '#465068', '#a8b8cc', '#f8f4e0'), wind: ramp('#141c28', '#4c6480', '#a8c8dc', '#f6fbff'),
  open: ramp('#142018', '#2c7a5a', '#7cecb4', '#f4fff0'), threat: ramp('#2a0c12', '#a02028', '#ff5a44', '#ffe0b8'),
};
const FAMILY = { BELL: 'brass', KITE: 'wind', REEL: 'iron', KILN: 'ember', SCRIPT: 'ink', GLASS: 'glass', ROOT: 'leaf', ASH: 'ember', TIDE: 'water', NAIL: 'iron' };
export const ruleInk = id => INK[FAMILY[id?.split('-')[0]] ?? 'iron'];

const TAU = Math.PI * 2;
const wave = (t, speed, phase = 0) => Math.sin(t * speed + phase);

// b: 몸 뒤, f: 몸 앞. e: 적(발 x, y와 몸의 너비 w, 높이 h), hero: 주인공, v/max: 눈금, spots: 표시할 부위의 자리
const DRAW = {
  // 울림: 종 둘레와 남은 자리에 고리가 번진다
  echo({ b, f, e, t, c, spots }) {
    for (let i = 0; i < 2; i++) { const u = (t * .7 + i / 2) % 1; b.ring(e.x, e.y - e.h * .55, 10 + u * 26, 1, c[2], (1 - u) * .6); }
    for (const s of spots) for (let i = 0; i < 2; i++) { const u = (t * 1.1 + i / 2) % 1; f.ring(s.x, s.y, 3 + u * 9, 1, c[u < .5 ? 3 : 2], 1 - u); f.glow(s.x, s.y, 10, c[2], .3); }
  },
  bells({ b, f, e, t, c, spots, tone, phase }) {
    const quiet = tone === 'open';
    for (const [i, side] of [-1, 1].entries()) {
      const lit = !quiet && phase === i + 1, x = e.x + side * e.w * .34, y = i ? e.y - e.h * .3 : e.y - e.h * 1.02, swing = lit ? Math.round(wave(t, 9) * 2) : 0;
      if (lit) for (let k = 0; k < 2; k++) { const u = (t * .9 + k / 2) % 1; b.ring(x, y, 7 + u * 20, 1, c[2], (1 - u) * .7); }
      b.glow(x + swing, y, lit ? 15 : 6, c[lit ? 2 : 1], lit ? .5 : .2);
    }
    DRAW.echo({ b, f, e: { ...e, h: 0 }, t, c, spots });
  },
  // 낮게 깔린 줄
  low({ b, e, hero, t, c }) {
    for (let x = hero.x + 12; x < e.x - 8; x += 9) { const on = (Math.floor(t * 8) - Math.floor(x / 9)) % 5 === 0; b.rect(x, e.y - 1, 5, 1, c[on ? 3 : 1], on ? 1 : .7); }
  },
  // 모으기: 조각이 빨려 들고, 찬 만큼 고리 마디가 켜진다
  charge({ b, f, e, t, c, v, max }) {
    const y = e.y - e.h * .5, r = e.w * .5 + 8;
    for (let i = 0; i < 6 + v * 4; i++) { const u = (t * .8 + i * .37) % 1, a = i * 2.4; f.dot(e.x + Math.cos(a) * r * (1.5 - u * 1.2), y + Math.sin(a) * r * (1.5 - u * 1.2), c[u > .6 ? 3 : 2], u); }
    pips(f, e, t, c, v, max);
    if (v >= max) b.glow(e.x, y, r * 1.4, c[2], .34 + .12 * wave(t, 12));
  },
  // 표적: 다음에 노릴 자리에 네 귀퉁이
  mark({ f, t, c, spots }) {
    for (const s of spots) {
      const d = 6 + Math.round(1 + wave(t, 5));
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.line(s.x + x * d, s.y + y * d, s.x + x * (d - 3), s.y + y * d, c[3]); f.line(s.x + x * d, s.y + y * d, s.x + x * d, s.y + y * (d - 3), c[2]); }
      f.glow(s.x, s.y, 7, c[2], .28);
    }
  },
  // 사슬: 적의 손에서 바닥으로 늘어진다
  chain({ b, f, e, t, c, tone }) {
    const x0 = e.x - e.w * .3, y0 = e.y - e.h * .55, len = tone === 'open' ? 5 : 9;
    for (let i = 0; i < len; i++) {
      const u = i / 8, x = x0 - u * 46, y = y0 + Math.sin(u * Math.PI * .9) * (tone === 'threat' ? 5 : 16) + u * (tone === 'threat' ? 0 : 18) + wave(t, 4, i) * 1.2;
      (i % 2 ? b : f).ring(x, y, 2.5, 1, c[i % 2 ? 1 : 2]); f.dot(x - 1, y - 2, c[3]);
    }
  },
  thread({ b, f, e, hero, t, c, spots, v, max }) {
    const ends = spots.length ? spots : [{ x: hero.x + 26, y: hero.y - hero.h * .8 }, { x: hero.x + 26, y: hero.y - hero.h * .3 }];
    for (const [i, s] of ends.entries()) { const x = e.x - e.w * .3, y = e.y - e.h * (.4 + i * .18); b.line(x, y, s.x, s.y + wave(t, 3, i), c[1], .75); const u = (t * .6 + i * .4) % 1; f.dot(x + (s.x - x) * u, y + (s.y - y) * u, c[3]); }
    if (max) pips(f, e, t, c, v, max);
  },
  wind({ b, f, e, hero, t, c }) {
    for (let i = 0; i < 9; i++) { const u = (t * (.55 + i % 3 * .16) + i * .23) % 1, y = e.y - 12 - i * 13, x = e.x + 40 - u * (e.x - hero.x + 90), n = 9 + i % 3 * 7; (i % 3 ? b : f).line(x, y, x + n, y - 1, c[i % 3 ? 1 : 2], Math.sin(u * Math.PI) * .8); }
  },
  // 불: 눈금만큼 불씨가 솟고 발밑이 달아오른다
  heat({ b, f, e, t, c, v, max, tone }) {
    const k = tone === 'open' ? 0 : max ? v / max : .5;
    b.glow(e.x, e.y - 6, 18 + k * 34, c[2], .12 + k * .4);
    for (let i = 0; i < Math.round(4 + k * 18); i++) { const u = (t * (.5 + i % 4 * .12) + i * .31) % 1, x = e.x + ((i * 37) % 60 - 30) * e.w / 60 + wave(t, 3, i) * 3; (i % 2 ? f : b).dot(x, e.y - u * e.h * (.6 + k * .6), c[u < .35 ? 3 : u < .7 ? 2 : 1], 1 - u); }
    if (tone === 'open') for (let i = 0; i < 5; i++) { const u = (t * .3 + i / 5) % 1; b.disc(e.x + (i - 2) * 9, e.y - e.h * .8 - u * 24, 4 + u * 5, hex('#8f94a0'), .32 * (1 - u)); }
    if (max) pips(f, e, t, c, v, max);
  },
  // 문과 껍질: 닫혀 있으면 앞을 판이 막고, 열리면 벌어진다
  door({ b, f, e, t, c, armor, v, max }) { plates(f, b, e, t, c, armor); if (max) pips(f, e, t, c, v, max); },
  shell({ b, f, e, t, c, armor, v, max }) {
    if (armor < 1) for (let i = 0; i < 3; i++) { const r = e.w * .55 + 7 - i * 3; f.arc(e.x, e.y - e.h * .5, r, 1, Math.PI * .72, Math.PI * 1.28, c[i === 0 ? 3 : i === 1 ? 2 : 1], .9); }
    else for (let i = 0; i < 7; i++) { const u = (t * .5 + i / 7) % 1; f.rect(e.x - e.w * .4 - u * 14, e.y - e.h * (.2 + i * .1) + u * u * 26, 3, 2, c[i % 2 + 1], 1 - u); }
    if (max) pips(f, e, t, c, v, max);
  },
  // 찍힌 자리와 글씨
  seal({ b, f, e, hero, t, c, spots, v, max }) {
    for (const s of spots) { const y = hero.y + 1, w = 9; b.rect(s.x - w, y - 2, w * 2, 1, c[2]); b.rect(s.x - w, y + 2, w * 2, 1, c[1]); b.rect(s.x - w, y - 2, 1, 5, c[2]); b.rect(s.x + w, y - 2, 1, 5, c[2]); b.glow(s.x, y, 12, c[2], .3 + .14 * wave(t, 6)); }
    if (max) pips(f, e, t, c, v, max);
  },
  ink({ b, f, t, c, spots, e }) {
    for (let i = 1; i < spots.length; i++) f.line(spots[i - 1].x, spots[i - 1].y, spots[i].x, spots[i].y, c[2], .7);
    for (const s of spots) f.circle(s.x, s.y, 1.5, c[3]);
    for (let i = 0; i < 6; i++) { const u = (t * .45 + i / 6) % 1; b.dot(e.x - e.w * .3 + i * 6, e.y - e.h * .5 + u * e.h * .5, c[u < .6 ? 2 : 1], 1 - u); }
  },
  fold({ f, hero, t, c, e, v, max }) {
    const x = hero.x, y = hero.y - hero.h * .5, k = .6 + .3 * wave(t, 4);
    for (let i = -30; i <= 30; i += 5) { f.rect(x, y + i, 1, 3, c[3], k); f.rect(x + i * .7, y, 2, 1, c[2], k); }
    if (max) pips(f, e, t, c, v, max);
  },
  // 떠 있는 유리 조각: 눈금만큼 빛난다
  glass({ b, f, e, t, c, v, max }) {
    const n = max || 3;
    for (let i = 0; i < n; i++) { const a = t * .5 + i / n * TAU, x = e.x + Math.cos(a) * (e.w * .5 + 12), y = e.y - e.h * .6 + Math.sin(a) * 11, on = !max || i < v, p = Math.sin(a) > 0 ? f : b; p.tri(x, y - 6, x + 3, y, x - 2, y + 4, c[on ? 2 : 1], on ? 1 : .6); if (on) { p.line(x, y - 6, x - 2, y + 4, c[3]); p.glow(x, y, 8, c[2], .35); } }
  },
  // 땅속·물속: 몸 아래가 가려진다
  burrow({ f, e, t, c, armor }) {
    if (armor >= 1) return;
    for (let i = -7; i <= 7; i++) { const h = 9 - Math.abs(i) + Math.round(wave(t, 5, i)); f.rect(e.x + i * 5, e.y - h, 5, h + 2, c[1]); f.rect(e.x + i * 5, e.y - h, 5, 1, c[2]); }
    for (let i = 0; i < 5; i++) { const u = (t * .9 + i / 5) % 1; f.dot(e.x + (i - 2) * 12, e.y - 8 - Math.sin(u * Math.PI) * 14, c[3], 1 - u); }
  },
  // 뿌리: 눈금만큼 바닥을 기어 주인공에게 다가온다
  root({ b, e, hero, t, c, v, max }) {
    const reach = (e.x - hero.x - 10) * (max ? .3 + .7 * v / max : .55);
    for (let k = 0; k < 3; k++) { let x = e.x - 8, y = e.y + k - 1; for (let i = 0; i < reach / 6; i++) { const nx = x - 6, ny = e.y + k - 1 + Math.round(Math.sin(i * 1.3 + k * 2) * 2); b.line(x, y, nx, ny, c[k === 1 ? 2 : 1]); if (i % 4 === k) { const h = 4 + Math.round(1 + wave(t, 3, i)); b.line(nx, ny, nx - 2, ny - h, c[2]); b.dot(nx - 2, ny - h, c[3]); } x = nx; y = ny; } }
  },
  fuse({ b, f, e, hero, t, c, v, max }) {
    const x0 = hero.x + 14, x1 = e.x - 6, at = x1 + (x0 - x1) * v / max;
    for (let x = x0; x < x1; x += 4) b.rect(x, e.y, 3, 1, c[x > at ? 0 : 1]);
    f.glow(at, e.y - 1, 13, c[2], .6); for (let i = 0; i < 6; i++) { const a = (t * 13 + i * 2.1) % TAU; f.dot(at + Math.cos(a) * (2 + i), e.y - 2 - Math.abs(Math.sin(a)) * (3 + i), c[i % 2 ? 3 : 2]); }
  },
  // 등불: 켜진 수만큼 빛난다
  lamps({ b, f, e, t, c, v, max }) {
    const n = max || 3, lit = max ? v : 3;
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.18 + .64 * i / Math.max(1, n - 1)), x = Math.round(e.x + Math.cos(a) * (e.w * .5 + 14)), y = Math.round(e.y - e.h * .72 + Math.sin(a) * 26), on = i < lit; b.line(x, y - 8, x, y - 4, c[1]); f.rect(x - 2, y - 4, 5, 6, c[on ? 1 : 0]); f.rect(x - 1, y - 3, 3, 4, c[on ? 3 : 1]); if (on) f.glow(x, y - 1, 11 + wave(t, 8, i), c[2], .5); }
  },
  // 물: 눈금만큼 차오른다
  water({ f, b, e, hero, t, c, v, max, tone }) {
    const level = tone === 'open' ? 1 : 2 + Math.round((max ? v / max : tone === 'threat' ? 1 : .4) * 12);
    for (let x = hero.x - 60; x < e.x + 70; x += 2) { const top = Math.round(e.y + 3 - level + wave(t, 2.4, x * .11) * 1.4); f.rect(x, top, 2, level + 4, c[1], .5); f.rect(x, top, 2, 1, c[(x >> 1) % 7 === Math.floor(t * 4) % 7 ? 3 : 2], .9); }
    if (tone === 'threat') b.glow((hero.x + e.x) / 2, e.y - 8, 60, c[2], .16);
  },
  // 박힌 못
  nail({ f, e, hero, t, c, v, max, spots }) {
    for (let i = 0; i < (max ? v : 0); i++) { const x = hero.x + 14 + i * 9, y = hero.y; f.line(x, y, x + 4, y - 12, c[2]); f.line(x + 1, y, x + 5, y - 12, c[3]); f.rect(x + 2, y - 14, 6, 2, c[1]); }
    DRAW.mark({ f, t, c, spots });
    if (max) pips(f, e, t, c, v, max);
  },
};

/** 머리 위의 눈금 */
function pips(f, e, t, c, v, max) {
  const x0 = Math.round(e.x - (max - 1) * 4), y = Math.round(e.y - e.h - 9);
  for (let i = 0; i < max; i++) { const x = x0 + i * 8, on = i < v; f.rect(x - 2, y - 2, 5, 5, c[0]); f.rect(x - 1, y - 1, 3, 3, c[on ? 2 : 1], on ? 1 : .55); if (on) { f.dot(x - 1, y - 1, c[3]); f.glow(x, y, 5, c[2], v >= max ? .5 + .2 * wave(t, 12) : .3); } }
}
function plates(f, b, e, t, c, armor) {
  const shut = armor < 1, y = e.y - e.h * .86, h = Math.round(e.h * .74), x = Math.round(e.x - e.w * .5 - (shut ? 2 : 9)), layer = shut ? f : b;
  for (const [i, dx] of (shut ? [0, 6] : [-7, 13]).entries()) { layer.rect(x + dx, y + (shut ? 0 : 3), 5, h - (shut ? 0 : 6), c[0], .92); layer.rect(x + dx + 1, y + (shut ? 1 : 4), 3, h - (shut ? 2 : 8), c[1]); layer.rect(x + dx + 1, y + (shut ? 1 : 4), 1, h - (shut ? 2 : 8), c[2]); for (let k = 0; k < 3; k++) layer.dot(x + dx + 2, y + 6 + k * h * .36, c[3]); if (shut) layer.rect(x + dx + 1, y + 2 + Math.floor(t * 34 + i * 9) % Math.max(4, h - 5), 3, 2, c[3], .8); if (!shut && i) b.glow(x + 4, y + h * .5, 14, c[2], .4 + .1 * wave(t, 6)); }
}
/** 틈이 난 적: 몸 위로 도는 빛 셋과 발밑의 옅은 초록 */
function opening({ b, f, e, t }) {
  const c = INK.open;
  b.glow(e.x, e.y - 4, 30, c[2], .3);
  for (let i = 0; i < 3; i++) { const a = t * 3 + i / 3 * TAU, x = e.x + Math.cos(a) * 13, y = e.y - e.h - 4 + Math.sin(a) * 4; (Math.sin(a) > 0 ? f : b).rect(x - 1, y, 3, 1, c[3]); (Math.sin(a) > 0 ? f : b).rect(x, y - 1, 1, 3, c[2]); }
}
function danger({ b, e, t }) { const u = t * 1.1 % 1; b.ellipse(e.x, e.y + 1, e.w * .4 + u * 16, 3 + u * 2, INK.threat[2], (1 - u) * .28); }

export const RULE_KINDS = Object.keys(DRAW);

/** 한 장면을 두 층에 그린다. Pixi 없이도 시험할 수 있다. */
export function drawRule(back, front, scene) {
  const b = new Painter(back), f = new Painter(front);
  b.place(0, 0); f.place(0, 0);
  const s = { ...scene, b, f, c: ruleInk(scene.id), v: scene.gauge?.[0] ?? 0, max: scene.gauge?.[1] ?? 0, armor: scene.armor ?? 1, spots: scene.spots ?? [] };
  if (s.tone === 'threat') danger(s);
  DRAW[s.fx]?.(s);
  if (s.tone === 'open') opening(s);
}

/** 무대에 붙는 두 층. 상태가 없으면 아무것도 하지 않는다. */
export class RuleAura {
  constructor(Layer, w, h) { this.back = new Layer(w, h); this.front = new Layer(w, h); this.t = 0; this.drawn = -1; this.on = false; }

  update(dt, scene, still) {
    this.t += dt;
    if (!scene) { if (this.on) { for (const l of [this.back, this.front]) { clearFrame(l.frame); l.flush(); } this.on = false; } return; }
    const frame = still ? 0 : Math.floor(this.t * RULE_FPS), key = frame + ':' + scene.key;
    if (key === this.drawn && this.on) return;
    this.drawn = key; this.on = true;
    for (const l of [this.back, this.front]) clearFrame(l.frame);
    drawRule(this.back.frame, this.front.frame, { ...scene, t: frame / RULE_FPS });
    this.back.flush(); this.front.flush();
  }

  set alpha(a) { for (const l of [this.back, this.front]) l.colorSprite.alpha = l.lightSprite.alpha = a; }

  destroy() { this.back.destroy(); this.front.destroy(); }
}
