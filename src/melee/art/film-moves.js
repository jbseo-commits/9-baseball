// 따로 받은 동작 영상으로 갈아 끼우는 동작 (작가 확정 2026-12-24). 새로 그리지 않고 영상의 장 번호와 머무는 시간만 적는다.
// 동작 잇기 자료(art/flow.js)와 함께 뒤늦게 도착한다. 그 전에는 예전 동작으로 싸운다.
import { PIVOT } from './assets.js';

const FILM = 288, FOOT = [83, 162];
const REELS = { lunge: 3, plunge: 4, raise: 5 }; // 영상 순서: 공격, 막기, 큰 막기 다음 (scripts/melee-flow-ingest.py)
const at = ([x, y]) => [x - FOOT[0] + PIVOT[0], y - FOOT[1] + PIVOT[1]];

export const FILM_MOVES = {
  hero: {
    clips: {
      // 파고드는 베기: 뒤로 뛰어 물러났다가, 몸을 돌려 낮게 파고든다
      'hero-reel-heroLunge-wind': ['lunge', [[50, 40], [52, 40], [55, 50], [57, 50], [59, 50], [85, 50], [87, 50], [89, 45], [91, 45]]],
      'hero-reel-heroLunge-wind-quick': ['lunge', [[87, 47], [89, 47], [91, 46]]],
      'hero-reel-heroLunge-cut': ['lunge', [[92, 80], [95, 65], [96, 60], [98, 60], [100, 70], [102, 90]]],
      // 일섬: 칼을 크게 돌려 머리 위로 들고, 땅에 내리꽂는다
      'hero-reel-finisher-wind': ['plunge', [[16, 45], [22, 45], [31, 45], [37, 45], [40, 45], [43, 45], [46, 50], [60, 100]]],
      'hero-reel-finisher-cut': ['plunge', [[107, 120], [110, 100], [114, 100], [118, 96]]],
      'hero-reel-finisher-after': ['raise', [[19, 100], [22, 80], [25, 90], [28, 90], [31, 90], [34, 90]]],
      // 보스를 이겼을 때: 무릎에서 일어나 칼을 하늘로 든다
      'hero-raise': ['raise', [[10, 160], [19, 80], [22, 80], [25, 80], [28, 80], [31, 80], [34, 100], [58, 100], [64, 80], [67, 60], [70, 60], [73, 60], [76, 500]]],
    },
    marks: { // 칼끝과 손 (칸 180 픽셀)
      'hero-reel-heroLunge-wind': { edge: [89, 111], grip: [65, 122], phase: 'load' },
      'hero-reel-heroLunge-wind-quick': { edge: [89, 111], grip: [65, 122], phase: 'load' },
      'hero-reel-heroLunge-cut': { edge: [122, 143], grip: [75, 108], phase: 'strike' },
    },
    reach: 46, // 일섬: 발 중심에서 땅에 꽂은 칼 너머 적까지 (칸 픽셀)
  },
};

/** 영상의 동작을 얹은 인물 그림. 자료에 없는 장이 하나라도 있으면 그 동작은 예전 것을 쓴다. */
export function withFilmMoves(art, data) {
  const book = FILM_MOVES[art.id];
  if (!book || data.film.length < FILM * 6) return art;
  const clips = new Map();
  for (const [name, [film, list]] of Object.entries(book.clips)) {
    const frames = list.map(([n, ms]) => ({ i: data.film[REELS[film] * FILM + n - 1], x: 0, y: 0, d: ms / 1000 }));
    if (frames.some(f => !(f.i >= 0))) continue;
    clips.set(name, { name, row: 'flow', loop: false, next: null, total: frames.reduce((n, f) => n + f.d, 0), frames });
  }
  const body = art.socketsStart('hero-ready'), posesByName = { ...art.posesByName };
  for (const [name, { edge, grip, phase }] of Object.entries(book.marks)) {
    if (clips.has(name)) posesByName[name] = { sole: [...PIVOT], track: PIVOT[0], edges: [at(edge)], grip: at(grip), cut: true, phase, arc: true };
  }
  return {
    ...art, posesByName, reelReach: clips.has('hero-reel-finisher-cut') ? book.reach : art.reelReach, plunge: clips.has('hero-reel-finisher-cut'),
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row === 'flow' ? body : art.socketsAt(row, i),
    socketsStart: name => clips.has(name) ? body : art.socketsStart(name),
    socketsFor: name => clips.has(name) ? body : art.socketsFor(name),
  };
}
