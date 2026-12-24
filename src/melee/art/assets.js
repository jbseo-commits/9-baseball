// Actor art: GPT's melee pixel roster v1 (assets/melee/v1, ingested by scripts/melee-pixel-v1-ingest.py).
// Each actor has animation rows (frames + per-frame ms + loop). The stage asks for a *pose* by name; a clip
// says which row and which frames of it that pose plays, so the timeline keeps one vocabulary while the art
// supplies real in-betweens. Frames are the artist's; nothing here moves or redraws them.

import swordBody from '../../../assets/melee/final-nine/hero-body.json';
import heroUrl from '../../../assets/melee/wards/hero-wards.webp';
import baseHeroData from '../../../assets/melee/v1/hero.json';
import finisherData from '../../../assets/melee/finisher/finisher.json';
import wardData from '../../../assets/melee/wards/hero-wards.json';
import archerUrl from '../../../assets/melee/v1/archer.webp';
import archerData from '../../../assets/melee/v1/archer.json';
import bgGateUrl from '../../../assets/melee/bg-gate.webp';
import { wardPose } from './wards.js';

const heroData = {
  ...baseHeroData,
  rows: { ...baseHeroData.rows, finisher: finisherData.row, wards: wardData.row },
  sockets: swordBody.combat,
  bbox: { ...baseHeroData.bbox, finisher: finisherData.bbox, wards: wardData.bbox },
};

export const CELL = heroData.cell; // 160 logical px
export const PIVOT = heroData.pivot; // feet, [80, 144]
// Logical sprite px → world px. The figures are ~100 px tall; at 1.25 they keep the scene's composition
// (hero ~125 of 270 world px). The canvas renders at device resolution, so this is not resampled art.
export const ART_SCALE = 1.25;
export { bgGateUrl };

const row3 = (fn) => Object.fromEntries(['high', 'mid', 'low'].map((r) => [r, fn(r)]));

// pose → { row, frames?: indices in the row (default all), speed?: playback rate, loop?: override,
//          next?: pose a finished one-shot hands over to }
// The opening raise uses accepted art. The new wards are keyed by zone and stay on the authored blade at contact.
const HERO_CLIPS = {
  'hero-idle-a': { row: 'idle' },
  'hero-idle-b': { row: 'idle', frames: [2, 3, 0, 1] },
  'hero-ready': { row: 'idle' },
  ...Object.fromEntries(Object.entries(row3((r) => ({ row: `guard_${r}`, frames: [1, 2], speed: 1.6 }))).map(([r, c]) => [`hero-guard-${r}`, c])),
  ...Object.fromEntries(Object.entries(row3((r) => ({ row: `guard_${r}`, frames: [2, 3], next: 'hero-ready' }))).map(([r, c]) => [`hero-block-${r}`, c])),
  ...Object.fromEntries(Object.entries(row3((r) => ({ row: `parry_${r}`, frames: [3, 4, 5] }))).map(([r, c]) => [`hero-parry-${r}`, c])),
  ...Object.fromEntries(wardData.row.frames.map((_, zone) => [wardPose(zone), { row: 'wards', frames: [zone] }])),
  ...Object.fromEntries(Object.entries(row3((r) => ({ row: `hurt_${r}`, speed: 1.4, next: 'hero-ready' }))).map(([r, c]) => [`hero-hit-${r}`, c])),
  // the strike lands 0.09 s after the parry: wind-up (2) then the cut (3) on that beat
  'hero-counter': { row: 'counter', frames: [2, 3, 4, 5], speed: 1.2 },
  // 강반격: wind-up (1, 2) then the two-handed cut (3) at +0.15 s, through the follow-through
  'hero-heavy-counter': { row: 'heavy_counter', frames: [1, 2, 3, 4, 5], speed: 1.4 },
  // the artist's contract: advance is one combat step (front foot lands, back foot follows), then stop brakes it.
  // At 1.6x the step fills the 0.38 s dash.
  'hero-dash': { row: 'advance', speed: 1.6 },
  'hero-land': { row: 'stop', next: 'hero-ready' },
  'hero-step-back': { row: 'retreat', loop: false, speed: 1.4 },
  'hero-finisher-ready': { row: 'finisher', frames: [0, 1] },
  'hero-finisher-cut': { row: 'finisher', frames: [2] },
  'hero-finisher-after': { row: 'victory', frames: [2, 3] },
  'hero-victory': { row: 'victory' },
  'hero-down': { row: 'defeat' },
};

