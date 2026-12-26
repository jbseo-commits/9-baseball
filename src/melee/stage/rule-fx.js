// 몬스터 기믹의 눈에 보이는 상태: 켜진 등불의 수, 차오른 물, 닫힌 문, 자란 뿌리.
// 글을 읽지 않아도 "지금 어떤 상태인가"가 보이게 한다. 초당 10장으로 도는 도트 층이라 그림체와 맞고 가볍다.
import { Painter } from '../../vendor/pixelfx/core/painter.js';
import { hex } from '../../vendor/pixelfx/core/color.js';
import { clearFrame } from '../../vendor/pixelfx/core/index.js';

export const RULE_FPS = 10;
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

// ---- 도트 그림. 0 어두운 테, 1 그늘, 2 본색, 3 빛 -------------------------------------------------
const PIC = {
  gem: ['...0...', '..030..', '.03320.', '0332210', '.02210.', '..010..', '...0...'],
  star: ['...2...', '...3...', '..232..', '2333332', '..232..', '...3...', '...2...'],
  lamp: ['...000...', '..01110..', '.0111110.', '012333210', '012333210', '012333210', '.0111110.', '..01110..', '...010...'],
  flameA: ['...3...', '..23...', '..233..', '.12332.', '.123321', '1233321', '1233321', '.12321.', '..111..'],
  flameB: ['....3..', '...32..', '..332..', '.23321.', '123321.', '1233321', '1233321', '.12321.', '..111..'],
  nail: ['.00000.', '0233210', '.00000.', '..021..', '..021..', '..031..', '..021..', '..021..', '..021..', '..031..', '..021..', '..021..', '..010..', '...0...'],
  shard: ['...0...', '..030..', '..0320.', '.03320.', '.033210', '0332210', '0322210', '0322110', '.022110', '.02110.', '..0110.', '..010..', '...0...'],
  thorn: ['......0..', '.....030.', '.....0320', '....0320.', '...0320..', '...03210.', '..03210..', '..032110.', '.0321110.', '032111110'],
  paper: ['000000000', '033333330', '031111230', '033333330', '031112330', '033333330', '031111230', '033333330', '000000000'],
  keg: ['..00000..', '.0222210.', '033333310', '011111110', '022222210', '011111110', '033333310', '.0222210.', '..00000..'],
  chip: ['.000.', '03320', '03210', '.0110', '..00.'],
  wax: ['..0000.00..', '.022222220.', '02333222210', '02300022110', '02302022110', '02300022110', '.022222110.', '.011221110.', '..0000.00..'],
};
/** 가운데(cx)와 발(cy)에 맞춰 놓는다. off: 꺼진 색 */
function put(p, c, name, cx, cy, off = false) {
  const rows = PIC[name], w = rows[0].length, h = rows.length, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = rows[y][x]; if (k !== '.') p.rect(x0 + x, y0 + y, 1, 1, c[off ? Math.min(1, +k) : +k]); }
}
const thick = (p, x0, y0, x1, y1, c) => { p.line(x0, y0 + 1, x1, y1 + 1, c[0]); p.line(x0, y0, x1, y1, c[2]); };
/** 소리의 결: 주인공 쪽으로 열린 굵은 호 */
function sound(p, x, y, t, c, from = 9, reach = 30) {
  for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3) % 1, r = from + u * reach, half = .62 - u * .2; p.arc(x, y, r + 1, 1, Math.PI - half, Math.PI + half, c[0]); p.arc(x, y, r, 2, Math.PI - half, Math.PI + half, c[u < .35 ? 3 : u < .7 ? 2 : 1]); }
}
function ripple(p, s, t, c) {
  for (let i = 0; i < 2; i++) { const u = (t * 1.1 + i / 2) % 1, r = 4 + Math.round(u * 8); p.ring(s.x, s.y, r + 1, 1, c[0]); p.ring(s.x, s.y, r, 1, c[u < .4 ? 3 : u < .75 ? 2 : 1]); }
  p.rect(s.x - 1, s.y - 1, 3, 3, c[3]); p.glow(s.x, s.y, 12, c[2], .45);
}
/** 다음에 노릴 자리 */
function reticle(p, s, t, c) {
  const d = 8 + Math.round(1 + wave(t, 6));
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const [k, q] of [[1, c[0]], [0, c[3]]]) { p.rect(s.x + x * d + k - (x > 0 ? 3 : 0), s.y + y * d + k, 4, 1, q); p.rect(s.x + x * d + k, s.y + y * d + k - (y > 0 ? 3 : 0), 1, 4, q); }
  p.rect(s.x, s.y, 1, 1, c[3]); p.glow(s.x, s.y, 11, c[2], .4);
}
function plate(p, c, x, y, w, h, t, i) {
  p.rect(x, y, w, h, c[0]); p.rect(x + 1, y + 1, w - 2, h - 2, c[1]);
  for (const v of [.06, .47, .88]) { p.rect(x + 1, y + Math.round(h * v), w - 2, 3, c[0]); p.rect(x + 1, y + Math.round(h * v), w - 2, 1, c[2]); p.rect(x + 2, y + Math.round(h * v) + 1, 1, 1, c[3]); p.rect(x + w - 3, y + Math.round(h * v) + 1, 1, 1, c[3]); }
  p.rect(x + 1, y + 1, 1, h - 2, c[2]);
  if (t != null) p.rect(x + 2, y + 2 + Math.floor(t * 30 + i * 11) % Math.max(4, h - 5), w - 4, 1, c[3]);
}
const link = (p, x, y, c, i) => i % 2 ? (p.rect(x - 1, y - 2, 3, 5, c[0]), p.rect(x, y - 1, 1, 3, c[2])) : (p.rect(x - 3, y - 2, 7, 5, c[0]), p.rect(x - 2, y - 1, 5, 3, c[2]), p.rect(x - 1, y, 3, 1, c[0]), p.rect(x - 2, y - 1, 3, 1, c[3]));
function weight(p, x, y, c) { for (let yy = -7; yy <= 7; yy++) for (let xx = -7; xx <= 7; xx++) { const q = xx * xx + yy * yy; if (q > 52) continue; const l = (xx + 3) ** 2 + (yy + 3) ** 2; p.rect(x + xx, y + yy, 1, 1, c[q > 40 ? 0 : l < 3 ? 3 : l < 26 ? 2 : 1]); } }

