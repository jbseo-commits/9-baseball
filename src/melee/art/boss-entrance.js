// 보스 등장 한 장면 (가안). 어둠 속에서 보스의 한 부분을 크게 보여 주고, 보스 자신의 빛이 몸을 드러낸 뒤,
// 배경과 함께 카메라가 물러나 작은 주인공이 보이면 이름이 나온다. 끝 화면의 자리와 몸집은 전투와 같다.
// 보스의 동작·불빛·소리 시각은 boss-overture.js의 것을 그대로 쓴다. 전투를 시작하거나 상태를 바꾸지 않는다.
import { ART_SCALE, CELL, PIVOT } from './assets.js';
import { bossBeat, bossCues, bossLights, bossPose, twinStrike } from './boss-overture.js';
import { onScene, shotFor, SHOTS } from '../stage/wide-shot.js';

export const PRELUDE = 700; // 빛만 깜박이는 어둠
const PULL = 1500;
const LANE = { hero: [118, 236], boss: [345, 214], scale: .83 };

// focus: 처음에 크게 보일 곳(칸 좌표), strike: 몸이 드러나는 순간, near: 첫 배율
const SCENES = {
  'BELL-B01': { focus: [38, 70], strike: twinStrike, near: 2.9, light: [255, 186, 92], front: 11 },
  'KILN-B01': { focus: [62, 74], strike: 980, near: 2.8, light: [255, 132, 44], front: 14 },
  'ASH-B01': { focus: [104, 48], strike: 1120, near: 2.9, light: [255, 196, 122], front: 25 },
};
export const hasEntrance = id => Object.hasOwn(SCENES, id);
export const revealAt = id => PRELUDE + SCENES[id].strike;
/** 이름이 나와도 되는 때. 카메라가 멈춘 뒤다. */
export const nameAt = id => revealAt(id) + PULL + 250;
export const entranceSounds = id => bossCues(id).sound.map(([at, cue]) => [at + PRELUDE, cue]);
export const ENTRANCE_END = 60000; // 글을 읽는 동안에도 불씨와 숨이 이어진다

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, u) => a + (b - a) * u;
const ease = u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/** 배경 그림(480x270) 위에서 두 몸이 놓이는 자리. 세로 화면은 폭이 좁아 주인공이 더 다가선다. */
export function placement(id, tall = false) {
  const shot = shotFor(SHOTS[id]), k = ART_SCALE * LANE.scale;
  const front = LANE.boss[0] + (SCENES[id].front - 80) * k; // 전투의 원거리에서 보스 앞쪽 윤곽
  const close = tall ? .86 : 1, size = k * shot.grow * shot.size * close;
  const edge = onScene({ x: front, y: LANE.boss[1] }, shot), feet = onScene({ x: LANE.hero[0], y: LANE.hero[1] }, shot);
  return { boss: { x: edge.x - SCENES[id].front * size, y: edge.y - 144 * size, size },
    hero: { x: tall ? edge.x - 26 : feet.x, y: feet.y, size: ART_SCALE * shot.size * close } };
}

/** 배경과 몸을 함께 비추는 카메라 하나. 그림 밖은 보이지 않는다. */
export function entranceCamera(id, time, aspect = 16 / 9) {
  const { focus, near } = SCENES[id], tall = aspect < 1.2, { boss, hero } = placement(id, tall);
  const u = ease(clamp((time - revealAt(id)) / PULL));
  const end = tall ? { z: 1, x: (hero.x - 38 + boss.x + 136 * boss.size) / 2, y: 135 } : { z: Math.max(1.06, aspect / (16 / 9)), x: 240, y: 138 };
  const z = 1 / mix(1 / (near + .16 * clamp(time / revealAt(id))), 1 / end.z, u);
  const x = mix(boss.x + focus[0] * boss.size, end.x, u), y = mix(boss.y + focus[1] * boss.size, end.y, u);
  const hh = 135 / z, hw = hh * aspect;
  return { z, x: hw * 2 >= 480 ? 240 : clamp(x, hw, 480 - hw), y: clamp(y, hh, 270 - hh), u };
}

