// 환영의 세 그림 (작가 요청 2026-12-26 "세 장면 다듬어줘"). 사람과 손은 모두 받은 원화에서 가져오고, 여기서는 빛과 물만 그린다.
// 원화 한 칸이 화면의 한 칸이다. 빛은 네 단계로 끊고 경계는 4×4 무늬로 섞는다.
import heroFallen from '../../../assets/melee/key-art/hero-lose.webp';
import livFallen from '../../../assets/melee/key-art/liv-lose.webp';
import stoneUrl from '../../../assets/melee/prologue/vault-stone.png';
import gateUrl from '../../../assets/melee/bg-gate.webp';
import gripUrl from '../../../assets/melee/prologue/voice-grip.png';
import { ringCells } from '../ui/pixel-ring.js';
import { MOODS, moodSheet } from './key-art.js';

export const MINT = [159, 240, 223]; // 맥박에서 '나'의 색과 같다 (ui/TwinPulse.jsx)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** 쿵-쿵 하고 한 번 뛰는 모양. 0..1 */
export const thump = t => { const p = t - Math.floor(t); return Math.max(Math.exp(-p * 11), .62 * Math.exp(-Math.abs(p - .28) * 13)); };

const load = url => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = url; });
async function pixels(url, x = 0, y = 0, w, h) {
  const image = await load(url), c = document.createElement('canvas');
  c.width = w ?? image.width; c.height = h ?? image.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, x, y, c.width, c.height, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}

