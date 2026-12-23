// 이어 그린 막기 동작 (가안). 작가가 준 막기 영상에서 존마다 서로 다른 한 장면을 접촉 그림으로 쓴다.
// 한 번 막을 때 자세를 잡고(turn, load) 받고(contact) 튕겨 낸 뒤(press) 버티는(exit) 순서가 영상 순서와 같다.
// 언제 막는지, 화살이 어디로 날아오는지는 timeline.js와 interception.js가 그대로 정한다.
import { PIVOT } from './assets.js';
import { wardPose } from './wards.js';

// 접촉 그림의 부위 아홉 곳(존 순서)과 화살을 받는 날의 양 끝. 시트 칸(180) 픽셀.
// 날은 몸 앞쪽만 잰다: 화살이 몸을 지나 닿으면 안 된다.
export const CATCH = {
  hero: [
    { at: [[80, 88], [102, 76], [111, 90], [75, 99], [96, 95], [105, 101], [68, 146], [95, 114], [124, 143]], edge: [[87, 84], [87, 42]] },
    { at: [[80, 84], [95, 73], [103, 84], [80, 97], [92, 91], [111, 97], [64, 143], [90, 113], [119, 142]], edge: [[102, 88], [130, 63]] },
    { at: [[78, 85], [95, 75], [101, 87], [78, 99], [90, 93], [108, 99], [64, 145], [90, 114], [119, 144]], edge: [[100, 94], [123, 74]] },
    { at: [[75, 86], [90, 81], [97, 93], [68, 101], [82, 98], [97, 103], [64, 147], [85, 117], [115, 143]], edge: [[87, 98], [115, 69]] },
    { at: [[73, 84], [92, 76], [97, 87], [68, 101], [86, 94], [100, 100], [64, 145], [87, 114], [117, 143]], edge: [[91, 101], [118, 78]] },
    { at: [[80, 88], [95, 80], [100, 90], [87, 96], [88, 103], [110, 100], [64, 147], [88, 114], [114, 144]], edge: [[121, 97], [153, 77]] },
    { at: [[73, 93], [88, 86], [92, 96], [73, 105], [83, 103], [88, 111], [62, 149], [80, 122], [107, 146]], edge: [[88, 135], [112, 163]] },
    { at: [[80, 90], [93, 85], [98, 95], [83, 103], [90, 101], [97, 106], [63, 149], [87, 116], [111, 147]], edge: [[113, 118], [157, 116]] },
    { at: [[75, 93], [92, 85], [93, 96], [75, 105], [85, 103], [92, 115], [62, 148], [80, 121], [108, 146]], edge: [[97, 130], [133, 150]] },
  ],
  liv: [
    { at: [[68, 65], [92, 56], [92, 70], [66, 82], [85, 80], [102, 81], [64, 139], [77, 98], [111, 139]], edge: [[97, 66], [150, 73]] },
    { at: [[68, 73], [90, 63], [98, 70], [60, 88], [87, 81], [108, 71], [64, 141], [83, 98], [111, 138]], edge: [[97, 71], [140, 41]] },
    { at: [[77, 73], [100, 60], [102, 73], [75, 82], [93, 80], [117, 66], [69, 139], [88, 98], [116, 141]], edge: [[101, 74], [135, 48]] },
    { at: [[72, 70], [92, 65], [95, 76], [70, 82], [88, 83], [100, 88], [66, 139], [82, 101], [110, 139]], edge: [[100, 78], [150, 97]] },
    { at: [[74, 64], [94, 57], [97, 68], [68, 80], [90, 78], [122, 72], [66, 140], [85, 102], [108, 138]], edge: [[90, 92], [148, 62]] },
    { at: [[80, 68], [103, 60], [107, 76], [77, 83], [93, 78], [113, 80], [69, 137], [90, 97], [115, 138]], edge: [[105, 89], [155, 60]] },
    { at: [[78, 85], [105, 81], [100, 93], [67, 86], [92, 100], [103, 112], [64, 148], [83, 112], [111, 143]], edge: [[99, 125], [128, 143]] },
    { at: [[72, 75], [95, 68], [100, 83], [75, 86], [90, 88], [110, 95], [66, 141], [80, 102], [110, 141]], edge: [[103, 87], [145, 108]] },
    { at: [[85, 81], [108, 68], [105, 85], [72, 88], [97, 91], [108, 105], [69, 144], [88, 108], [112, 144]], edge: [[103, 113], [147, 125]] },
  ],
};

// 막을 때마다 거치는 기본 자세의 부위. 화살은 이 자리를 노리고 날아온다.
export const OPEN = {
  hero: [[78, 85], [95, 75], [103, 92], [75, 98], [90, 94], [107, 101], [64, 145], [90, 119], [109, 148]],
  liv: [[72, 66], [94, 55], [97, 68], [66, 80], [90, 79], [105, 75], [72, 142], [87, 104], [108, 138]],
};