/** 몸이 얼마나 드러났는지 0..1. */
export const revealed = (id, time) => clamp((time - revealAt(id)) / 620);

let layers;
function layer(i, w, h) {
  layers ??= [];
  const c = layers[i] ??= document.createElement('canvas');
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.imageSmoothingEnabled = false;
  return g;
}

function pool(g, x, y, rx, ry, color, a) {
  if (a <= .004) return;
  g.save();
  g.translate(x, y); g.scale(rx, ry);
  const p = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  p.addColorStop(0, rgba(color, a)); p.addColorStop(.4, rgba(color, a * .42)); p.addColorStop(1, rgba(color, 0));
  g.fillStyle = p;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

/** 그림 한 칸을 한 색의 실루엣으로. */
function silhouette(i, image, [sx, sy], cell, color) {
  const g = layer(i, cell, cell);
  g.drawImage(image, sx, sy, cell, cell, 0, 0, cell, cell);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  g.fillRect(0, 0, cell, cell);
  return g.canvas;
}

export function paintEntrance(g, { id, image, ground, hero, heroImage, time, still = false }) {
  const { width, height } = g.canvas, aspect = width / height, tall = aspect < 1.2;
  const scene = SCENES[id], { boss, hero: man } = placement(id, tall), cam = entranceCamera(id, time, aspect);
  const act = time - PRELUDE, frame = bossBeat(id, act), pose = bossPose(id, frame);
  const reveal = revealAt(id), lit = revealed(id, time), since = time - reveal;
  const fx = boss.x + scene.focus[0] * boss.size, fy = boss.y + scene.focus[1] * boss.size, floor = boss.y + 144 * boss.size;
  const flicker = .82 + .1 * Math.sin(time / 73) + .08 * Math.sin(time / 31);
  const glimmer = clamp((time - 180) / 700) * flicker * (1 - lit);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
  g.fillStyle = '#04050a';
  g.fillRect(0, 0, width, height);
  const kick = !still && since >= 0 && since < 420 ? 5 * (1 - since / 420) ** 2 : 0;
  const s = height / 270 * cam.z;
  g.setTransform(s, 0, 0, s, Math.round(width / 2 - cam.x * s + kick * Math.sin(since / 17) * height / 270),
    Math.round(height / 2 - cam.y * s + kick * Math.cos(since / 13) * height / 270));

  // 장소: 같은 전투 배경을 눌러 두고, 보스의 빛이 닿은 만큼만 살린다
  if (ground) g.drawImage(ground, 0, 0, 480, 270);
  g.fillStyle = `rgba(4,5,13,${mix(.94, .56, lit)})`;
  g.fillRect(0, 0, 480, 270);
  g.globalCompositeOperation = 'lighter';
  const centre = boss.x + 80 * boss.size;
  pool(g, centre, boss.y + 70 * boss.size, 150, 120, scene.light, .3 * lit);
  pool(g, centre - 20, floor + 4, 190, 26, scene.light, .34 * lit);
  g.globalCompositeOperation = 'source-over';
  pool(g, centre, floor - 1, 74 * boss.size, 7, [3, 4, 9], .95);

  // 몸: 어두운 덩어리와 가장자리 빛이 먼저, 제 색은 빛이 번진 원 안에서만
  const breath = still ? 1 : 1 + .008 * Math.sin(time / 520);
  const body = (canvas, dx = 0, dy = 0) => g.drawImage(canvas, boss.x + dx, boss.y + dy + 144 * boss.size * (1 - breath), 160 * boss.size, 160 * boss.size * breath);
  g.globalAlpha = mix(.2 * clamp(time / 900), .75, lit);
  const rim = silhouette(0, image, pose, 160, rgba(scene.light, 1));
  body(rim, -.9, -.9); body(rim, .9, -.7);
  g.globalAlpha = 1;
  body(silhouette(0, image, pose, 160, 'rgba(8,7,15,.95)'));
  const shown = layer(1, 160, 160), radius = mix(20 + 8 * glimmer, 230, ease(lit));
  shown.drawImage(image, ...pose, 160, 160, 0, 0, 160, 160);
  shown.globalCompositeOperation = 'destination-in';
  const reach = shown.createRadialGradient(...scene.focus, radius * .35, ...scene.focus, radius);
  reach.addColorStop(0, `rgba(0,0,0,${mix(.62 * glimmer, 1, lit)})`); reach.addColorStop(1, `rgba(0,0,0,${clamp(lit * 2 - 1)})`);
  shown.fillStyle = reach;
  shown.fillRect(0, 0, 160, 160);
  body(shown.canvas);

  // 보스 자신의 불빛과 물보라 (이전 등장 그림과 같은 시각)
  const lights = layer(2, 192, 164);
  bossLights(lights, id, frame, act);
  g.globalAlpha = Math.max(lit, .35 * clamp(time / 700));
  g.drawImage(lights.canvas, boss.x - 16 * boss.size, boss.y, 192 * boss.size, 164 * boss.size);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'lighter';
  pool(g, fx, fy, 30, 26, scene.light, .34 * glimmer);
  if (since >= 0 && since < 900) {
    const w = since / 900;
    pool(g, fx, fy, 60 + 240 * w, 50 + 190 * w, scene.light, .75 * (1 - w) ** 2);
    g.strokeStyle = rgba(scene.light, .55 * (1 - w) ** 2);
    g.lineWidth = 1.2;
    g.beginPath(); g.ellipse(centre, floor + 3, 30 + 220 * w, 3 + 17 * w, 0, 0, Math.PI * 2); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';

  // 주인공: 보스 쪽에서 온 빛이 앞면만 스친다
  if (hero && heroImage) {
    const clip = hero.clip(time > reveal + 500 ? 'hero-ready' : 'hero-idle-a'), cel = hero.frameAt(clip, still ? 0 : time / 1000);
    const x = man.x - PIVOT[0] * man.size, y = man.y - PIVOT[1] * man.size, size = CELL * man.size;
    pool(g, man.x - 16, man.y, 42, 4.5, [2, 3, 8], .9);
    g.globalAlpha = .85 * lit;
    g.drawImage(silhouette(0, heroImage, [cel.x, cel.y], CELL, rgba(scene.light, 1)), x + 1, y - .5, size, size);
    g.globalAlpha = 1;
    g.drawImage(heroImage, cel.x, cel.y, CELL, CELL, x, y, size, size);
    g.globalAlpha = mix(.92, .34, lit);
    g.drawImage(silhouette(0, heroImage, [cel.x, cel.y], CELL, '#07070f'), x, y, size, size);
    g.globalAlpha = 1;
  }

  // 공기: 빛 속을 떠다니는 먼지
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) {
    const p = (time / (5200 + i * 170) + i * .381) % 1, near = i % 5 === 0;
    const x = (i * 97.3 + 26 * Math.sin(time / 1900 + i)) % 480, y = 246 - 210 * p;
    g.fillStyle = rgba(scene.light, (near ? .5 : .34) * Math.sin(Math.PI * p) * Math.max(lit, .4 * clamp(time / 900)));
    g.fillRect(x, y, near ? 1.5 : 1, near ? 1.5 : 1);
  }
  g.globalCompositeOperation = 'source-over';
  g.setTransform(1, 0, 0, 1, 0, 0);
  const edge = g.createRadialGradient(width / 2, height / 2, height * .3, width / 2, height / 2, Math.hypot(width, height) * .56);
  edge.addColorStop(0, 'rgba(2,3,8,0)'); edge.addColorStop(1, 'rgba(2,3,8,.86)');
  g.fillStyle = edge;
  g.fillRect(0, 0, width, height);
  if (!tall) {
    const bar = height * .1 * (1 - ease(clamp((time - nameAt(id) + 260) / 420)));
    g.fillStyle = '#000';
    g.fillRect(0, 0, width, bar); g.fillRect(0, height - bar, width, bar);
  }
  return lit < 1 ? 'dark' : cam.u < 1 ? 'pull' : 'hold';
}