// ── 쓰러진 몸과 가슴의 불빛 ──
export const BODIES = {
  hero: { url: heroFallen, w: 224, h: 174, chest: [115, 71], tint: [255, 84, 70], tempo: .62 },
  liv: { url: livFallen, w: 260, h: 223, chest: [141, 116], tint: [255, 190, 84], tempo: 1.05 },
};
export async function bodyArt(id) {
  const { url, w, h, chest } = BODIES[id], { data } = await pixels(url), dots = [];
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 90;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y)) {
    const i = (y * w + x) * 4;
    // 하늘빛이 닿는 위쪽 가장자리만 어둠 속에서도 보인다
    dots.push({ i, x, y, r: data[i], g: data[i + 1], b: data[i + 2], d: Math.hypot(x - chest[0], (y - chest[1]) * 1.12), rim: !solid(x, y - 1) || !solid(x - 1, y) && !solid(x - 1, y - 1) });
  }
  return { ...BODIES[id], dots };
}
const REACH = [38, 66, 116, 420]; // 두드린 만큼 멀리 비춘다
/** beats: 두드린 수, since: 마지막으로 두드린 뒤 지난 시간(초). 두드리지 않으면 null */
export function paintBody(g, { w, h, chest, tint, tempo, dots }, { t, beats = 0, since = null, faint = false }) {
  const out = g.createImageData(w, h), px = out.data, knock = since == null ? 0 : Math.exp(-since * 4);
  const pulse = faint ? .5 * thump(t / 2.2) : thump(t / tempo), R = REACH[beats] * (.8 + .3 * pulse) + knock * 70, core = 9 + 9 * pulse + knock * 16;
  for (const { i, x, y, r, g: gg, b, d, rim } of dots) {
    const l = beats === 3 ? 4 : clamp((1 - d / R) * 4.4 + (dither(x, y) - .5) * .9, 0, 4) | 0, k = [0, .24, .5, .78, 1][l], warm = beats === 3 ? .12 : .42;
    const hot = clamp(1 - d / core) ** 2 * (faint ? .5 : .95), base = rim ? [48, 66, 98] : [12, 16, 27];
    const lit = [r, gg, b].map((c, n) => base[n] * (1 - k) + k * (c * (1 - warm) + c * tint[n] / 150 * warm));
    for (let n = 0; n < 3; n++) px[i + n] = Math.min(255, lit[n] + tint[n] * hot);
    px[i + 3] = 255;
  }
  g.clearRect(0, 0, w, h); g.putImageData(out, 0, 0);
  // 두드린 자리에서 번지는 도트 고리 (docs/melee/MODEL-SHEET.ko.md: 고리도 같은 크기의 도트로 그린다)
  if (since != null && since < .7) for (const [r, late] of [[since * 210, 0], [(since - .12) * 210, 1]]) if (r > 3) {
    g.fillStyle = late ? '#5b2a35' : `rgb(${tint.map(c => Math.round(c * (1 - since))).join()})`;
    for (const [x, y] of ringCells(Math.round(r), late ? 1 : 2, since > .4 ? 5 : 0)) g.fillRect(chest[0] + x, chest[1] + y, 1, 1);
  }
  // 가슴에서 떠오르는 불티
  const n = faint ? 3 : 7 + beats * 5;
  for (let i = 0; i < n; i++) {
    const life = 1.5 + i * .37 % 1.1, p = ((t + i * 1.31) % life) / life, x = chest[0] + Math.sin(i * 7.7 + p * 4) * (5 + p * 20), y = chest[1] - p * (34 + i * 13 % 50);
    if (p > .82 && i % 2) continue;
    g.fillStyle = p < .35 ? '#fff0cf' : `rgb(${tint.map(c => Math.round(c * (1 - p * .55))).join()})`;
    g.fillRect(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
  }
}

// ── 빗물 웅덩이에 비친 얼굴 ──
export const PUDDLE = { w: 176, h: 156, x: 88, y: 80, rx: 78, ry: 63 };
const SHADE = { hero: { hair: [58, 44, 60], body: [34, 25, 36] }, liv: { hair: [176, 124, 62], body: [52, 37, 35] } }; // 비친 머리와 어깨의 그늘
const FACE = 66;
export async function puddleArt(id) {
  const { w, h, x: cx, y: cy, rx, ry } = PUDDLE;
  const stone = await pixels(stoneUrl, 60, 96, w, h), sky = await pixels(gateUrl, 26, 0, w, h), sheet = moodSheet(id), faces = {};
  for (const mood of ['pain', 'calm', 'surprise']) faces[mood] = (await pixels(sheet, MOODS.indexOf(mood) * FACE, 0, FACE, FACE)).data;
  // 돌바닥이 꺼진 자리에 고인 물. 줄눈을 따라 물가가 들쭉날쭉하다
  const shore = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = Math.atan2((y - cy) / ry, (x - cx) / rx), wave = 1 + .05 * Math.sin(a * 2 + .7) + .035 * Math.sin(a * 5 + .4) + .025 * Math.sin(a * 13 + 2) + .018 * Math.sin(a * 29);
    shore[y * w + x] = Math.hypot((x - cx) / rx, (y - cy) / ry) / wave;
  }
  return { id, stone: stone.data, sky: sky.data, faces, shore };
}
/** mood: 비친 표정, rough: 물결의 세기 0..1, since: 손이 닿은 뒤 지난 시간 */
export function paintPuddle(g, { id, stone, sky, faces, shore }, { t, mood, rough, since = null }) {
  const { w, h, x: cx, y: cy } = PUDDLE, out = g.createImageData(w, h), px = out.data, face = faces[mood], shade = SHADE[id];
  // 빗방울이 떨어진 자리마다 고리가 번진다
  const drops = Array.from({ length: 5 }, (_, i) => { const T = 1.9 + i * .23, n = Math.floor((t + i * .61) / T), p = (t + i * .61) / T - n; return { x: 16 + (n * 47 + i * 29) % (w - 32), y: 24 + (n * 31 + i * 43) % (h - 48), r: p * 26, a: 1 - p }; });
  if (since != null && since < 1.4) drops.push({ x: cx, y: cy, r: since * 62, a: (1.4 - since) * 1.5 });
  const [hr, hg, hb] = shade.hair, [br, bg, bb] = shade.body, dim = .92 - rough * .25;
  for (let y = 0; y < h; y++) {
    const rowX = Math.sin(y * .34 + t * 5.5) * rough * 7 + Math.sin(y * .13 - t * 2.1) * (.45 + rough * 4);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, m = dither(x, y), s = shore[y * w + x] + (m - .5) * .02;
      px[i + 3] = 255;
      if (s >= 1) {
        const wet = s < 1.07 ? .7 : s < 1.16 ? 1.25 : 1.6; // 물가의 돌은 젖어서 어둡다
        px[i] = stone[i] * wet; px[i + 1] = stone[i + 1] * wet; px[i + 2] = stone[i + 2] * wet + 3;
        continue;
      }
      let dx = rowX, dy = rough ? Math.sin(x * .21 + t * 4) * rough * 4 : 0, shine = 0, r, gg, b;
      for (const d of drops) {
        const ax = x - d.x, ay = (y - d.y) * 1.25;
        if (ax > d.r + 5 || ax < -d.r - 5 || ay > d.r + 5 || ay < -d.r - 5) continue;
        const q = Math.sqrt(ax * ax + ay * ay) - d.r;
        if (q < 5 && q > -5) { dx += Math.sin(q) * 2.6 * d.a; dy += Math.cos(q) * 1.6 * d.a; if (q < .8 && q > -.8 && d.a > .25) shine = d.a; }
      }
      const X = x + dx, Y = y + dy, u = FACE - 1 - Math.round(X - (cx - FACE / 2)), v = Math.round(Y - (cy - FACE / 2 - 1));
      // 얼굴은 좌우가 뒤집혀 비친다. 네모난 끝이 보이지 않게 둥글게 풀어 넣는다
      if (u >= 0 && v >= 0 && u < FACE && v < FACE && (1.03 - Math.sqrt(((u - 32.5) / 34) ** 2 + ((v - 33) / 35) ** 2)) * 4 > m) {
        const j = (v * FACE + u) * 4;
        r = face[j] * dim * .92 + 4; gg = face[j + 1] * dim + 6; b = face[j + 2] * dim * 1.05 + 14;
      } else {
        const hx = (X - cx) / 40, hy = (Y - cy + 5) / 45, away = Math.sqrt(hx * hx + hy * hy), turn = away < 1.18 ? Math.atan2(hy, hx) : 0;
        if (away < 1.18 && (1.02 + .06 * Math.sin(turn * 5 + 1) + .05 * Math.sin(turn * 9) + .035 * Math.sin(turn * 21) - away) * 6 > m) {
          // 머리카락의 결을 따라 어둡고 밝다. 바깥으로 갈수록 물의 어둠에 잠긴다
          const k = (Math.sin(Math.atan2(hy + 2.6, hx) * 44 + hy * 2) > .1 ? 1 : .68) * clamp(1.5 - away * 1.22, .1, .8);
          r = hr * k + 6; gg = hg * k + 11; b = hb * k + 21;
        } else if (Y > cy + 22 && (1 - Math.sqrt(((X - cx) / 66) ** 2 + ((Y - cy - 62) / 40) ** 2)) * 5 > m) { r = br * .8 + 6; gg = bg * .8 + 10; b = bb * .8 + 18; }
        else { // 달 뜬 하늘
          const k = (Math.round(clamp(Y, 0, h - 1)) * w + Math.round(clamp(X, 0, w - 1))) * 4;
          r = sky[k] * .62 + 8; gg = sky[k + 1] * .66 + 12; b = sky[k + 2] * .72 + 18;
        }
      }
      // 물가: 위는 돌의 그늘, 아래는 끊긴 하늘빛
      if (s > .965) { if (y < cy - 8) { r = 5; gg = 9; b = 16; } else if ((x * 7 + y * 3) % 11 < 7) { r = 74; gg = 104; b = 130; } else { r *= .7; gg *= .7; b *= .7; } }
      if (shine) { const k = Math.min(.8, shine * .8); r += (170 - r) * k; gg += (205 - gg) * k; b += (222 - b) * k; }
      px[i] = r; px[i + 1] = gg; px[i + 2] = b;
    }
  }
  g.putImageData(out, 0, 0);
}

