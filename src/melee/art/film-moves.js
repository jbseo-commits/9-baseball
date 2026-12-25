// 따로 받은 동작 영상으로 갈아 끼우는 동작 (작가 확정 2026-12-24). 새로 그리지 않고 영상의 장 번호와 머무는 시간만 적는다.
// 동작 잇기 자료(art/flow.js)와 함께 뒤늦게 도착한다. 그 전에는 예전 동작으로 싸운다.
import { PIVOT } from './assets.js';

const FILM = 288, FOOT = [83, 162];
const REELS = { lunge: 3, plunge: 4, raise: 5, thrust: 6, drive: 7, retreat: 8, cleave: 9, brand: 10, ink: 11, oath: 12, moon: 13, spear: 14, dash: 3, vine: 4, chain: 5, crash: 6, dance: 7, storm: 8 }; // 영상 순서: 공격, 막기, 큰 막기 다음 (scripts/melee-flow-ingest.py)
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
      // 짧은 베기: 뒤에 둔 칼을 앞으로 짧게 뿌린다. 자취는 게임의 얇은 한 줄뿐이다
      'hero-reel-quickCut-wind': ['ink', [[47, 105], [50, 105], [53, 105], [54, 105]]],
      'hero-reel-quickCut-wind-quick': ['ink', [[51, 46], [53, 47], [55, 47]]],
      'hero-reel-quickCut-cut': ['ink', [[57, 130], [128, 80, 'brand'], [130, 80, 'brand'], [132, 80, 'brand'], [135, 90, 'brand']]],
      // 강반격: 달빛을 두른 칼을 치켜들었다가 초승달로 내려친다. 닿는 순간은 0.15초
      'hero-reel-heavy-counter': ['moon', [[56, 50], [58, 50], [60, 50], [70, 60, 'ink'], [71, 60, 'ink'], [72, 100, 'ink'], [112, 80, 'ink'], [116, 80, 'ink']]],
      // 붉은 파문: 붉은 창이 되어 파고든다 (컷신의 리프라이즈)
      'hero-reel-scarfBreak-wind': ['ink', [[47, 60], [50, 60], [53, 80]]],
      'hero-reel-scarfBreak-cut': ['spear', [[80, 60], [86, 55], [88, 50], [90, 50], [92, 55], [125, 60], [127, 60], [129, 60]]],
      // 철야 찌르기: 하얀 고리를 꿰는 찌르기 (컷신의 리프라이즈)
      'hero-reel-ironPoint-wind': ['moon', [[54, 80], [55, 80], [56, 80]]],
      'hero-reel-ironPoint-cut': ['moon', [[101, 60], [102, 60], [103, 70], [104, 60], [105, 60], [125, 60, 'spear'], [130, 60, 'brand'], [133, 60, 'brand']]],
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
      // 막은 충격에 밀려 미끄러지기 (stage/guard-slip.js)
      'hero-slip': ['retreat', [[57, 40], [59, 70], [116, 90], [122, 80], [130, 80]]],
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
      'hero-reel-quickCut-wind': { edge: [10, 107], grip: [62, 112], phase: 'load' },
      'hero-reel-quickCut-wind-quick': { edge: [10, 107], grip: [62, 112], phase: 'load' },
      'hero-reel-quickCut-cut': { edge: [150, 115], grip: [100, 98], phase: 'strike', open: true },
      'hero-reel-heavy-counter': { edge: [168, 112], grip: [97, 122], phase: 'strike' },
      'hero-reel-scarfBreak-wind': { edge: [10, 107], grip: [62, 112], phase: 'load' },
      'hero-reel-scarfBreak-cut': { edge: [172, 112], grip: [124, 112], phase: 'strike' },
      'hero-reel-ironPoint-wind': { edge: [3, 98], grip: [45, 104], phase: 'load' },
      'hero-reel-ironPoint-cut': { edge: [172, 106], grip: [118, 106], phase: 'strike' },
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
    techniques: ['heavy', 'scarfBreak', 'ironPoint'],
    reach: 52, plungeAt: 41, // 일섬: 발 중심에서 적까지, 땅에 꽂은 칼까지 (칸 픽셀)
  },
  liv: {
    clips: {
      // 돌파와 추격: 몸을 낮췄다가 땋은 머리를 날리며 달리고, 앞발로 미끄러져 멈춘다
      'hero-dash': ['dash', [[50, 35], [53, 35], [69, 40], [70, 40], [71, 42], [73, 42], [75, 42], [76, 42], [77, 62]]],
      'hero-land': ['dash', [[103, 50], [105, 50], [109, 50], [115, 45], [121, 45]]],
      // 막은 충격에 밀려 미끄러지기: 낫을 뒤로 끌며 낮게 버틴다 (stage/guard-slip.js)
      'hero-slip': ['dance', [[25, 60], [26, 60], [27, 70], [28, 70], [29, 50], [30, 50]]],
      // 짧은 베기: 겨눈 낫을 앞으로 툭 떨군다. 자취는 게임의 얇은 한 줄뿐이다
      'hero-reel-quickCut-wind': ['crash', [[14, 105], [15, 105], [16, 105], [18, 105]]],
      'hero-reel-quickCut-wind-quick': ['crash', [[15, 46], [16, 47], [18, 47]]],
      'hero-reel-quickCut-cut': ['dance', [[18, 110], [19, 90], [20, 90], [130, 75, 'vine'], [134, 75, 'vine']]],
      // 낮게 쓸기: 뒤로 뺀 낫을 발치에서 걷어 올리며 돈다
      'hero-reel-livSweep-wind': ['dance', [[20, 70], [25, 70], [27, 70], [29, 70], [30, 70], [31, 70]]],
      'hero-reel-livSweep-wind-quick': ['dance', [[29, 46], [30, 47], [31, 47]]],
      'hero-reel-livSweep-cut': ['dance', [[34, 110], [36, 130], [128, 90, 'vine'], [132, 90, 'vine']]],
      // 상처 베기: 낫을 짚고 뛰어올라 몸을 뒤집으며 두 겹의 자취로 벤다
      'hero-reel-woundCut-wind': ['chain', [[31, 60], [34, 60], [42, 60], [44, 60], [46, 60], [48, 60], [50, 60]]],
      'hero-reel-woundCut-wind-quick': ['chain', [[46, 46], [48, 47], [50, 47]]],
      'hero-reel-woundCut-cut': ['storm', [[60, 60], [61, 60], [62, 60], [63, 60], [64, 60], [130, 70], [135, 70]]],
      // 축 터뜨리기: 덩굴을 한 번 더 감아 돌리고 별빛으로 터뜨린다
      'hero-reel-edgeBurst-wind': ['vine', [[70, 60], [72, 60], [74, 60], [76, 60], [77, 60], [79, 60], [80, 60]]],
      'hero-reel-edgeBurst-wind-quick': ['vine', [[76, 46], [77, 47], [80, 47]]],
      'hero-reel-edgeBurst-cut': ['vine', [[82, 50], [83, 50], [85, 60], [86, 60], [88, 60], [89, 50], [130, 60], [134, 60]]],
      // 강반격: 몸을 던져 뒤에 끌던 낫을 돌려 친다. 닿는 순간은 0.15초
      'hero-reel-heavy-counter': ['crash', [[50, 40], [52, 40], [53, 35], [54, 35], [55, 65], [56, 70], [57, 60], [130, 75, 'vine'], [134, 77, 'vine']]],
      // 가시 휩쓸기: 공중에서 두 번 돌아 초승달로 내려앉는다 (컷신의 리프라이즈)
      'hero-reel-hookReap-wind': ['dance', [[94, 60], [96, 60], [97, 60], [98, 60], [99, 60]]],
      'hero-reel-hookReap-cut': ['dance', [[101, 60], [102, 50], [103, 50], [104, 50], [105, 50], [107, 60], [109, 60], [111, 60], [114, 60]]],
      // 갈고리 고정: 회오리 속에서 사슬을 걸어 당긴다 (컷신의 리프라이즈)
      'hero-reel-hookBind-wind': ['storm', [[64, 60], [66, 60], [68, 60], [69, 60], [70, 60]]],
      'hero-reel-hookBind-cut': ['storm', [[102, 80], [104, 70], [105, 60], [106, 60], [107, 60], [130, 70], [135, 70]]],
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
      'hero-reel-quickCut-wind': { edge: [150, 70], grip: [118, 92], phase: 'load' },
      'hero-reel-quickCut-wind-quick': { edge: [150, 70], grip: [118, 92], phase: 'load' },
      'hero-reel-quickCut-cut': { edge: [136, 108], grip: [100, 106], phase: 'strike', open: true },
      'hero-reel-livSweep-wind': { edge: [20, 130], grip: [60, 112], phase: 'load' },
      'hero-reel-livSweep-wind-quick': { edge: [20, 130], grip: [60, 112], phase: 'load' },
      'hero-reel-livSweep-cut': { edge: [152, 118], grip: [112, 104], phase: 'strike', open: true },
      'hero-reel-woundCut-wind': { edge: [120, 30], grip: [122, 80], phase: 'load' },
      'hero-reel-woundCut-wind-quick': { edge: [120, 30], grip: [122, 80], phase: 'load' },
      'hero-reel-woundCut-cut': { edge: [160, 100], grip: [120, 118], phase: 'strike' },
      'hero-reel-edgeBurst-wind': { edge: [158, 20], grip: [125, 50], phase: 'load' },
      'hero-reel-edgeBurst-wind-quick': { edge: [158, 20], grip: [125, 50], phase: 'load' },
      'hero-reel-edgeBurst-cut': { edge: [160, 55], grip: [120, 80], phase: 'strike' },
      'hero-reel-heavy-counter': { edge: [168, 95], grip: [130, 80], phase: 'strike' },
      'hero-reel-hookReap-wind': { edge: [40, 20], grip: [100, 22], phase: 'load' },
      'hero-reel-hookReap-cut': { edge: [155, 75], grip: [115, 62], phase: 'strike' },
      'hero-reel-hookBind-wind': { edge: [165, 38], grip: [125, 50], phase: 'load' },
      'hero-reel-hookBind-cut': { edge: [165, 60], grip: [115, 90], phase: 'strike' },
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
    drawn: ['cleave', 'livReap', 'livHarvest', 'woundCut', 'edgeBurst'],
    techniques: ['heavy', 'hookReap', 'hookBind'],
  },
};