const BEATS = ['turn', 'load', 'contact', 'press', 'exit'];
const name = (zone, beat) => beat === 'contact' ? wardPose(zone) : `hero-reel-guard-${zone}-${beat}`;

/** 막기 시트를 더한다. clips는 reel.json의 '<인물>-guard'. */
export function withGuardReel(art, reel, url) {
  const zones = CATCH[art.id];
  if (!reel || !url || !zones || !art.liveDefense?.[0]?.guard) return art;
  const row = 'guard', { cell, cols, pivot } = reel;
  const frames = reel.source.map((_, i) => ({ key: `${row}:${i}`, x: i % cols * cell, y: Math.floor(i / cols) * cell, sheet: row, cell, pivot }));
  const at = ([x, y]) => [x - pivot[0] + PIVOT[0], y - pivot[1] + PIVOT[1]];
  const clips = new Map(), bodies = new Map(), cells = {};
  const rest = art.socketsStart('hero-ready');
  const add = (pose, key, zone) => {
    const { frames: list, ms } = reel.clips[key];
    clips.set(pose, { name: pose, row, loop: false, next: null, total: ms.reduce((a, b) => a + b, 0) / 1000,
      frames: list.map((i, j) => ({ i, x: frames[i].x, y: frames[i].y, d: ms[j] / 1000 })) });
    cells[pose] = `${row}:${list.at(-1)}`;
    const body = (zones[zone]?.at ?? OPEN[art.id]).map((p, z) => { const [x, y] = at(p); return { ...rest[z], x, y }; });
    bodies.set(pose, body);
    for (const i of list) if (!bodies.has(i)) bodies.set(i, body);
  };
  // 같은 칸을 여러 자세가 쓰면 먼저 넣은 부위가 남는다: 접촉, 기본 자세, 나머지 순서.
  zones.forEach((_, z) => add(name(z, 'contact'), `${z}-contact`, z));
  add('hero-reel-guard-open', 'open', null);
  add('hero-guard-mid', 'open', null);
  // 막기 사이와 카드를 고를 때 서 있는 자세도 같은 그림이어야 몸이 커졌다 작아지지 않는다
  for (const pose of ['hero-ready', 'hero-idle-a', 'hero-idle-b']) { add(pose, 'idle', null); clips.get(pose).loop = true; }
  zones.forEach((_, z) => { for (const beat of BEATS) if (beat !== 'contact') add(name(z, beat), `${z}-${beat}`, z); });
  const holds = [7, 4, 1].map(z => name(z, 'exit')); // 다음 높이로 넘어갈 때: 아래, 가운데, 위
  const contactMarks = { ...art.contactMarks }, bladeTips = { ...art.bladeTips };
  const edges = zones.map(({ edge }) => edge.map(at));
  const middle = edges.map(([a, b]) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]);
  zones.forEach((_, z) => { for (const beat of BEATS) { contactMarks[name(z, beat)] = middle[z]; bladeTips[name(z, beat)] = [edges[z][1], edges[z][0]]; } });
  const liveDefense = art.liveDefense.map((move, z) => {
    const pose = beat => name(z, beat);
    return { ...move, prepare: pose('load'), contact: pose('contact'), recover: pose('press'), handoff: holds,
      defenseSlots: { ...move.defenseSlots, ...cells },
      guard: { stance: pose('contact'), open: 'hero-reel-guard-open', turn: pose('turn'), load: pose('load'), press: pose('press'), exit: pose('exit'),
        a: edges[z][0], b: edges[z][1] } };
  });
  const wards = art.wards.map((ward, z) => ({ ...ward, contact: middle[z], tip: edges[z][1], grip: edges[z][0], rear: false }));
  return {
    ...art, guardUrl: url, liveDefense, wards, contactMarks, bladeTips,
    frames: [...art.frames, ...frames],
    clip: pose => clips.get(pose) ?? art.clip(pose),
    known: pose => clips.has(pose) || art.known(pose),
    socketsAt: (r, i) => r === row ? bodies.get(i) : art.socketsAt(r, i),
    socketsStart: pose => bodies.get(pose) ?? art.socketsStart(pose),
    socketsFor: pose => bodies.get(pose) ?? art.socketsFor(pose),
  };
}

/** 화살을 다른 존의 막기로 받게 되면 자세 잡기와 회수도 그 막기의 그림으로 맞춘다. */
export function guardBeat(pose, received) {
  const beat = /^hero-reel-guard-(\d)-(turn|load|press|exit)$/.exec(pose);
  const move = beat && received?.get(+beat[1]);
  return move ? move.guard[beat[2]] : pose;
}