// ── 두 갈래 길: 귓가에 번지는 목소리, 칼자루에 겹치는 손 ──
export const WAY = { w: 132, h: 66 };
export async function wayArt(id) {
  const row = id === 'liv' ? 48 : 0;
  return { id, face: await pixels(moodSheet(id), 0, 0, FACE, FACE), heard: await pixels(moodSheet(id), FACE, 0, FACE, FACE), grip: await pixels(gripUrl, 400, row, 80, 48), loose: await pixels(gripUrl, 0, row, 80, 48) };
}
const night = (x, y) => { const v = 1 - Math.hypot((x - 84) / 92, (y - 30) / 56) * .7; return [16 * v + 7, 21 * v + 9, 37 * v + 12]; };
function put(px, x, y, c, a = 1) {
  if (x < 0 || y < 0 || x >= WAY.w || y >= WAY.h) return;
  const i = (y * WAY.w + x) * 4;
  for (let n = 0; n < 3; n++) px[i + n] = px[i + n] * (1 - a) + c[n] * a;
}
function blank(g) {
  const out = g.createImageData(WAY.w, WAY.h);
  for (let y = 0; y < WAY.h; y++) for (let x = 0; x < WAY.w; x++) { const i = (y * WAY.w + x) * 4, c = night(x, y); for (let n = 0; n < 3; n++) out.data[i + n] = c[n]; out.data[i + 3] = 255; }
  return out;
}
/** 목소리가 고리가 되어 귀로 모인다. picked면 알아들은 듯 웃는다 */
export function paintVoice(g, art, { t, picked = false }) {
  const out = blank(g), px = out.data, face = (picked ? art.heard : art.face).data, ear = [78, 39];
  for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) {
    const keep = clamp(x / 12);
    if (keep > dither(x, y)) put(px, x + 62, y, [face[(y * FACE + x) * 4], face[(y * FACE + x) * 4 + 1], face[(y * FACE + x) * 4 + 2]]);
  }
  for (let k = 0; k < 4; k++) {
    const p = (t * (picked ? 1.5 : .55) + k / 4) % 1, r = 66 * (1 - p) + 3, a = p < .12 ? p / .12 : 1;
    for (let deg = 128; deg <= 232; deg += 1) {
      const x = ear[0] + Math.cos(deg * Math.PI / 180) * r * 1.05, y = ear[1] + Math.sin(deg * Math.PI / 180) * r * .92, near = 1 - Math.abs(deg - 180) / 60;
      put(px, Math.round(x), Math.round(y), p > .6 ? [226, 255, 247] : MINT, a * (.45 + near * .55));
      put(px, Math.round(x) + 1, Math.round(y), [47, 111, 105], a * .7 * near);
    }
  }
  g.putImageData(out, 0, 0);
}
/** 빛으로 된 내 손이 내려와 전사의 손에 겹친다. picked면 꼭 쥔다 */
export function paintHand(g, art, { t, picked = false }) {
  const out = blank(g), px = out.data, p = picked ? 1 : clamp((t / 3 % 1) * 1.7), ease = 1 - (1 - p) ** 3, closed = ease > .93, src = (closed ? art.grip : art.loose).data;
  const at = [46, 9 + (closed ? 1 : 0)], ghost = [Math.round(at[0] - 15 * (1 - ease)), Math.round(at[1] - 13 * (1 - ease))], glow = closed ? .5 + .5 * thump(t * 1.3) : 0;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 80; x++) { const i = (y * 80 + x) * 4; if (src[i + 3] > 90) put(px, at[0] + x, at[1] + y, [src[i], src[i + 1], src[i + 2]]); }
  const hand = art.grip.data;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 46; x++) {
    const i = (y * 80 + x) * 4;
    if (hand[i + 3] <= 90) continue;
    const light = (hand[i] * .35 + hand[i + 1] * .45 + hand[i + 2] * .2) / 255, edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => x + a >= 0 && x + a < 46 && (y + b >= 0 && y + b <= 47 && hand[((y + b) * 80 + x + a) * 4 + 3] <= 90));
    const fade = clamp((46 - x) / 9), a = edge ? .95 : closed ? .06 + glow * .2 : .2 + light * .5;
    if (fade > dither(x, y)) put(px, ghost[0] + x, ghost[1] + y, edge ? MINT : light > .62 ? [232, 255, 249] : light > .35 ? MINT : [47, 111, 105], a);
  }
  if (closed) for (let k = 0; k < 9; k++) { const q = (t * .8 + k / 9) % 1; put(px, Math.round(at[0] + 8 + k * 47 % 40), Math.round(at[1] + 12 - q * 16), MINT, 1 - q); }
  g.putImageData(out, 0, 0);
}