// b: 몸 뒤, f: 몸 앞. e: 적(발 x, y와 몸의 너비 w, 높이 h), hero: 주인공, v/max: 눈금, spots: 표시할 부위의 자리
const DRAW = {
  echo({ b, f, e, t, c, spots }) {
    sound(b, e.x - e.w * .2, e.y - e.h * .5, t, c);
    for (const s of spots) ripple(f, s, t, c);
  },
  bells({ b, f, e, t, c, spots, tone, phase }) {
    if (tone !== 'open') { const low = phase === 2; sound(b, e.x - e.w * (low ? .1 : .3), e.y - e.h * (low ? .22 : .55), t, c, 12, 34); b.glow(e.x - e.w * .3, e.y - e.h * (low ? .2 : .55), 26, c[2], .35); }
    for (const s of spots) ripple(f, s, t, c);
  },
  // 바닥을 미끄러지는 조각
  low({ b, f, e, hero, t, c }) {
    b.rect(hero.x + 10, e.y, e.x - hero.x - 24, 1, c[1]); b.rect(hero.x + 10, e.y + 1, e.x - hero.x - 24, 1, c[0]);
    for (let i = 0; i < 2; i++) { const u = (t * .55 + i / 2) % 1, x = e.x - 14 - u * (e.x - hero.x - 30); f.line(x + 4, e.y - 1, x + 14, e.y - 1, c[2]); put(f, c, 'chip', x, e.y + 1); f.glow(x, e.y - 2, 8, c[2], .35); }
  },
  // 모으기: 앞에 뭉친 덩이가 눈금만큼 커진다
  charge({ b, f, e, t, c, v, max }) {
    const x = Math.round(e.x - e.w * .5 - 10), y = Math.round(e.y - e.h * .55), full = max && v >= max, r = 2 + v * 2 + (full ? Math.round(1 + wave(t, 14)) : 0);
    for (let i = 0; i < 5 + v * 3; i++) { const u = (t * .9 + i * .37) % 1, a = i * 2.4, d = (1 - u) * 26 + r; f.line(x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a) * (d + 3), y + Math.sin(a) * (d + 3), c[u > .5 ? 3 : 2]); }
    for (const [k, q] of [[2, c[0]], [0, c[2]], [-2, c[3]]]) if (r + k > 0) f.ellipse(x, y, r + k, r + k, q);
    f.glow(x, y, 12 + v * 7, c[2], .35 + v * .12);
    pips(f, e, t, c, v, max);
  },
  // 태엽: 감긴 만큼 톱니가 돌며 뜨거워진다
  gear({ b, f, e, t, c, v, max }) {
    const full = v >= max, x = Math.round(e.x - e.w * .5 - 15), y = Math.round(e.y - e.h * .5), r = 11, spin = (full ? t * 7 : t * .8 + v);
    for (let i = 0; i < 8; i++) { const a = spin + i / 8 * TAU, gx = Math.round(x + Math.cos(a) * (r + 1)), gy = Math.round(y + Math.sin(a) * (r + 1)); f.rect(gx - 2, gy - 2, 5, 5, c[0]); f.rect(gx - 1, gy - 1, 3, 3, c[2]); }
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const q = Math.sqrt(xx * xx + yy * yy); if (q > r || q < 3.5) continue; f.rect(x + xx, y + yy, 1, 1, c[q > r - 1 || q < 4.6 ? 0 : xx + yy < -4 ? 3 : xx + yy < 5 ? 2 : 1]); }
    for (let i = 0; i < v * 7; i++) { const a = i * .55 + spin, d = 4 + i * .42; f.rect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1, hex(full ? '#ffb040' : '#ffe6a8')); }
    f.glow(x, y, 14 + v * 5, full ? INK.threat[2] : c[2], .25 + v * .14); pips(f, e, t, c, v, max);
  },
  // 떨어질 짐: 주인공 머리 위에서 점점 내려오고 발밑 그림자가 커진다
  crate({ b, f, e, hero, t, c, v, max }) {
    const x = Math.round(hero.x - 8), y = Math.round(hero.y - hero.h - 50 + v * 14 + wave(t, 3) * 2), q = ramp('#1a1210', '#5a3a22', '#a8743c', '#f0c880'), w = 26;
    for (const dx of [-11, 0, 11]) f.line(x + dx, y - 20, x + dx * .5, y - 40, c[1]);
    f.rect(x - w / 2, y - 20, w, 20, q[0]); f.rect(x - w / 2 + 1, y - 19, w - 2, 18, q[1]);
    for (let k = 0; k < 3; k++) { f.rect(x - w / 2 + 2, y - 18 + k * 6, w - 4, 4, q[2]); f.rect(x - w / 2 + 2, y - 18 + k * 6, w - 4, 1, q[3]); }
    f.rect(x - 2, y - 19, 4, 18, q[0]); f.rect(x - 1, y - 19, 1, 18, q[2]);
    b.ellipse(hero.x, hero.y + 2, 10 + v * 9, 2 + v, hex('#05060c')); if (v >= max) b.glow(hero.x, hero.y, 44, INK.threat[2], .4 + .15 * wave(t, 10));
    pips(f, e, t, c, v, max);
  },
  mark({ f, t, c, spots }) { for (const s of spots) reticle(f, s, t, c); },
  // 사슬 끝의 쇠추
  chain({ f, e, t, c, tone }) {
    const x0 = e.x - e.w * .32, y0 = e.y - e.h * .5, taut = tone === 'threat', n = 7;
    let end;
    for (let i = 0; i <= n; i++) { const u = i / n, x = Math.round(x0 - u * 44 - (taut ? wave(t, 7) * 3 * u : 0)), y = Math.round(y0 + (taut ? Math.sin(u * Math.PI) * 4 : u * u * (e.y - y0 - 7) + Math.sin(u * Math.PI) * (6 + 3 * wave(t, 3)))); if (i < n) link(f, x, y, c, i); else end = [x - 5, y]; }
    weight(f, ...end, c); if (taut) f.glow(...end, 14, c[2], .4);
  },
  thread({ b, f, e, hero, t, c, spots, v, max }) {
    const ends = spots.length ? spots : [{ x: hero.x + 22, y: hero.y - hero.h * .75 }, { x: hero.x + 22, y: hero.y - hero.h * .35 }];
    for (const [i, s] of ends.entries()) {
      const x = e.x - e.w * .35, y = Math.round(e.y - e.h * (.62 - i * .22)), sag = 8 + 3 * wave(t, 2.4, i);
      let px = x, py = y; for (let k = 1; k <= 14; k++) { const u = k / 14, nx = x + (s.x - x) * u, ny = y + (s.y - y) * u + Math.sin(u * Math.PI) * sag; thick(b, px, py, nx, ny, c); px = nx; py = ny; }
      const u = (t * .5 + i * .5) % 1; put(f, c, 'chip', x + (s.x - x) * u, y + (s.y - y) * u + Math.sin(u * Math.PI) * sag + 3);
      if (spots.length) reticle(f, s, t, c);
    }
    if (max) pips(f, e, t, c, v, max);
  },
  // 바람: 끝이 말린 굵은 결
  wind({ b, f, e, hero, t, c }) {
    for (let i = 0; i < 6; i++) {
      const u = (t * (.34 + i % 3 * .1) + i * .29) % 1, p = i % 3 ? b : f, x = e.x + 44 - u * (e.x - hero.x + 90), y = e.y - 14 - i * 17 + wave(t, 2, i) * 2, n = 18 + i % 3 * 8, q = c[u > .12 && u < .85 ? 3 - i % 2 : 1];
      p.rect(x, y + 1, n, 1, c[0]); p.rect(x, y, n, 1, q); p.rect(x + 5, y + 3, n - 10, 1, c[1]); p.arc(x, y - 3, 3, 1, Math.PI * .5, Math.PI * 1.75, q);
    }
    for (let i = 0; i < 4; i++) { const u = (t * .5 + i * .27) % 1; put(f, c, 'chip', e.x + 30 - u * (e.x - hero.x + 70), e.y - 20 - i * 21 + wave(t, 5, i) * 6); }
  },
  // 불: 눈금만큼 불꽃이 오른다
  heat({ b, f, e, t, c, v, max, tone }) {
    const k = tone === 'open' ? 0 : max ? v / max : .5, n = tone === 'open' ? 0 : Math.max(1, Math.round(k * e.w / 8));
    b.glow(e.x, e.y - 8, 20 + k * 42, c[2], .16 + k * .42);
    for (let i = 0; i < n; i++) { const x = e.x + (i - (n - 1) / 2) * e.w / Math.max(3, n) * 1.1, tall = Math.round(1 + wave(t, 7, i * 1.7)); put(i % 2 ? b : f, c, Math.floor(t * 8 + i) % 2 ? 'flameA' : 'flameB', x, e.y + 1 - tall); if (k > .6 && i % 2) put(b, c, Math.floor(t * 8 + i) % 2 ? 'flameB' : 'flameA', x + 3, e.y - 6 - tall * 2); }
    for (let i = 0; i < Math.round(k * 9); i++) { const u = (t * (.5 + i % 4 * .12) + i * .31) % 1; f.rect(e.x + ((i * 37) % 60 - 30) * e.w / 60 + wave(t, 3, i) * 3, e.y - 8 - u * e.h * (.6 + k * .7), u < .5 ? 2 : 1, u < .5 ? 2 : 1, c[u < .4 ? 3 : 2]); }
    if (tone === 'open') for (let i = 0; i < 4; i++) { const u = (t * .3 + i / 4) % 1; b.disc(e.x + (i - 1.5) * 11, e.y - e.h * .8 - u * 26, 5 + u * 6, hex('#9aa0ac'), .4 * (1 - u)); }
    if (max) pips(f, e, t, c, v, max);
  },
  door({ b, f, e, t, c, armor, v, max }) {
    const h = Math.round(Math.min(74, e.h * .9)), y = e.y - h, x = Math.round(e.x - e.w * .5 - 17);
    if (armor < 1) { plate(f, c, x - 7, y, 14, h, t, 0); plate(f, c, x + 6, y, 14, h, t, 1); f.rect(x - 2, y + Math.round(h * .47) - 1, 17, 6, c[0]); f.rect(x - 1, y + Math.round(h * .47), 15, 4, c[2]); f.rect(x - 1, y + Math.round(h * .47), 15, 1, c[3]); }
    else { plate(b, c, x - 18, y + 3, 6, h - 4); plate(b, c, x + 24, y + 3, 6, h - 4); b.glow(x + 6, y + h * .5, 24, c[2], .4 + .1 * wave(t, 6)); }
    if (max) pips(f, e, t, c, v, max);
  },
  // 껍질: 남은 겹만큼 두꺼운 판이 앞을 막고, 깨지면 조각이 떨어진다
  shell({ b, f, e, t, c, armor, v, max }) {
    const y = e.y - e.h * .5, n = armor < 1 ? (max ? Math.max(1, v) : 2) : 0;
    for (let i = 0; i < n; i++) { const r = e.w * .5 + 8 + i * 6, a0 = Math.PI * .74, a1 = Math.PI * 1.26; f.arc(e.x, y, r + 1, 5, a0, a1, c[0]); f.arc(e.x, y, r, 3, a0, a1, c[1]); f.arc(e.x, y, r + 1, 1, a0, a1, c[2]); const g = Math.PI * (.78 + ((t * .5 + i * .3) % 1) * .44); f.arc(e.x, y, r, 3, g, g + .16, c[3]); }
    if (!n) for (let i = 0; i < 6; i++) { const u = (t * .45 + i / 6) % 1; put(i % 2 ? b : f, c, 'chip', e.x - e.w * .45 - u * 16 + i % 3 * 5, Math.min(e.y + 1, e.y - e.h * (.75 - i * .06) + u * u * 60)); }
    if (max) pips(f, e, t, c, v, max);
  },
  // 바닥에 찍힌 인장
  seal({ b, f, e, hero, t, c, spots, v, max, tone }) {
    const wax = ramp('#2a0a14', '#8a1c34', '#d8405c', '#ffb0a8'), n = max || 2;
    for (let i = 0; i < n; i++) { const a = t * .6 + i / n * TAU, on = max ? i < v : tone === 'threat'; put(Math.sin(a) > 0 ? f : b, wax, 'wax', e.x + Math.cos(a) * (e.w * .5 + 15), e.y - e.h * .5 + Math.sin(a) * 9 + 5, !on); if (on) f.glow(e.x + Math.cos(a) * (e.w * .5 + 15), e.y - e.h * .5 + Math.sin(a) * 9, 12, wax[2], .5); }
    for (const s of spots) { const y = hero.y + 1, k = Math.floor(t * 6) % 3; for (const [rx, ry, q] of [[17, 5, c[0]], [16, 4, c[2]], [11, 3, c[1]]]) b.ellipse(s.x, y, rx, ry, q); b.ellipse(s.x, y, 10, 2, c[0]); b.rect(s.x - 9, y, 19, 1, c[2]); for (const dx of [-6, 0, 6]) b.rect(s.x + dx, y - 2, 1, 5, c[dx === (k - 1) * 6 ? 3 : 2]); b.glow(s.x, y, 22, c[2], .4 + .14 * wave(t, 6)); }
    for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3) % 1; if (spots[0]) f.rect(spots[0].x - 8 + i * 8, hero.y - 4 - u * 20, 1, 4, c[u < .5 ? 3 : 2]); }
    if (max) pips(f, e, t, c, v, max);
  },
  // 먹: 노릴 칸을 붓으로 잇고, 종이가 적의 둘레를 돈다
  ink({ b, f, t, c, spots, e }) {
    for (let i = 1; i < spots.length; i++) { const [p, q] = [spots[i - 1], spots[i]]; for (const dy of [-1, 0, 1]) f.line(p.x, p.y + dy, q.x, q.y + dy, c[dy ? 0 : 2]); }
    for (const s of spots) { f.ring(s.x, s.y, 6, 1, c[0]); f.ring(s.x, s.y, 5, 1, c[3]); f.glow(s.x, s.y, 8, c[2], .35); }
    const sheet = [c[0], hex('#8a7a6a'), hex('#d8cbb0'), hex('#f6efd8')];
    for (let i = 0; i < 4; i++) { const a = t * .9 + i / 4 * TAU; put(Math.sin(a) > 0 ? f : b, sheet, 'paper', e.x + Math.cos(a) * (e.w * .5 + 14), e.y - e.h * .55 + Math.sin(a) * 9 + 4); }
  },
  fold({ f, b, hero, t, c, e, v, max }) {
    const x = hero.x, y = Math.round(hero.y - hero.h * .5), open = Math.round(3 + 2 * wave(t, 3));
    for (let i = -44; i <= 40; i += 7) { f.rect(x, y + i, 2, 5, c[0]); f.rect(x, y + i, 1, 5, c[3]); }
    for (let i = -30; i <= 26; i += 7) { f.rect(x + i, y, 5, 2, c[0]); f.rect(x + i, y, 5, 1, c[2]); }
    for (const d of [-1, 1]) { f.tri(x + d * (20 + open), y - 30, x + d * (12 + open), y - 34, x + d * (12 + open), y - 26, c[3]); }
    const sheet = [c[0], hex('#8a7a6a'), hex('#d8cbb0'), hex('#f6efd8')];
    for (let i = 0; i < 5; i++) { const a = t * .7 + i / 5 * TAU; put(Math.sin(a) > 0 ? f : b, sheet, 'paper', e.x + Math.cos(a) * (e.w * .5 + 16), e.y - e.h * .6 + Math.sin(a) * 12 + 4); }
    if (max) pips(f, e, t, c, v, max);
  },
  // 떠 있는 결정: 눈금만큼 빛난다
  glass({ b, f, e, t, c, v, max }) {
    const n = max || 3;
    for (let i = 0; i < n; i++) { const a = t * .55 + i / n * TAU, x = e.x + Math.cos(a) * (e.w * .5 + 14), y = e.y - e.h * .5 + Math.sin(a) * 12, on = !max || i < v, p = Math.sin(a) > 0 ? f : b; put(p, c, 'shard', x, y, !on); if (on) { p.glow(x, y - 6, 13, c[2], .5); if (Math.floor(t * 5 + i) % 4 === 0) p.rect(x - 1, y - 11, 3, 1, c[3]); } }
  },
  // 땅속·물속: 몸 아래가 가려진다
  burrow({ f, e, t, c, id }) {
    const wet = id?.startsWith('TIDE'), q = wet ? c : ramp('#1a1410', '#4a3626', '#8a6a44', '#d8b47c');
    const half = Math.round(e.w * .62), rough = x => ((Math.sin(x * 12.9) * 43758.5) % 1 + 1) % 1;
    for (let x = -half; x <= half; x++) {
      const dome = Math.sqrt(Math.max(0, 1 - (x / half) ** 2)), h = Math.round(dome * e.h * .46 + (wet ? wave(t, 5, x * .35) * 1.8 : rough(x >> 1) * 3));
      for (let y = 0; y < h + 3; y++) { const d = y / Math.max(1, h), side = x / half; f.rect(e.x + x, e.y - h + y, 1, 1, q[y < 2 ? (side < .3 ? 3 : 2) : d + side * .5 + rough(x * 7 + (y >> 1)) * .28 < .62 ? 2 : d > .93 ? 0 : 1]); }
    }
    for (let i = 0; i < 5; i++) { const u = (t * .9 + i / 5) % 1; put(f, q, 'chip', e.x + (i - 2) * 13, e.y - e.h * .4 - Math.sin(u * Math.PI) * 18); }
  },
  // 뿌리: 눈금만큼 바닥을 기어 다가온다
  root({ b, f, e, hero, t, c, v, max }) {
    const reach = (e.x - hero.x - 4) * (max ? .25 + .75 * v / max : .6), n = Math.floor(reach / 15);
    for (let k = 0; k < 2; k++) { let x = e.x - 8, y = e.y + k * 2; for (let i = 0; i < reach / 5; i++) { const nx = x - 5, ny = e.y + k * 2 + Math.round(Math.sin(i * .9 + k * 2) * 2); b.line(x, y + 1, nx, ny + 1, c[0]); b.line(x, y, nx, ny, c[k + 1]); b.line(x, y - 1, nx, ny - 1, c[k ? 1 : 2]); x = nx; y = ny; } }
    for (let i = 0; i < n; i++) put(i % 2 ? b : f, c, 'thorn', e.x - 14 - i * 15, e.y + 2 + Math.max(0, Math.round(wave(t, 2.6, i * 1.4) * 2)));
    if (max) pips(f, e, t, c, v, max);
  },
  fuse({ b, f, e, hero, t, c, v, max }) {
    const x0 = hero.x + 16, x1 = e.x - 10, at = x1 + (x0 - x1) * v / max;
    for (let x = x0; x < x1; x += 3) { const y = e.y + (x % 2 ? 0 : 1); b.rect(x, y, 3, 2, c[x > at ? 0 : 1]); if (x <= at) b.rect(x, y, 2, 1, c[2]); }
    put(f, ramp('#1a1210', '#4a2c1c', '#8a5a34', '#d8a468'), 'keg', x0 - 3, e.y + 2);
    put(f, c, Math.floor(t * 10) % 2 ? 'flameA' : 'flameB', at, e.y + 2); f.glow(at, e.y - 3, 20, c[2], .65);
    for (let i = 0; i < 6; i++) { const a = (t * 13 + i * 2.1) % TAU; f.rect(at + Math.cos(a) * (4 + i), e.y - 5 - Math.abs(Math.sin(a)) * (4 + i), 1, 1, c[3]); }
    pips(f, e, t, c, v, max);
  },
  // 등불: 켜진 수만큼 빛난다
  lamps({ b, f, e, t, c, v, max, tone }) {
    const n = max || 3, lit = max ? v : tone === 'open' ? 0 : 3;
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.14 + .72 * i / Math.max(1, n - 1)), x = Math.round(e.x + Math.cos(a) * (e.w * .5 + 17) + wave(t, 2, i)), y = Math.round(e.y - e.h * .74 + Math.sin(a) * 26), on = i < lit; b.rect(x, y - 15, 1, 6, c[1]); put(f, c, 'lamp', x + .5, y, !on); if (on) f.glow(x, y - 5, 17 + 2 * wave(t, 8, i), c[2], .6); }
  },
  // 물: 눈금만큼 차오른다
  water({ f, b, e, hero, t, c, v, max, tone }) {
    const level = tone === 'open' ? 1 : 3 + Math.round((max ? v / max : tone === 'threat' ? 1 : .35) * 15);
    for (let x = 0; x < 480; x += 2) { const top = Math.round(e.y + 4 - level + wave(t, 2.4, x * .11) * 1.6); f.rect(x, top + 2, 2, level + 3, c[1], .55); f.rect(x, top + 1, 2, 1, c[1]); f.rect(x, top, 2, 1, c[(x >> 1) % 9 < 2 + Math.floor(t * 4) % 3 ? 3 : 2]); if ((x >> 1) % 23 === Math.floor(t * 6) % 23) f.rect(x, top - 3, 2, 2, c[3]); }
    if (tone === 'threat') b.glow((hero.x + e.x) / 2, e.y - 10, 80, c[2], .22);
    if (max) pips(f, e, t, c, v, max);
  },
  // 박힌 못
  nail({ f, e, hero, t, c, v, max, spots }) {
    for (let i = 0; i < (max ? v : 0); i++) { const x = hero.x + 18 + i * 11; put(f, c, 'nail', x, hero.y + 3); f.rect(x - 4, hero.y + 1, 8, 1, c[0]); f.glow(x, hero.y - 10, 7, c[2], .25); }
    if (!max && !spots.length) for (let i = 0; i < 3; i++) put(f, c, 'nail', e.x - e.w * .5 - 8 - i * 9, e.y - e.h * .35 + Math.round(wave(t, 4, i) * 2));
    for (const s of spots) reticle(f, s, t, c);
    if (max) pips(f, e, t, c, v, max);
  },
};

