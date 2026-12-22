// 이어 그린 공격 동작 (가안). 작가가 준 동작 영상을 도트로 옮긴 시트다: scripts/melee-reel-ingest.py.
// 예전 공격은 자세 두세 장을 바꿔 보여 줬다. 여기서는 회전·도약·착지와 머리카락·천의 뒤따름이 그림으로 이어진다.
// 접촉 시각·피해·카드 규칙은 timeline.js의 것을 그대로 쓴다.
import { PIVOT } from './assets.js';
import data from '../../../assets/melee/reel/reel.json';

const sheets = import.meta.glob('../../../assets/melee/reel/*.webp', { eager: true, import: 'default', query: '?url' });
const PHASE = { 'hero-finisher-ready': 'wind', 'hero-finisher-cut': 'cut', 'hero-finisher-after': 'after' };
const REACH = { hero: 70, liv: 78 }; // 내려찍기 접촉 그림에서 발 중심부터 칼끝까지 (칸 픽셀)

// 회전 베기의 준비·접촉 그림에서 칼끝과 손 (칸 픽셀). 이동 거리와 접촉 빛이 이 점을 쓴다.
const SPIN = {
  hero: { wind: { edge: [97, 40], grip: [136, 55] }, cut: { edge: [134, 110], grip: [90, 100] } },
  liv: { wind: { edge: [4, 90], grip: [60, 80] }, cut: { edge: [158, 100], grip: [112, 70] } },
};

export function withReel(art) {
  const reel = data[art.id];
  if (!reel) return art;
  const row = 'reel', { cell, cols, pivot } = reel;
  const frames = reel.source.map((_, i) => ({ key: `${row}:${i}`, x: i % cols * cell, y: Math.floor(i / cols) * cell, sheet: row, cell, pivot }));
  const clips = new Map(Object.entries(reel.clips).map(([name, { frames: list, ms }]) => ['hero-reel-' + name, {
    name: 'hero-reel-' + name, row, loop: false, next: null, total: ms.reduce((a, b) => a + b, 0) / 1000,
    frames: list.map((i, j) => ({ i, x: frames[i].x, y: frames[i].y, d: ms[j] / 1000 })),
  }]));
  const at = ([x, y]) => [x - pivot[0] + PIVOT[0], y - pivot[1] + PIVOT[1]];
  const marks = Object.fromEntries(Object.entries(SPIN[art.id]).map(([beat, { edge, grip }]) => ['hero-reel-cleave-' + beat, {
    sole: [...PIVOT], track: PIVOT[0], edges: [at(edge)], grip: at(grip), cut: true, phase: beat === 'cut' ? 'strike' : 'load',
    arc: true, // 칼 궤적이 그림에 있다
  }]));
  // 공격 중에는 몸을 누르지 않는다. 피격 표시가 겹칠 때만 대기 자세의 부위를 쓴다.
  const body = art.socketsStart('hero-ready');
  return {
    ...art,
    reelUrl: sheets[`../../../assets/melee/reel/${art.id}.webp`], reelReach: REACH[art.id],
    posesByName: { ...art.posesByName, ...marks },
    frames: [...art.frames, ...frames],
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (r, i) => r === row ? body : art.socketsAt(r, i),
    socketsStart: name => clips.has(name) ? body : art.socketsStart(name),
    socketsFor: name => clips.has(name) ? body : art.socketsFor(name),
  };
}

/** 포즈 큐를 이어 그린 동작 이름으로. 그 인물에게 없으면 null (기존 그림을 쓴다). */
export function reelPose(art, { pose, reel, beat, swing }) {
  if (!art.reelUrl) return null;
  const name = reel ? `hero-reel-${reel}-${beat ?? PHASE[pose]}`
    : pose === 'hero-heavy-counter' ? 'hero-reel-heavy-counter'
      : pose === 'hero-counter' ? `hero-reel-counter${swing === 'fall' ? '-fall' : ''}` : null;
  return name && art.known(name) ? name : null;
}