const ARCHER_CLIPS = {
  'archer-idle': { row: 'idle' },
  'archer-nock': { row: 'attack', frames: [0] },
  'archer-nock-retreat': { row: 'retreat_attack', frames: [0] },
  'archer-draw': { row: 'attack', frames: [1, 2] },
  ...Object.fromEntries(Object.entries({ high: [0, 1], mid: [2, 3], low: [4, 5] }).map(([r, f]) => [`archer-draw-${r}`, { row: 'aim', frames: f }])),
  'archer-loose': { row: 'attack', frames: [3, 4, 5], next: 'archer-idle' },
  'archer-draw-heavy': { row: 'heavy', frames: [0, 1, 2] },
  'archer-loose-heavy': { row: 'heavy', frames: [3, 4, 5], next: 'archer-idle' },
  'archer-draw-retreat': { row: 'retreat_attack', frames: [1, 2] },
  'archer-loose-retreat': { row: 'retreat_attack', frames: [3, 4, 5], next: 'archer-idle' },
  'archer-backstep': { row: 'retreat', loop: false, speed: 1.4, next: 'archer-idle' },
  // 피격 리액션 3단계 (가안): 약한 타는 움찔, 센 타는 상체가 꺾이고, 내려찍기는 한쪽 무릎을 꿇고 버틴다
  'archer-hit': { row: 'hurt', frames: [0, 2, 3], ms: [55, 115, 90], next: 'archer-idle' },
  'archer-sway': { row: 'hurt', frames: [0, 1, 2, 3], ms: [30, 180, 110, 90], next: 'archer-idle' },
  // 베는 동작마다 맞는 모양도 다르다: 찔리면 배를 접고, 휩쓸리면 비틀비틀 물러나고, 발치를 맞으면 다리가 풀린다
  'archer-fold': { row: 'hurt', frames: [0, 2, 3], ms: [30, 260, 90], next: 'archer-idle' },
  'archer-stumble': { row: 'hurt', frames: [1, 'retreat:3', 'retreat:4', 2, 3], ms: [90, 80, 80, 130, 80], next: 'archer-idle' },
  'archer-buckle': { row: 'hurt', frames: [2, 'defeat:1', 3], ms: [50, 260, 90], next: 'archer-idle' },
  'archer-kneel': { row: 'defeat', frames: [1, 2, 1, 0], ms: [45, 400, 80, 70], next: 'archer-idle' },
  'archer-stagger': { row: 'hurt', frames: [2, 3], next: 'archer-idle' },
  'archer-knockback': { row: 'hurt', frames: [1, 2] },
  'archer-down': { row: 'defeat' },
};

function makeArt(id, url, data, clips, idle) {
  const cache = new Map();
  const clip = (name) => {
    if (!cache.has(name)) {
      const spec = clips[name] ?? clips[idle];
      const row = data.rows[spec.row];
      const idx = spec.frames ?? row.frames.map((_, i) => i);
      const speed = spec.speed ?? 1;
      // 'retreat:3'처럼 다른 줄의 그림을 섞어 쓸 수 있다
      const frames = idx.map((ref, j) => {
        const [from, i] = typeof ref === 'string' ? [ref.split(':')[0], +ref.split(':')[1]] : [spec.row, ref];
        const cells = data.rows[from];
        return { i, ...(from !== spec.row && { row: from }), x: cells.frames[i][0], y: cells.frames[i][1], d: (spec.ms?.[j] ?? cells.ms[i]) / 1000 / speed };
      });
      cache.set(name, {
        name, row: spec.row, loop: spec.loop ?? (row.loop && !spec.frames), next: spec.next ?? null,
        frames, total: frames.reduce((sum, f) => sum + f.d, 0),
      });
    }
    return cache.get(name);
  };
  /** Frame of a clip after `elapsed` seconds: loops wrap, one-shots hold their last frame. */
  const frameAt = (c, elapsed) => {
    let t = Math.max(0, elapsed);
    if (c.loop && c.total > 0) t %= c.total;
    for (const f of c.frames) {
      if (t < f.d) return f;
      t -= f.d;
    }
    return c.frames.at(-1);
  };
  const frames = Object.entries(data.rows).flatMap(([row, r]) => r.frames.map(([x, y], i) => ({ key: `${row}:${i}`, x, y })));
  return { id, url, data, clip, frameAt, frames, known: (name) => name in clips };
}

const ARCHER_BASE = makeArt('archer', archerUrl, archerData, ARCHER_CLIPS, 'archer-idle');

// Arrowhead at the bow on the first frame after the string snaps forward.
// The ingest's silhouette centroid is still used for charge FX, not the outgoing shaft.
const ARCHER_RELEASE = { attack: [33, 72], heavy: [32, 79], retreat_attack: [37, 70] };

const toSockets = (list) => list.map(([x, y, rx, ry]) => ({ x, y, rx, ry }));

export function makeHeroArt(id, url, data, clips, wards) {
  const art = makeArt(id, url, data, clips, 'hero-idle-a');
  return {
    ...art,
    wards,
    /** Nine body sockets in the cell coordinates of one drawn frame. */
    socketsAt: (row, i) => toSockets(data.sockets[row][i]),
    socketsStart(name) {
      const c = art.clip(name);
      return toSockets(data.sockets[c.row][c.frames[0].i]);
    },
    socketsFor(name) {
      const c = art.clip(name);
      const f = c.loop ? c.frames[0] : c.frames.at(-1);
      return toSockets(data.sockets[c.row][f.i]);
    },
  };
}

export const HERO = makeHeroArt('hero', heroUrl, heroData, HERO_CLIPS, wardData.blades);

export const ARCHER_ART = {
  ...ARCHER_BASE,
  boundsAt: (row, i) => archerData.bbox[row]?.[i] ?? archerData.bbox.idle[0],
  /** Head, chest, bow and released arrow point in drawn cell coordinates. */
  pointsAt(row, i) {
    const p = archerData.points[row][i] ?? archerData.points.idle[0];
    const [x, y] = ARCHER_RELEASE[row] && archerData.events[row] === i ? ARCHER_RELEASE[row] : p.bow;
    return { head: { x: p.head[0], y: p.head[1] }, chest: { x: p.chest[0], y: p.chest[1] }, bow: { x: p.bow[0], y: p.bow[1] }, release: { x, y }, feet: { x: PIVOT[0], y: PIVOT[1] } };
  },
};

/** Timeline poses with no clip of their own (shown in the dev overlay). */
export function missingPoses(names = []) {
  return names.filter((n) => !(n.startsWith('archer') ? ARCHER_BASE.known(n) : HERO.known(n)));
}