/** 머리 위의 눈금: 보석이 하나씩 켜진다 */
function pips(f, e, t, c, v, max) {
  const x0 = Math.round(e.x - (max - 1) * 5), y = Math.round(e.y - e.h - 6);
  for (let i = 0; i < max; i++) { const on = i < v; put(f, c, 'gem', x0 + i * 10 + .5, y, !on); if (on) f.glow(x0 + i * 10, y - 4, 8, c[2], v >= max ? .6 + .25 * wave(t, 12) : .4); }
}
/** 틈이 난 적: 도는 별 셋과, 지금 때리라고 가리키는 화살표 */
function opening({ b, f, e, t }) {
  const c = INK.open, x = Math.round(e.x - e.w * .5 - 24 + 3 * wave(t, 7)), y = Math.round(e.y - e.h * .45);
  b.glow(e.x, e.y - e.h * .4, 46, c[2], .34);
  for (let i = 0; i < 3; i++) { const a = t * 2.6 + i / 3 * TAU; put(Math.sin(a) > 0 ? f : b, c, 'star', e.x + Math.cos(a) * 20, e.y - e.h - 2 + Math.sin(a) * 5); }
  for (const dx of [0, 9]) for (let k = -6; k <= 6; k++) { const px = x + dx + 6 - Math.abs(k); f.rect(px - 1, y + k, 5, 1, c[0]); f.rect(px, y + k, 3, 1, c[k < 0 ? 3 : 2]); }
}
/** 큰 공격이 오는 턴: 발밑에서 붉은 날이 솟는다 */
function danger({ b, f, e, t }) {
  const c = INK.threat;
  b.glow(e.x, e.y - 2, 40, c[2], .3 + .1 * wave(t, 8));
  for (let i = 0; i < 7; i++) { const x = Math.round(e.x + (i - 3) * e.w * .19), h = 4 + Math.round(3 * Math.abs(wave(t, 5, i * 1.9))), p = i % 2 ? f : b; for (let k = 0; k < h; k++) { const w = Math.max(1, Math.round((1 - k / h) * 4)); p.rect(x - (w >> 1), e.y + 2 - k, w, 1, c[k > h - 3 ? 3 : k > 1 ? 2 : 1]); } }
}

