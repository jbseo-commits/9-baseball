// 이어 그린 공격 동작 (가안). 작가가 준 동작 영상을 도트로 옮긴 시트다: scripts/melee-reel-ingest.py.
// 예전 공격은 자세 두세 장을 바꿔 보여 줬다. 여기서는 회전·도약·착지와 머리카락·천의 뒤따름이 그림으로 이어진다.
// 접촉 시각·피해·카드 규칙은 timeline.js의 것을 그대로 쓴다.
import { PIVOT } from './assets.js';
import { withGuardReel } from './reel-guard.js';
import { withWideReel } from './reel-wide.js';
import { hurtReel } from './reel-hurt.js';
import { MOVES, moveClips } from './reel-moves.js';
import data from '../../../assets/melee/reel/reel.json';

const sheets = import.meta.glob('../../../assets/melee/reel/*.webp', { eager: true, import: 'default', query: '?url' });
const PHASE = { 'hero-finisher-ready': 'wind', 'hero-finisher-cut': 'cut', 'hero-finisher-after': 'after' };
// 연속 베기의 마지막 내려찍기: 일섬과 같은 그림을 쓰되 무기 끝을 따로 적는다 (stage/cut-chain.js)
const SLAM = { hero: { edge: [153, 152], grip: [112, 140] }, liv: { edge: [161, 152], grip: [118, 134] } };
const REACH = { hero: 70, liv: 78 }; // 내려찍기 접촉 그림에서 발 중심부터 칼끝까지 (칸 픽셀)

// 베기 카드의 준비·접촉 그림에서 칼끝과 손 (칸 픽셀). 이동 거리와 접촉 빛이 이 점을 쓴다.
// arc: 칼 궤적이 그림에 있어 따로 그리지 않는다.
const CUTS = {
  hero: {
    cleave: { arc: true, wind: { edge: [97, 40], grip: [136, 55] }, cut: { edge: [134, 110], grip: [90, 100] } },
    quickCut: { arc: true, wind: { edge: [140, 110], grip: [100, 95] }, cut: { edge: [138, 103], grip: [100, 95] } },
    heroLunge: { arc: true, wind: { edge: [32, 122], grip: [70, 100] }, cut: { edge: [165, 98], grip: [125, 92] } },
    edgeBurst: { arc: true, wind: { edge: [30, 60], grip: [80, 80] }, cut: { edge: [128, 90], grip: [95, 92] } },
  },
  liv: {
    cleave: { arc: true, wind: { edge: [4, 90], grip: [60, 80] }, cut: { edge: [158, 100], grip: [112, 70] } },
    quickCut: { wind: { edge: [49, 74], grip: [90, 75] }, cut: { edge: [170, 96], grip: [125, 98] } },
    livSweep: { wind: { edge: [23, 139], grip: [70, 100] }, cut: { edge: [138, 154], grip: [90, 125] } },
    edgeBurst: { wind: { edge: [19, 77], grip: [70, 78] }, cut: { edge: [168, 90], grip: [120, 78] } },
  },
};