/** 영상의 동작을 얹은 인물 그림. 자료에 없는 장이 하나라도 있으면 그 동작은 예전 것을 쓴다. */
export function withFilmMoves(art, data) {
  const book = FILM_MOVES[art.id];
  if (!book || !data.film.length) return art;
  const clips = new Map();
  for (const [name, [film, list]] of Object.entries(book.clips)) {
    const frames = list.map(([n, ms, other]) => ({ i: data.film[REELS[other ?? film] * FILM + n - 1], x: 0, y: 0, d: ms / 1000 }));
    if (frames.some(f => !(f.i >= 0))) continue;
    clips.set(name, { name, row: 'flow', loop: false, next: null, total: frames.reduce((n, f) => n + f.d, 0), frames });
  }
  const drawnCuts = (book.drawn ?? []).filter(move => clips.has(`hero-reel-${move}-cut`));
  const filmTechniques = (book.techniques ?? []).filter(kind => clips.has(kind === 'heavy' ? 'hero-reel-heavy-counter' : `hero-reel-${kind}-cut`) && (kind === 'heavy' || clips.has(`hero-reel-${kind}-wind`)));
  // 큰 빛줄기를 겹쳐 긋지 않는 동작 (stage/battle-light.js)
  const quiet = new Set(['quickCut', ...drawnCuts, ...filmTechniques.map(k => k === 'heavy' ? 'heavy-counter' : k)].flatMap(k => ['', '-wind', '-wind-quick', '-cut'].map(end => `hero-reel-${k}${end}`)).filter(name => clips.has(name)));
  const body = art.socketsStart('hero-ready'), posesByName = { ...art.posesByName };
  for (const [name, { edge, grip, phase, open }] of Object.entries(book.marks)) {
    if (clips.has(name)) posesByName[name] = { sole: [...PIVOT], track: PIVOT[0], edges: [at(edge)], grip: at(grip), cut: true, phase, arc: !open };
  }
  return {
    ...art, posesByName, reelReach: clips.has('hero-reel-finisher-cut') ? book.reach : art.reelReach, plunge: clips.has('hero-reel-finisher-cut'), plungeAt: book.plungeAt, slip: clips.has('hero-slip'), drawnCuts, filmTechniques, quiet, sprint: art.id === 'liv' && clips.has('hero-dash'),
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row === 'flow' ? body : art.socketsAt(row, i),
    socketsStart: name => clips.has(name) ? body : art.socketsStart(name),
    socketsFor: name => clips.has(name) ? body : art.socketsFor(name),
  };
}