export const RULE_KINDS = Object.keys(DRAW);

/** 한 장면을 두 층에 그린다. Pixi 없이도 시험할 수 있다. */
export function drawRule(back, front, scene) {
  const b = new Painter(back), f = new Painter(front);
  b.place(0, 0); f.place(0, 0);
  const s = { ...scene, b, f, c: ruleInk(scene.id), v: scene.gauge?.[0] ?? 0, max: scene.gauge?.[1] ?? 0, armor: scene.armor ?? 1, spots: scene.spots ?? [] };
  if (s.tone === 'threat') danger(s);
  if (s.fx === 'burrow' && s.armor >= 1) DRAW.low(s); else DRAW[s.fx]?.(s);
  if (s.tone === 'open') opening(s);
}

const OPAQUE = 0xff000000;
/** 바뀐 줄만 올린다. 색 버퍼는 화면과 같은 배열이라 그대로 복사한다. */
function upload(layer, was) {
  const { frame, w, h } = layer, { color, light } = frame;
  let top = h, bottom = -1;
  for (let y = 0; y < h; y++) for (let i = y * w, end = i + w; i < end; i++) if (color[i] || light[i]) { if (y < top) top = y; bottom = y; break; }
  const from = Math.min(top, was[0]), to = Math.max(bottom, was[1]);
  if (to < from) return [h, -1];
  layer.color32 ??= new Uint32Array(layer.colorImg.data.buffer); layer.light32 ??= new Uint32Array(layer.lightImg.data.buffer);
  const a = from * w, z = (to + 1) * w;
  layer.color32.set(color.subarray(a, z), a);
  for (let i = a; i < z; i++) layer.light32[i] = light[i] ? (light[i] | OPAQUE) >>> 0 : 0;
  layer.colorCtx.putImageData(layer.colorImg, 0, 0, 0, from, w, to - from + 1); layer.lightCtx.putImageData(layer.lightImg, 0, 0, 0, from, w, to - from + 1);
  layer.colorTex.source.update(); layer.lightTex.source.update();
  return [top, bottom];
}

