// 따로 받은 동작 영상으로 갈아 끼우는 동작 (작가 확정 2026-12-24). 새로 그리지 않고 영상의 장 번호와 머무는 시간만 적는다.
// 동작 잇기 자료(art/flow.js)와 함께 뒤늦게 도착한다. 그 전에는 예전 동작으로 싸운다.
import { PIVOT } from './assets.js';

const FILM = 288, FOOT = [83, 162];
const REELS = { lunge: 3, plunge: 4, raise: 5, thrust: 6, drive: 7, retreat: 8, cleave: 9, brand: 10, ink: 11, oath: 12, moon: 13, spear: 14, ward: 15, lance: 16, eclipse: 17, lunar: 18, crimson: 19, bramble: 20, gate: 21, skim: 22, beacon: 23, soar: 24, charge: 25, dash: 3, vine: 4, chain: 5, crash: 6, dance: 7, storm: 8, warding: 9, anchor: 10, petal: 11, wreath: 12, whirl: 13, coil: 14, bloom: 15, duck: 16, sunbeam: 17, leap: 18, gale: 19 }; // 영상 순서: 공격, 막기, 큰 막기 다음 (scripts/melee-flow-ingest.py)
export { FILM as FILM_LENGTH, REELS as FILM_REELS };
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
      // 달빛 관통: 보랏빛을 칼에 모았다가 제자리에서 멀리 꿰뚫는다 (stage/chain-fx.js의 moonBeam이 적까지 잇는다)
      'hero-reel-heroMoon-wind': ['moon', [[77, 70], [80, 70], [83, 70], [88, 70], [91, 70], [97, 70]]],
      'hero-reel-heroMoon-wind-quick': ['moon', [[83, 46], [91, 47], [97, 47]]],
      'hero-reel-heroMoon-cut': ['moon', [[110, 100], [118, 90], [124, 130]]],
      // 맹세의 자물쇠: 무릎을 꿇고 사슬로 몸을 잠근다. 턴을 여는 장면이다
      'hero-lock': ['gate', [[142, 50], [145, 50], [148, 60], [150, 60], [153, 80], [156, 80], [159, 120], [164, 120], [145, 80]]],
      'hero-lock-quick': ['gate', [[148, 50], [150, 50], [156, 70], [159, 120], [164, 90]]],
      // 붉은 그림자: 뒤로 물러서며 분신 셋을 세운다. 턴을 여는 장면이고, 분신은 벤 뒤에 따라 벤다 (stage.js의 shades)
      'hero-shades': ['retreat', [[58, 60], [62, 70], [66, 70], [70, 70], [75, 80], [82, 110], [90, 110], [96, 80], [100, 80]]],
      'hero-shades-quick': ['retreat', [[62, 60], [68, 60], [75, 80], [86, 120], [100, 70]]],
      // 칼 돌려막기 카드: 붉은 원을 그리며 돈다
      'hero-reel-whirl-film': ['charge', [[43, 70], [45, 75], [47, 75], [49, 70], [51, 70]]],
      'hero-reel-whirl-film-quick': ['charge', [[45, 80], [47, 80], [49, 80]]],
      'hero-reel-whirl-out-film': ['charge', [[53, 90], [45, 90], [47, 90], [49, 80], [51, 90]]],
      // 맹세의 일격: 칼을 하늘로 들어 맹세하고 무릎을 꿇으며 땅에 꽂는다
      'hero-reel-heroOath-wind': ['oath', [[47, 80], [58, 60], [59, 60], [74, 60], [75, 60], [76, 50], [77, 50]]],
      'hero-reel-heroOath-wind-quick': ['oath', [[59, 46], [75, 47], [77, 47]]],
      'hero-reel-heroOath-cut': ['oath', [[80, 90], [129, 110], [132, 60], [133, 60], [136, 60], [138, 60]]],
      // 장판 회피와 뒤로 물러나기: 바닥에 붙어 미끄러지며 아슬아슬하게 비낀다
      'hero-step-back': ['skim', [[65, 40], [71, 100], [83, 80], [87, 70], [91, 70], [95, 70]]],
      // 한 턴을 전부 막아 냈을 때의 도약 찌르기 (stage/climax.js), 붉은 분신을 끄는 돌진, 패링의 세 번째 동작
      'hero-reel-climax-wind': ['soar', [[137, 80], [139, 80], [141, 80], [143, 80], [145, 80], [147, 80], [149, 80]]],
      'hero-reel-climax-cut': ['soar', [[151, 70], [153, 70], [155, 70], [157, 70], [159, 70], [161, 70], [163, 70], [175, 70], [177, 70]]],
      'hero-dash': ['charge', [[11, 40], [13, 45], [15, 45], [17, 45], [19, 45], [21, 40], [27, 40], [29, 40], [31, 40]]],
      'hero-land': ['charge', [[33, 110], [35, 120]]],
      'hero-reel-swat-high-c-wind': ['charge', [[37, 86], [39, 86], [40, 86]]],
      'hero-reel-swat-high-c-cut': ['charge', [[45, 110], [47, 110], [49, 130]]],
      'hero-reel-swat-mid-c-wind': ['charge', [[49, 86], [50, 86], [51, 86]]],
      'hero-reel-swat-mid-c-cut': ['charge', [[53, 130], [54, 90], [39, 110]]],
      'hero-reel-swat-low-c-wind': ['charge', [[87, 86], [88, 86], [89, 86]]],
      'hero-reel-swat-low-c-cut': ['charge', [[93, 120], [95, 100], [103, 130]]],
      // 정밀 패링: 가시와 사슬이 몸을 감싸는 더 큰 막기 (stage/guard-film.js). empower는 준비 카드를 낸 턴의 시작
      'hero-reel-charm-high-a-wind': ['bramble', [[36, 86], [37, 86], [38, 86]]],
      'hero-reel-charm-high-a-cut': ['bramble', [[45, 120], [46, 120], [48, 160]]],
      'hero-reel-charm-high-b-wind': ['bramble', [[146, 86], [148, 86], [149, 86]]],
      'hero-reel-charm-high-b-cut': ['bramble', [[150, 120], [151, 120], [152, 160]]],
      'hero-reel-charm-mid-a-wind': ['bramble', [[76, 86], [78, 86], [81, 86]]],
      'hero-reel-charm-mid-a-cut': ['bramble', [[87, 90], [90, 80], [93, 80], [96, 80], [99, 90]]],
      'hero-reel-charm-mid-b-wind': ['gate', [[90, 86], [93, 86], [96, 86]]],
      'hero-reel-charm-mid-b-cut': ['gate', [[102, 110], [105, 150], [108, 150]]],
      'hero-reel-charm-low-a-wind': ['bramble', [[132, 130], [135, 130]]],
      'hero-reel-charm-low-a-cut': ['bramble', [[139, 140], [140, 110], [141, 160]]],
      'hero-reel-charm-low-b-wind': ['bramble', [[146, 86], [148, 86], [149, 86]]],
      'hero-reel-charm-low-b-cut': ['bramble', [[165, 140], [168, 120], [171, 150]]],
      'hero-empower': ['beacon', [[42, 67], [46, 67], [50, 67], [54, 67], [58, 67], [62, 67], [64, 67], [66, 67], [96, 67], [102, 67], [106, 67], [110, 67], [114, 67], [122, 67]]],
      'hero-empower-quick': ['beacon', [[50, 52], [58, 52], [62, 52], [66, 52], [96, 52], [106, 52], [114, 52], [122, 52]]],
      // 일섬: 힘을 모았다가 빛과 함께 멀리 찌른다. 처음은 전부, 다음부터 quick. spin은 베기 세 장의 마무리
      'hero-reel-finisher-lance-wind': ['lance', [[1, 181], [7, 181], [13, 181], [19, 181], [25, 181], [31, 181], [37, 181], [43, 181], [46, 181], [49, 181], [52, 181]]],
      'hero-reel-finisher-lance-wind-quick': ['lance', [[37, 96], [43, 96], [46, 96], [49, 96], [52, 96]]],
      'hero-reel-finisher-lance-cut': ['lance', [[54, 130], [55, 70], [58, 70], [61, 70], [64, 70], [70, 70], [76, 70], [79, 70], [85, 70], [91, 70], [97, 70], [103, 70]]],
      'hero-reel-finisher-eclipse-wind': ['eclipse', [[1, 142], [16, 142], [28, 142], [40, 142], [46, 142], [52, 142], [58, 142], [64, 142], [70, 142], [76, 142], [79, 142], [82, 142], [84, 142], [85, 142]]],
      'hero-reel-finisher-eclipse-wind-quick': ['eclipse', [[64, 80], [76, 80], [79, 80], [82, 80], [84, 80], [85, 80]]],
      'hero-reel-finisher-eclipse-cut': ['eclipse', [[88, 144], [91, 84], [94, 84], [97, 84], [100, 84], [103, 84], [109, 84], [112, 84], [115, 84], [118, 84]]],
      'hero-reel-spin-lunar-wind': ['lunar', [[41, 48], [44, 48], [47, 48], [50, 48], [53, 48], [56, 48], [59, 48], [62, 48], [65, 48], [68, 48], [71, 48], [74, 48], [77, 48], [80, 48], [92, 48], [95, 48], [98, 48]]],
      'hero-reel-spin-lunar-cut': ['lunar', [[101, 140], [104, 80], [107, 80], [111, 80], [114, 80], [120, 80]]],
      'hero-reel-spin-crimson-wind': ['crimson', [[56, 63], [59, 63], [62, 63], [65, 63], [68, 63], [71, 63], [74, 63], [77, 63], [80, 63], [83, 63], [86, 63], [89, 63], [92, 63]]],
      'hero-reel-spin-crimson-cut': ['crimson', [[94, 120], [95, 60], [98, 60], [101, 60], [104, 60], [107, 60], [111, 60], [117, 60]]],
      // 화살 쳐 내기: 높이마다 다른 동작을 번갈아 쓴다. brace는 가드
      'hero-reel-swat-low-a-wind': ['ward', [[20, 86], [23, 86], [26, 86]]],
      'hero-reel-swat-low-a-cut': ['ward', [[206, 80], [209, 60], [212, 60], [215, 60], [218, 60], [221, 80]]],
      'hero-reel-swat-low-b-wind': ['ward', [[47, 86], [50, 86], [53, 86]]],
      'hero-reel-swat-low-b-cut': ['ward', [[59, 90], [65, 120], [68, 150]]],
      'hero-reel-swat-mid-a-wind': ['ward', [[83, 86], [86, 86], [89, 86]]],
      'hero-reel-swat-mid-a-cut': ['ward', [[92, 80], [95, 70], [98, 90], [104, 120]]],
      'hero-reel-swat-mid-b-wind': ['ward', [[104, 86], [119, 86], [122, 86]]],
      'hero-reel-swat-mid-b-cut': ['ward', [[128, 90], [131, 80], [134, 80], [140, 110]]],
      'hero-reel-swat-high-a-wind': ['ward', [[140, 86], [143, 86], [146, 86]]],
      'hero-reel-swat-high-a-cut': ['ward', [[170, 130], [65, 90], [68, 100]]],
      'hero-reel-swat-high-b-wind': ['ward', [[224, 86], [227, 86], [230, 86]]],
      'hero-reel-swat-high-b-cut': ['ward', [[242, 110], [247, 90], [248, 120]]],
      'hero-reel-brace-low-wind': ['ward', [[23, 130], [26, 130]]],
      'hero-reel-brace-low-cut': ['ward', [[41, 120], [44, 90], [47, 90]]],
      'hero-reel-brace-mid-wind': ['ward', [[83, 130], [86, 130]]],
      'hero-reel-brace-mid-cut': ['ward', [[89, 130], [88, 80], [87, 80]]],
      'hero-reel-brace-high-wind': ['ward', [[140, 130], [143, 130]]],
      'hero-reel-brace-high-cut': ['ward', [[146, 130], [147, 80], [145, 80]]],
      // 막은 충격에 밀려 미끄러지기 (stage/guard-slip.js)
      'hero-slip': ['retreat', [[57, 40], [59, 70], [116, 90], [122, 80], [130, 80]]],
      // 보스를 이겼을 때: 무릎에서 일어나 칼을 하늘로 든다
      'hero-raise': ['raise', [[10, 160], [19, 80], [22, 80], [25, 80], [28, 80], [31, 80], [34, 100], [58, 100], [64, 80], [67, 60], [70, 60], [73, 60], [76, 500]]],
    },
    marks: { // 칼끝과 손 (칸 180 픽셀)
      'hero-reel-climax-wind': { edge: [60, 40], grip: [96, 60], phase: 'load' },
      'hero-reel-climax-cut': { edge: [150, 90], grip: [104, 96], phase: 'strike' },
      'hero-reel-finisher-lance-wind': { edge: [168, 88], grip: [112, 88], phase: 'load' },
      'hero-reel-finisher-lance-wind-quick': { edge: [168, 88], grip: [112, 88], phase: 'load' },
      'hero-reel-finisher-lance-cut': { edge: [168, 88], grip: [112, 88], phase: 'strike' },
      'hero-reel-finisher-eclipse-wind': { edge: [164, 94], grip: [112, 94], phase: 'load' },
      'hero-reel-finisher-eclipse-wind-quick': { edge: [164, 94], grip: [112, 94], phase: 'load' },
      'hero-reel-finisher-eclipse-cut': { edge: [164, 94], grip: [112, 94], phase: 'strike' },
      'hero-reel-spin-lunar-wind': { edge: [158, 100], grip: [110, 95], phase: 'load' },
      'hero-reel-spin-lunar-cut': { edge: [158, 100], grip: [110, 95], phase: 'strike' },
      'hero-reel-spin-crimson-wind': { edge: [158, 140], grip: [118, 120], phase: 'load' },
      'hero-reel-spin-crimson-cut': { edge: [158, 140], grip: [118, 120], phase: 'strike' },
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
      'hero-reel-heroMoon-wind': { edge: [128, 34], grip: [68, 92], phase: 'load' },
      'hero-reel-heroMoon-wind-quick': { edge: [128, 34], grip: [68, 92], phase: 'load' },
      'hero-reel-heroMoon-cut': { edge: [150, 103], grip: [104, 103], phase: 'strike' },
      'hero-reel-heroOath-wind': { edge: [88, 4], grip: [92, 52], phase: 'load' },
      'hero-reel-heroOath-wind-quick': { edge: [88, 4], grip: [92, 52], phase: 'load' },
      'hero-reel-heroOath-cut': { edge: [135, 150], grip: [119, 122], phase: 'strike' },
    },
    drawn: ['cleave', 'heroRelease', 'edgeBurst', 'heroOath', 'heroMoon'],
    rites: { heroLock: 'hero-lock', heroShade: 'hero-shades' }, // 턴을 여는 카드의 장면
    techniques: ['heavy', 'scarfBreak', 'ironPoint'],
    finishers: [{ name: 'lance', reach: 84 }, { name: 'eclipse', reach: 82, moon: true }], // 보통 적, 보스 (컷신과 같은 상징)
    spins: [{ name: 'spin-crimson' }, { name: 'spin-lunar', moon: true }],
    // 화살을 쳐 내는 동작과 날이 화살을 만나는 자리 (칸 픽셀). stage/guard-film.js
    catches: {
      high: { precise: [{ name: 'charm-high-a', a: [118, 50], b: [88, 20] }, { name: 'charm-high-b', a: [104, 75], b: [104, 25] }], parry: [{ name: 'swat-high-a', a: [146, 115], b: [140, 60] }, { name: 'swat-high-b', a: [146, 110], b: [140, 45] }, { name: 'swat-high-c', a: [146, 115], b: [140, 55] }], guard: [{ name: 'brace-high', a: [108, 90], b: [131, 53] }] },
      mid: { precise: [{ name: 'charm-mid-a', a: [84, 100], b: [100, 72] }, { name: 'charm-mid-b', a: [100, 97], b: [140, 97] }], parry: [{ name: 'swat-mid-a', a: [150, 102], b: [152, 78] }, { name: 'swat-mid-b', a: [150, 108], b: [150, 75] }, { name: 'swat-mid-c', a: [146, 118], b: [146, 70] }], guard: [{ name: 'brace-mid', a: [106, 110], b: [109, 95] }] },
      low: { precise: [{ name: 'charm-low-a', a: [118, 130], b: [142, 158] }, { name: 'charm-low-b', a: [118, 160], b: [146, 120] }], parry: [{ name: 'swat-low-a', a: [150, 160], b: [150, 135] }, { name: 'swat-low-b', a: [141, 140], b: [141, 100] }, { name: 'swat-low-c', a: [140, 160], b: [156, 120] }], guard: [{ name: 'brace-low', a: [118, 148], b: [145, 158] }] },
    },
    reach: 52, plungeAt: 41, // 일섬: 발 중심에서 적까지, 땅에 꽂은 칼까지 (칸 픽셀)
  },
  liv: {
    clips: {
      // 돌파와 추격: 몸을 낮췄다가 땋은 머리를 날리며 달리고, 앞발로 미끄러져 멈춘다
      'hero-dash': ['dash', [[50, 35], [53, 35], [69, 40], [70, 40], [71, 42], [73, 42], [75, 42], [76, 42], [77, 62]]],
      'hero-land': ['dash', [[103, 50], [105, 50], [109, 50], [115, 45], [121, 45]]],
      // 한 턴을 전부 막아 냈을 때의 도약 찌르기 (stage/climax.js)와 패링의 세 번째 동작
      'hero-reel-climax-wind': ['leap', [[129, 80], [131, 80], [133, 80], [135, 80], [137, 80], [138, 80], [139, 80]]],
      'hero-reel-climax-cut': ['leap', [[141, 63], [143, 63], [145, 63], [149, 63], [153, 63], [157, 63], [161, 63], [165, 63], [169, 63], [173, 63]]],
      'hero-reel-swat-high-c-wind': ['gale', [[51, 129], [52, 129]]],
      'hero-reel-swat-high-c-cut': ['gale', [[53, 110], [55, 110], [57, 130]]],
      'hero-reel-swat-mid-c-wind': ['gale', [[75, 129], [76, 129]]],
      'hero-reel-swat-mid-c-cut': ['gale', [[77, 70], [79, 70], [83, 80], [85, 70], [87, 80]]],
      'hero-reel-swat-low-c-wind': ['gale', [[42, 86, 'warding'], [45, 86, 'warding'], [48, 86, 'warding']]],
      'hero-reel-swat-low-c-cut': ['gale', [[63, 100], [65, 100], [67, 80], [69, 80]]],
      // 정밀 패링: 가시와 사슬이 몸을 감싸는 더 큰 막기 (stage/guard-film.js). empower는 준비 카드를 낸 턴의 시작
      'hero-reel-charm-high-a-wind': ['coil', [[45, 86], [47, 86], [48, 86]]],
      'hero-reel-charm-high-a-cut': ['coil', [[54, 130], [57, 130], [60, 150]]],
      'hero-reel-charm-high-b-wind': ['bloom', [[131, 86], [132, 86], [133, 86]]],
      'hero-reel-charm-high-b-cut': ['bloom', [[141, 90], [144, 100], [147, 100], [150, 110]]],
      'hero-reel-charm-mid-a-wind': ['coil', [[90, 86], [92, 86], [93, 86]]],
      'hero-reel-charm-mid-a-cut': ['coil', [[99, 70], [102, 65], [105, 65], [108, 65], [111, 65], [114, 70]]],
      'hero-reel-charm-mid-b-wind': ['bloom', [[81, 86], [84, 86], [86, 86]]],
      'hero-reel-charm-mid-b-cut': ['bloom', [[90, 90], [93, 100], [96, 100], [99, 110]]],
      'hero-reel-charm-low-a-wind': ['coil', [[126, 130], [129, 130]]],
      'hero-reel-charm-low-a-cut': ['coil', [[135, 80], [138, 80], [141, 80], [144, 80], [147, 90]]],
      'hero-reel-charm-low-b-wind': ['bloom', [[99, 86], [102, 86], [103, 86]]],
      'hero-reel-charm-low-b-cut': ['bloom', [[105, 130], [108, 120], [111, 150]]],
      'hero-empower': ['sunbeam', [[42, 73], [46, 73], [50, 73], [54, 73], [58, 73], [62, 73], [66, 73], [70, 73], [74, 73], [106, 73], [110, 73], [114, 73], [118, 73]]],
      'hero-empower-quick': ['sunbeam', [[50, 52], [54, 52], [58, 52], [66, 52], [74, 52], [106, 52], [110, 52], [118, 52]]],
      // 장판 회피와 물러나기: 몸을 젖혀 흘려보내고 낮게 미끄러진다
      'hero-step-back': ['duck', [[13, 40], [17, 60], [19, 90], [45, 80], [47, 80], [49, 80]]],
      // 일섬: 힘을 모았다가 빛과 함께 멀리 찌른다. 처음은 전부, 다음부터 quick. spin은 베기 세 장의 마무리
      'hero-reel-finisher-anchor-wind': ['anchor', [[10, 105], [16, 105], [22, 105], [25, 105], [28, 105], [34, 105], [43, 105], [49, 105], [52, 105], [55, 105], [58, 105], [61, 105], [64, 105], [67, 105], [70, 105], [73, 105], [76, 105], [79, 105], [82, 105], [85, 105]]],
      'hero-reel-finisher-anchor-wind-quick': ['anchor', [[67, 68], [70, 68], [73, 68], [76, 68], [79, 68], [82, 68], [85, 68]]],
      'hero-reel-finisher-anchor-cut': ['anchor', [[87, 136], [88, 76], [91, 76], [94, 76], [97, 76], [100, 76], [103, 76], [106, 76], [112, 76], [115, 76], [118, 76]]],
      'hero-reel-finisher-petal-wind': ['petal', [[1, 105], [10, 105], [16, 105], [22, 105], [31, 105], [37, 105], [40, 105], [43, 105], [46, 105], [49, 105], [52, 105], [55, 105], [58, 105], [61, 105], [64, 105], [67, 105], [70, 105], [73, 105], [76, 105], [78, 105]]],
      'hero-reel-finisher-petal-wind-quick': ['petal', [[61, 68], [64, 68], [67, 68], [70, 68], [73, 68], [76, 68], [78, 68]]],
      'hero-reel-finisher-petal-cut': ['petal', [[79, 144], [82, 84], [85, 84], [88, 84], [91, 84], [94, 84], [97, 84], [100, 84], [103, 84], [109, 84]]],
      'hero-reel-spin-wreath-wind': ['wreath', [[44, 43], [56, 43], [59, 43], [62, 43], [65, 43], [68, 43], [71, 43], [74, 43], [77, 43], [80, 43], [83, 43], [86, 43], [89, 43], [92, 43], [95, 43], [98, 43], [101, 43], [104, 43], [107, 43]]],
      'hero-reel-spin-wreath-cut': ['wreath', [[111, 156], [114, 96], [117, 96], [120, 96], [126, 96]]],
      'hero-reel-spin-whirl-wind': ['whirl', [[16, 35], [19, 35], [22, 35], [31, 35], [34, 35], [38, 35], [41, 35], [44, 35], [47, 35], [50, 35], [53, 35], [56, 35], [59, 35], [62, 35], [65, 35], [68, 35], [71, 35], [77, 35], [86, 35], [89, 35], [92, 35], [95, 35], [98, 35]]],
      'hero-reel-spin-whirl-cut': ['whirl', [[104, 180], [107, 120], [111, 120], [117, 120]]],
      // 화살 쳐 내기: 높이마다 다른 동작을 번갈아 쓴다. brace는 가드
      'hero-reel-swat-low-a-wind': ['warding', [[42, 86], [45, 86], [48, 86]]],
      'hero-reel-swat-low-a-cut': ['warding', [[51, 90], [54, 80], [57, 90], [60, 100]]],
      'hero-reel-swat-low-b-wind': ['warding', [[174, 86], [177, 86], [180, 86]]],
      'hero-reel-swat-low-b-cut': ['warding', [[183, 70], [186, 70], [189, 80], [195, 90], [198, 90]]],
      'hero-reel-swat-mid-a-wind': ['warding', [[18, 86], [21, 86], [24, 86]]],
      'hero-reel-swat-mid-a-cut': ['warding', [[30, 120], [33, 80], [36, 80], [39, 90]]],
      'hero-reel-swat-mid-b-wind': ['warding', [[117, 86], [118, 86], [119, 86]]],
      'hero-reel-swat-mid-b-cut': ['warding', [[120, 80], [123, 90], [126, 80], [129, 100]]],
      'hero-reel-swat-high-a-wind': ['warding', [[93, 65], [96, 65], [99, 65], [102, 65]]],
      'hero-reel-swat-high-a-cut': ['warding', [[105, 60], [108, 70], [111, 80], [114, 80], [117, 90]]],
      'hero-reel-swat-high-b-wind': ['warding', [[138, 130], [141, 130]]],
      'hero-reel-swat-high-b-cut': ['warding', [[147, 100], [150, 110], [153, 140]]],
      'hero-reel-brace-low-wind': ['warding', [[75, 130], [78, 130]]],
      'hero-reel-brace-low-cut': ['warding', [[81, 130], [80, 80], [79, 80]]],
      'hero-reel-brace-mid-wind': ['warding', [[18, 130], [21, 130]]],
      'hero-reel-brace-mid-cut': ['warding', [[42, 130], [41, 80], [40, 80]]],
      'hero-reel-brace-high-wind': ['warding', [[90, 130], [93, 130]]],
      'hero-reel-brace-high-cut': ['warding', [[99, 130], [98, 80], [97, 80]]],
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
      // 꽃비: 크게 내려베고, 꽃잎이 쏟아지는 가운데 천천히 일어선다. 턴을 여는 장면이다
      'hero-petal': ['bloom', [[159, 60], [160, 60], [162, 80], [164, 70], [170, 80], [173, 80], [176, 80], [179, 90], [182, 90]]],
      'hero-petal-quick': ['bloom', [[159, 50], [160, 50], [162, 70], [170, 70], [176, 70], [182, 80]]],
      // 사슬 말뚝: 낫을 하늘로 들었다가 땅에 박고, 사슬이 사방으로 뻗는다
      'hero-stake': ['crash', [[96, 80], [97, 70], [99, 60], [100, 60], [102, 80], [104, 110], [108, 110], [112, 90], [118, 80]]],
      'hero-stake-quick': ['crash', [[97, 60], [100, 60], [102, 70], [104, 100], [112, 90]]],
      // 금빛 회오리: 사슬 고리 속에서 돌아 오르다 한 점으로 터뜨린다
      'hero-reel-livStorm-wind': ['storm', [[71, 48], [73, 48], [75, 48], [77, 48], [79, 48], [82, 48], [85, 48], [88, 48], [91, 48], [94, 48], [97, 60]]],
      'hero-reel-livStorm-wind-quick': ['storm', [[85, 46], [91, 47], [97, 47]]],
      'hero-reel-livStorm-cut': ['storm', [[112, 90], [114, 70], [116, 100], [130, 60], [135, 60]]],
      // 낫 돌려막기 카드: 가시 고리 속에서 돌고, 덩굴을 바닥에 깔며 거둔다
      'hero-reel-whirl-film': ['dance', [[44, 70], [47, 75], [50, 75], [53, 75], [56, 70]]],
      'hero-reel-whirl-film-quick': ['dance', [[44, 80], [50, 80], [56, 80]]],
      'hero-reel-whirl-out-film': ['dance', [[59, 90], [115, 110], [118, 110], [121, 130]]],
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
      'hero-reel-climax-wind': { edge: [150, 75], grip: [96, 60], phase: 'load' },
      'hero-reel-climax-cut': { edge: [150, 92], grip: [104, 96], phase: 'strike' },
      'hero-reel-finisher-anchor-wind': { edge: [168, 112], grip: [118, 112], phase: 'load' },
      'hero-reel-finisher-anchor-wind-quick': { edge: [168, 112], grip: [118, 112], phase: 'load' },
      'hero-reel-finisher-anchor-cut': { edge: [168, 112], grip: [118, 112], phase: 'strike' },
      'hero-reel-finisher-petal-wind': { edge: [166, 98], grip: [116, 98], phase: 'load' },
      'hero-reel-finisher-petal-wind-quick': { edge: [166, 98], grip: [116, 98], phase: 'load' },
      'hero-reel-finisher-petal-cut': { edge: [166, 98], grip: [116, 98], phase: 'strike' },
      'hero-reel-spin-wreath-wind': { edge: [160, 80], grip: [110, 100], phase: 'load' },
      'hero-reel-spin-wreath-cut': { edge: [160, 80], grip: [110, 100], phase: 'strike' },
      'hero-reel-spin-whirl-wind': { edge: [156, 64], grip: [110, 85], phase: 'load' },
      'hero-reel-spin-whirl-cut': { edge: [156, 64], grip: [110, 85], phase: 'strike' },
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
      'hero-reel-livStorm-wind': { edge: [150, 60], grip: [100, 60], phase: 'load' },
      'hero-reel-livStorm-wind-quick': { edge: [150, 60], grip: [100, 60], phase: 'load' },
      'hero-reel-livStorm-cut': { edge: [128, 74], grip: [92, 92], phase: 'strike' },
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
    drawn: ['cleave', 'livReap', 'livHarvest', 'woundCut', 'edgeBurst', 'livStorm'],
    rites: { livPetal: 'hero-petal', livStake: 'hero-stake' },
    techniques: ['heavy', 'hookReap', 'hookBind'],
    finishers: [{ name: 'petal', reach: 82 }, { name: 'anchor', reach: 84 }],
    spins: [{ name: 'spin-wreath' }, { name: 'spin-whirl' }],
    // 화살을 쳐 내는 동작과 날이 화살을 만나는 자리 (칸 픽셀). stage/guard-film.js
    catches: {
      high: { precise: [{ name: 'charm-high-a', a: [116, 90], b: [134, 40] }, { name: 'charm-high-b', a: [110, 60], b: [136, 22] }], parry: [{ name: 'swat-high-a', a: [107, 110], b: [108, 45] }, { name: 'swat-high-b', a: [118, 90], b: [140, 47] }, { name: 'swat-high-c', a: [140, 100], b: [124, 48] }], guard: [{ name: 'brace-high', a: [112, 75], b: [124, 52] }] },
      mid: { precise: [{ name: 'charm-mid-a', a: [82, 72], b: [112, 122] }, { name: 'charm-mid-b', a: [106, 90], b: [136, 86] }], parry: [{ name: 'swat-mid-a', a: [148, 95], b: [150, 65] }, { name: 'swat-mid-b', a: [135, 115], b: [146, 70] }, { name: 'swat-mid-c', a: [140, 92], b: [134, 70] }], guard: [{ name: 'brace-mid', a: [110, 98], b: [150, 78] }] },
      low: { precise: [{ name: 'charm-low-a', a: [120, 150], b: [166, 110] }, { name: 'charm-low-b', a: [118, 130], b: [146, 158] }], parry: [{ name: 'swat-low-a', a: [130, 160], b: [135, 135] }, { name: 'swat-low-b', a: [140, 160], b: [150, 120] }, { name: 'swat-low-c', a: [140, 160], b: [146, 120] }], guard: [{ name: 'brace-low', a: [95, 118], b: [140, 132] }] },
    },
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
  const whole = (name, beats) => beats.every(beat => clips.has(`hero-reel-${name}-${beat}`));
  const finishers = (book.finishers ?? []).filter(f => whole(`finisher-${f.name}`, ['wind', 'wind-quick', 'cut'])).map(f => ({ ...f, full: clips.get(`hero-reel-finisher-${f.name}-wind`).total }));
  const spins = (book.spins ?? []).filter(f => whole(f.name, ['wind', 'cut'])).map(f => ({ ...f, wind: clips.get(`hero-reel-${f.name}-wind`).total }));
  const drawnCuts = (book.drawn ?? []).filter(move => clips.has(`hero-reel-${move}-cut`)).concat(spins.map(f => f.name));
  const filmTechniques = (book.techniques ?? []).filter(kind => clips.has(kind === 'heavy' ? 'hero-reel-heavy-counter' : `hero-reel-${kind}-cut`) && (kind === 'heavy' || clips.has(`hero-reel-${kind}-wind`)));
  const catches = book.catches && Object.fromEntries(Object.entries(book.catches).map(([row, kinds]) => [row, Object.fromEntries(Object.entries(kinds).map(([kind, list]) =>
    [kind, list.filter(m => ['wind', 'cut'].every(beat => clips.has(`hero-reel-${m.name}-${beat}`))).map(m => ({ ...m, a: at(m.a), b: at(m.b) }))]))]));
  const contactMarks = { ...art.contactMarks };
  for (const kinds of Object.values(catches ?? {})) for (const m of Object.values(kinds).flat()) contactMarks[`hero-reel-${m.name}-cut`] = m.a.map((v, i) => Math.round((v + m.b[i]) / 2));
  // 큰 빛줄기를 겹쳐 긋지 않는 동작 (stage/battle-light.js)
  const rites = Object.fromEntries(Object.entries(book.rites ?? {}).filter(([, pose]) => clips.has(pose) && clips.has(pose + '-quick'))
    .map(([kind, pose]) => [kind, { pose, whole: clips.get(pose).total, quick: clips.get(pose + '-quick').total }]));
  const turnFilm = ['', '-quick'].map(end => clips.get('hero-reel-whirl-film' + end)), foldFilm = clips.get('hero-reel-whirl-out-film');
  // 돌려막기 카드를 낸 턴에만 쓰는 회전. 원은 그림에 있다
  const whirlFilm = turnFilm.every(Boolean) && foldFilm ? { drawn: true, in: [{ pose: turnFilm[0].name, span: turnFilm[0].total, quick: turnFilm[1].name, quickSpan: turnFilm[1].total }],
    out: [{ pose: foldFilm.name, span: foldFilm.total }] } : null;
  const quiet = new Set(['quickCut', 'climax', ...drawnCuts, ...filmTechniques.map(k => k === 'heavy' ? 'heavy-counter' : k)].flatMap(k => ['', '-wind', '-wind-quick', '-cut'].map(end => `hero-reel-${k}${end}`)).filter(name => clips.has(name)));
  const body = art.socketsStart('hero-ready'), posesByName = { ...art.posesByName };
  for (const [name, { edge, grip, phase, open }] of Object.entries(book.marks)) {
    if (clips.has(name)) posesByName[name] = { sole: [...PIVOT], track: PIVOT[0], edges: [at(edge)], grip: at(grip), cut: true, phase, arc: !open };
  }
  return {
    ...art, rites, whirl: art.whirl && whirlFilm ? { ...art.whirl, film: whirlFilm } : art.whirl, posesByName, reelReach: clips.has('hero-reel-finisher-cut') ? book.reach : art.reelReach, plunge: clips.has('hero-reel-finisher-cut'), plungeAt: book.plungeAt, catches, contactMarks, finishers: finishers.length === 2 ? finishers : null, spins, slip: clips.has('hero-slip'), empower: clips.has('hero-empower') && clips.has('hero-empower-quick') ? { whole: clips.get('hero-empower').total, quick: clips.get('hero-empower-quick').total } : null, drawnCuts, filmTechniques, quiet, climax: clips.has('hero-reel-climax-wind') && clips.has('hero-reel-climax-cut'), sprint: clips.has('hero-dash') && (art.id === 'liv' ? true : 'rush'),
    clip: name => clips.get(name) ?? art.clip(name),
    known: name => clips.has(name) || art.known(name),
    socketsAt: (row, i) => row === 'flow' ? body : art.socketsAt(row, i),
    socketsStart: name => clips.has(name) ? body : art.socketsStart(name),
    socketsFor: name => clips.has(name) ? body : art.socketsFor(name),
  };
}
