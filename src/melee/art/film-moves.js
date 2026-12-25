// 따로 받은 동작 영상으로 갈아 끼우는 동작 (작가 확정 2026-12-24). 새로 그리지 않고 영상의 장 번호와 머무는 시간만 적는다.
// 동작 잇기 자료(art/flow.js)와 함께 뒤늦게 도착한다. 그 전에는 예전 동작으로 싸운다.
import { PIVOT } from './assets.js';

const FILM = 288, FOOT = [83, 162];
const REELS = { lunge: 3, plunge: 4, raise: 5, thrust: 6, drive: 7, retreat: 8, cleave: 9, brand: 10, ink: 11, oath: 12, dash: 3, vine: 4, chain: 5, crash: 6 }; // 영상 순서: 공격, 막기, 큰 막기 다음 (scripts/melee-flow-ingest.py)
const at = ([x, y]) => [x - FOOT[0] + PIVOT[0], y - FOOT[1] + PIVOT[1]];

export const FILM_MOVES = {
  hero: {
    clips: {
      // 파고드는 베기: 뒤로 뛰어 물러났다가, 몸을 돌려 낮게 파고든다
      'hero-reel-heroLunge-wind': ['lunge', [[50, 40], [52, 40], [55, 50], [57, 50], [59, 50], [85, 50], [87, 50], [89, 45], [91, 45]]],
      'hero-reel-heroLunge-wind-quick': ['lunge', [[87, 47], [89, 47], [91, 46]]],
      'hero-reel-heroLunge-cut': ['lunge', [[92, 80], [95, 65], [96, 60], [98, 60], [100, 70], [102, 90]]],
      // 일섬: 칼을 뒤로 돌려 하늘로 치켜들고, 그대로 내려와 땅에 꽂는다
      'hero-reel-finisher-wind': ['drive', [[50, 40], [54, 40], [58, 40], [62, 45], [66, 45], [71, 60], [80, 70], [94, 38], [95, 42]]],
      'hero-reel-finisher-cut': ['drive', [[96, 130], [128, 100], [134, 100], [140, 86]]],
      'hero-reel-finisher-after': ['raise', [[19, 100], [22, 80], [25, 90], [28, 90], [31, 90], [34, 90]]],
      // 상처 베기: 칼을 겨눠 웅크렸다가 몸을 던져 한 점을 찌른다
      'hero-reel-woundCut-wind': ['thrust', [[16, 60], [20, 60], [24, 60], [28, 60], [56, 60], [58, 60], [60, 60]]],
      'hero-reel-woundCut-wind-quick': ['thrust', [[56, 47], [58, 47], [60, 46]]],
      'hero-reel-woundCut-cut': ['thrust', [[104, 90], [106, 80], [108, 80], [110, 90], [112, 100]]],
      // 일도양단: 칼을 어깨에 걸쳤다가 한 바퀴 돌며 크게 내려 벤다
      'hero-reel-cleave-wind': ['cleave', [[47, 36], [50, 36], [53, 36], [56, 36], [59, 36], [62, 36], [65, 36], [68, 36], [71, 36], [77, 36]]],
      'hero-reel-cleave-wind-quick': ['cleave', [[65, 47], [71, 47], [77, 46]]],
      'hero-reel-cleave-cut': ['cleave', [[81, 70], [84, 55], [87, 50], [90, 50], [94, 55], [98, 60], [102, 65], [106, 70]]],
      // 검흔 베기: 칼에 가시를 불러 머리 뒤로 넘겼다가 붉은 초승달로 내려 벤다
      'hero-reel-heroRelease-wind': ['brand', [[56, 60], [58, 60], [60, 60], [62, 60], [64, 60], [66, 60], [68, 60]]],
      'hero-reel-heroRelease-wind-quick': ['brand', [[62, 46], [65, 47], [68, 47]]],
      'hero-reel-heroRelease-cut': ['brand', [[71, 60], [72, 70], [73, 60], [74, 80], [118, 60], [121, 60], [124, 60]]],
      // 축 터뜨리기: 칼을 크게 휘둘러 먹빛 초승달을 그린다
      'hero-reel-edgeBurst-wind': ['ink', [[47, 60], [50, 60], [53, 60], [56, 60], [57, 60], [65, 60], [66, 60]]],
      'hero-reel-edgeBurst-wind-quick': ['ink', [[57, 46], [65, 47], [67, 47]]],
      'hero-reel-edgeBurst-cut': ['ink', [[69, 60], [70, 50], [71, 60], [72, 70], [108, 60], [112, 60], [116, 60]]],
      // 맹세의 일격: 칼을 하늘로 들어 맹세하고 무릎을 꿇으며 땅에 꽂는다
      'hero-reel-heroOath-wind': ['oath', [[47, 80], [58, 60], [59, 60], [74, 60], [75, 60], [76, 50], [77, 50]]],
      'hero-reel-heroOath-wind-quick': ['oath', [[59, 46], [75, 47], [77, 47]]],
      'hero-reel-heroOath-cut': ['oath', [[80, 90], [129, 110], [132, 60], [133, 60], [136, 60], [138, 60]]],
      // 뒤로 물러나기: 칼을 겨눈 채 미끄러져 한쪽 무릎으로 멈춘다
      'hero-step-back': ['retreat', [[56, 40], [57, 45], [59, 95], [116, 90], [122, 90], [130, 90]]],
      // 보스를 이겼을 때: 무릎에서 일어나 칼을 하늘로 든다
      'hero-raise': ['raise', [[10, 160], [19, 80], [22, 80], [25, 80], [28, 80], [31, 80], [34, 100], [58, 100], [64, 80], [67, 60], [70, 60], [73, 60], [76, 500]]],
    },
    marks: { // 칼끝과 손 (칸 180 픽셀)
      'hero-reel-heroLunge-wind': { edge: [89, 111], grip: [65, 122], phase: 'load' },
      'hero-reel-heroLunge-wind-quick': { edge: [89, 111], grip: [65, 122], phase: 'load' },
      'hero-reel-heroLunge-cut': { edge: [122, 143], grip: [75, 108], phase: 'strike' },
      'hero-reel-woundCut-wind': { edge: [115, 97], grip: [72, 104], phase: 'load' },
      'hero-reel-woundCut-wind-quick': { edge: [115, 97], grip: [72, 104], phase: 'load' },
      'hero-reel-woundCut-cut': { edge: [172, 99], grip: [106, 100], phase: 'strike' },
      'hero-reel-cleave-wind': { edge: [66, 22], grip: [118, 42], phase: 'load' },
      'hero-reel-cleave-wind-quick': { edge: [66, 22], grip: [118, 42], phase: 'load' },
      'hero-reel-cleave-cut': { edge: [166, 88], grip: [68, 100], phase: 'strike' },
      'hero-reel-heroRelease-wind': { edge: [59, 43], grip: [116, 52], phase: 'load' },
      'hero-reel-heroRelease-wind-quick': { edge: [59, 43], grip: [116, 52], phase: 'load' },
      'hero-reel-heroRelease-cut': { edge: [150, 70], grip: [85, 112], phase: 'strike' },
      'hero-reel-edgeBurst-wind': { edge: [59, 26], grip: [108, 58], phase: 'load' },
      'hero-reel-edgeBurst-wind-quick': { edge: [59, 26], grip: [108, 58], phase: 'load' },
      'hero-reel-edgeBurst-cut': { edge: [168, 112], grip: [97, 122], phase: 'strike' },
      'hero-reel-heroOath-wind': { edge: [88, 4], grip: [92, 52], phase: 'load' },
      'hero-reel-heroOath-wind-quick': { edge: [88, 4], grip: [92, 52], phase: 'load' },
      'hero-reel-heroOath-cut': { edge: [135, 150], grip: [119, 122], phase: 'strike' },
    },
    drawn: ['cleave', 'heroRelease', 'edgeBurst', 'heroOath'],
    reach: 52, plungeAt: 41, // 일섬: 발 중심에서 적까지, 땅에 꽂은 칼까지 (칸 픽셀)
  },
  liv: {
    clips: {
      // 돌파와 추격: 몸을 낮췄다가 땋은 머리를 날리며 달리고, 앞발로 미끄러져 멈춘다
      'hero-dash': ['dash', [[50, 35], [53, 35], [69, 40], [70, 40], [71, 42], [73, 42], [75, 42], [76, 42], [77, 62]]],
      'hero-land': ['dash', [[103, 50], [105, 50], [109, 50], [115, 45], [121, 45]]],
      // 가시 거두기: 황금 덩굴 속에서 한 바퀴 돌며 낫을 크게 돌린다
      'hero-reel-livReap-wind': ['vine', [[38, 60], [42, 60], [44, 60], [46, 60], [48, 60], [52, 60], [60, 60]]],
      'hero-reel-livReap-wind-quick': ['vine', [[48, 46], [52, 47], [60, 47]]],
      'hero-reel-livReap-cut': ['vine', [[64, 50], [66, 50], [68, 50], [70, 50], [72, 50], [128, 80], [132, 80]]],
      // 수확의 낫질: 낫을 짚고 돌아 갈고리를 걸고, 사슬을 당겨 땅까지 베어 내린다
      'hero-reel-livHarvest-wind': ['chain', [[28, 50], [31, 50], [34, 50], [44, 50], [47, 50], [50, 50], [53, 55], [74, 65]]],
      'hero-reel-livHarvest-wind-quick': ['chain', [[50, 46], [53, 47], [74, 47]]],
      'hero-reel-livHarvest-cut': ['chain', [[76, 60], [79, 60], [98, 50], [101, 60], [103, 60], [104, 60], [118, 80], [124, 80]]],
      // 일도양단: 낫을 하늘까지 들어 빛을 모았다가 앞의 땅을 내려찍는다
      'hero-reel-cleave-wind': ['crash', [[77, 34], [80, 34], [83, 34], [86, 34], [88, 34], [90, 34], [92, 44], [95, 52], [19, 26], [20, 34]]],
      'hero-reel-cleave-wind-quick': ['crash', [[92, 46], [95, 47], [20, 47]]],
      'hero-reel-cleave-cut': ['crash', [[21, 60], [23, 60], [25, 60], [28, 60], [30, 60], [34, 60], [38, 60]]],
    },
    marks: {
      'hero-reel-livReap-wind': { edge: [40, 23], grip: [85, 45], phase: 'load' },
      'hero-reel-livReap-wind-quick': { edge: [40, 23], grip: [85, 45], phase: 'load' },
      'hero-reel-livReap-cut': { edge: [163, 72], grip: [118, 75], phase: 'strike' },
      'hero-reel-livHarvest-wind': { edge: [98, 12], grip: [88, 52], phase: 'load' },
      'hero-reel-livHarvest-wind-quick': { edge: [98, 12], grip: [88, 52], phase: 'load' },
      'hero-reel-livHarvest-cut': { edge: [150, 45], grip: [105, 60], phase: 'strike' },
      'hero-reel-cleave-wind': { edge: [157, 98], grip: [120, 98], phase: 'load' },
      'hero-reel-cleave-wind-quick': { edge: [157, 98], grip: [120, 98], phase: 'load' },
      'hero-reel-cleave-cut': { edge: [150, 140], grip: [112, 120], phase: 'strike' },
    },
    drawn: ['cleave', 'livReap', 'livHarvest'],
  },
};

/** 영상의 동작을 얹은 인물 그림. 자료에 없는 장이 하나라도 있으면 그 동작은 예전 것을 쓴다. */
export function withFilmMoves(art, data) {
  const book = FILM_MOVES[art.id];
  if (!book || !data.film.length) return art;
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
    ...art, posesByName, reelReach: clips.has('hero-reel-finisher-cut') ? book.reach : art.reelReach, plunge: clips.has('hero-reel-finisher-cut'), plungeAt: book.plungeAt, drawnCuts: (book.drawn ?? []).filter(move => clips.has(`hero-reel-${move}-cut`)), sprint: art.id === 'liv' && clips.has('hero-dash'),
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row === 'flow' ? body : art.socketsAt(row, i),
    socketsStart: name => clips.has(name) ? body : art.socketsStart(name),
    socketsFor: name => clips.has(name) ? body : art.socketsFor(name),
  };
}