/** 무대에 붙는 두 층. 앞과 뒤를 번갈아 올려 한 장에 몰리지 않게 한다. 상태가 없으면 아무것도 하지 않는다. */
export class RuleAura {
  constructor(Layer, w, h) { this.layers = [new Layer(w, h), new Layer(w, h)]; [this.back, this.front] = this.layers; this.rows = [[h, -1], [h, -1]]; this.t = 0; this.key = null; this.on = false; this.pending = -1; }

  update(dt, scene, still) {
    this.t += dt;
    if (!scene) { if (this.on) { this.layers.forEach((l, i) => { clearFrame(l.frame); this.rows[i] = upload(l, this.rows[i]); }); this.on = false; this.key = null; this.pending = -1; } return; }
    if (this.pending >= 0) { this.rows[this.pending] = upload(this.layers[this.pending], this.rows[this.pending]); this.pending = -1; return; }
    const frame = still ? 0 : Math.floor(this.t * RULE_FPS), key = frame + ':' + scene.key;
    if (key === this.key) return;
    this.key = key; this.on = true;
    for (const l of this.layers) clearFrame(l.frame);
    drawRule(this.back.frame, this.front.frame, { ...scene, t: frame / RULE_FPS });
    this.rows[0] = upload(this.back, this.rows[0]);
    this.pending = 1;
  }

  set alpha(a) { for (const l of this.layers) l.colorSprite.alpha = l.lightSprite.alpha = a; }

  destroy() { for (const l of this.layers) l.destroy(); }
}