export function withReel(art) {
  const reel = data[art.id];
  if (!reel) return art;
  const row = 'reel', { cell, cols, pivot } = reel;
  const frames = reel.source.map((_, i) => ({ key: `${row}:${i}`, x: i % cols * cell, y: Math.floor(i / cols) * cell, sheet: row, cell, pivot }));
  // 도는 그림은 영상에서 딛는 자리가 옮겨 다닌다. 옮길 거리(dx)가 적힌 그림은 기준점을 따로 둔 프레임으로 더한다.
  const placed = (i, dx) => dx ? frames.push({ ...frames[i], key: `${row}:${frames.length}`, pivot: [pivot[0] - dx, pivot[1]] }) - 1 : i;
  const clips = new Map(Object.entries(reel.clips).map(([name, { frames: list, ms, dx }]) => ['hero-reel-' + name, {
    name: 'hero-reel-' + name, row, loop: false, next: null, total: ms.reduce((a, b) => a + b, 0) / 1000,
    frames: list.map((i, j) => ({ i: placed(i, dx?.[j]), x: frames[i].x, y: frames[i].y, d: ms[j] / 1000 })),
  }]));
  for (const [name, clip] of moveClips(art.id, frames, row)) clips.set(name, clip);
  for (const beat of ['wind', 'cut', 'after']) clips.set(`hero-reel-chainSlam-${beat}`, { ...clips.get(`hero-reel-finisher-${beat}`), name: `hero-reel-chainSlam-${beat}` });
  // 화려한 막기 (가안): 막기 직전에 한 바퀴 돌고, 다 막으면 한 바퀴 더 돌려 마무리한다. 빈 시간이 짧으면 빠른 판을 쓴다.
  const whirl = { in: [], out: [] };
  for (const [name, clip] of [...clips]) {
    if (!name.startsWith('hero-reel-whirl')) continue;
    const quick = { ...clip, name: name + '-quick', total: clip.total * .7, frames: clip.frames.map(f => ({ ...f, d: f.d * .7 })) };
    clips.set(quick.name, quick);
    whirl[name.includes('out') ? 'out' : 'in'].push({ pose: name, span: clip.total, quick: quick.name, quickSpan: quick.total });
  }
  const at = ([x, y]) => [x - pivot[0] + PIVOT[0], y - pivot[1] + PIVOT[1]];
  const marks = {};
  for (const [card, { arc, ...beats }] of Object.entries({ ...CUTS[art.id], ...MOVES[art.id] })) for (const [beat, { edge, grip }] of Object.entries(beats)) {
    marks[`hero-reel-${card}-${beat}`] = {
      sole: [...PIVOT], track: PIVOT[0], edges: [at(edge)], grip: at(grip), cut: true, phase: beat === 'cut' ? 'strike' : 'load', arc,
    };
  }
  // 도약과 마무리에도 발 기준점을 적어 둔다. 없으면 뛰는 동안 원래 칸으로 되돌아간다
  for (const [beat, phase] of [['wind', 'load'], ['cut', 'strike'], ['after', 'recover']]) marks[`hero-reel-chainSlam-${beat}`] = {
    sole: [...PIVOT], track: PIVOT[0], edges: [at(SLAM[art.id].edge)], grip: at(SLAM[art.id].grip), cut: true, phase, arc: true,
  };
  // 공격 중에는 몸을 누르지 않는다. 피격 표시가 겹칠 때만 대기 자세의 부위를 쓴다.
  const body = art.socketsStart('hero-ready');
  const hurt = hurtReel(art.id, frames, pivot, body, cols);
  for (const [name, clip] of hurt.clips) clips.set(name, clip);
  const guarded = withGuardReel({
    ...art,
    whirl,
    cutChain: art.id,
    reelUrl: sheets[`../../../assets/melee/reel/${art.id}.webp`], reelReach: REACH[art.id],
    posesByName: { ...art.posesByName, ...marks },
    frames: [...art.frames, ...frames],
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (r, i) => r === row ? hurt.bodies.get(i) ?? body : art.socketsAt(r, i),
    socketsStart: name => hurt.starts.get(name) ?? (clips.has(name) ? body : art.socketsStart(name)),
    socketsFor: name => hurt.starts.get(name) ?? (clips.has(name) ? body : art.socketsFor(name)),
  }, data[art.id + '-guard'], sheets[`../../../assets/melee/reel/${art.id}-guard.webp`]);
  return withWideReel(guarded, data[art.id + '-wide'], sheets[`../../../assets/melee/reel/${art.id}-wide.webp`]);
}

/** 포즈 큐를 이어 그린 동작 이름으로. 그 인물에게 없으면 null (기존 그림을 쓴다). */
export function reelPose(art, { pose, reel, beat, swing, form, brace, low, fit, grand, quick }) {
  if (!art.reelUrl) return null;
  if (grand && art.known('hero-raise')) return 'hero-raise'; // 보스를 이겼을 때
  if (quick) return `hero-reel-${reel}-wind-quick`;
  if (fit < .25 && art.known(`hero-reel-${reel}-${beat}-quick`)) return `hero-reel-${reel}-${beat}-quick`; // 이어 벨 때는 뒤로 물러날 틈이 없다
  if (low) return pose + '-rise';
  if (brace) return pose.replace('hero-hit-', 'hero-brace-hit-');
  const name = reel ? `hero-reel-${reel}-${beat ?? PHASE[pose]}`
    : pose === 'hero-heavy-counter' ? 'hero-reel-heavy-counter'
      : pose === 'hero-counter' ? `hero-reel-counter${swing || form ? '-' + (swing || form) : ''}` : null;
  return name && art.known(name) ? name : null;
}
