// 이어 그린 공격 동작 (가안). 작가가 준 동작 영상을 도트로 옮긴 시트다: scripts/melee-reel-ingest.py.
// 예전 공격은 자세 두세 장을 바꿔 보여 줬다. 여기서는 회전·도약·착지와 머리카락·천의 뒤따름이 그림으로 이어진다.
// 접촉 시각·피해·카드 규칙은 timeline.js의 것을 그대로 쓴다.
import data from '../../../assets/melee/reel/reel.json';

const sheets = import.meta.glob('../../../assets/melee/reel/*.webp', { eager: true, import: 'default', query: '?url' });
const PHASE = { 'hero-finisher-ready': 'wind', 'hero-finisher-cut': 'cut', 'hero-finisher-after': 'after' };
const REACH = { hero: 70, liv: 78 }; // 내려찍기 접촉 그림에서 발 중심부터 칼끝까지 (칸 픽셀)

export function withReel(art) {
  const reel = data[art.id];
  if (!reel) return art;
  const row = 'reel', { cell, cols, pivot } = reel;
  const frames = reel.source.map((_, i) => ({ key: `${row}:${i}`, x: i % cols * cell, y: Math.floor(i / cols) * cell, sheet: row, cell, pivot }));
  const clips = new Map(Object.entries(reel.clips).map(([name, { frames: list, ms }]) => ['hero-reel-' + name, {
    name: 'hero-reel-' + name, row, loop: false, next: null, total: ms.reduce((a, b) => a + b, 0) / 1000,
    frames: list.map((i, j) => ({ i, x: frames[i].x, y: frames[i].y, d: ms[j] / 1000 })),
  }]));
  // 공격 중에는 몸을 누르지 않는다. 피격 표시가 겹칠 때만 대기 자세의 부위를 쓴다.
  const body = art.socketsStart('hero-ready');
  return {
    ...art,
    reelUrl: sheets[`../../../assets/melee/reel/${art.id}.webp`], reelReach: REACH[art.id],
    frames: [...art.frames, ...frames],
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (r, i) => r === row ? body : art.socketsAt(r, i),
    socketsStart: name => clips.has(name) ? body : art.socketsStart(name),
    socketsFor: name => clips.has(name) ? body : art.socketsFor(name),
  };
}

/** 포즈 큐를 이어 그린 동작 이름으로. 그 인물에게 없으면 null (기존 그림을 쓴다). */
export function reelPose(art, { pose, reel, swing }) {
  if (!art.reelUrl) return null;
  const name = reel ? `hero-reel-${reel}-${PHASE[pose]}`
    : pose === 'hero-heavy-counter' ? 'hero-reel-heavy-counter'
      : pose === 'hero-counter' ? `hero-reel-counter${swing === 'fall' ? '-fall' : ''}` : null;
  return name && art.known(name) ? name : null;
}
