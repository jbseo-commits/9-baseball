// 큰 막기 (가안). 중간·먼 거리에서는 돌진, 머리 위로 돌려 막기, 바닥까지 낮추기처럼 몸 전체가 움직이는 막기를 쓴다.
// 밀착에서는 reel-guard.js의 짧은 막기를 그대로 쓴다. 화살이 큰 막기의 날에 닿지 않는 탄도도 짧은 막기로 받는다.
import { PIVOT } from './assets.js';

// 접촉 그림의 부위 아홉 곳(존 순서)과 화살을 받는 날의 양 끝. 영상 칸(180) 픽셀, 옮기기(dx) 전.
const CATCH = {
  hero: [
    { at: [[62, 85], [88, 75], [95, 88], [63, 97], [78, 96], [97, 95], [52, 145], [75, 116], [110, 143]], edge: [[83, 92], [113, 61]] },
    { at: [[112, 78], [130, 78], [145, 92], [108, 90], [122, 94], [138, 95], [80, 142], [118, 112], [142, 140]], edge: [[143, 66], [163, 75]] },
    { at: [[88, 88], [118, 77], [120, 88], [88, 102], [106, 100], [122, 100], [85, 140], [108, 118], [135, 142]], edge: [[112, 95], [149, 72]] },
    { at: [[72, 86], [98, 78], [105, 88], [70, 98], [90, 98], [102, 98], [55, 142], [85, 116], [115, 142]], edge: [[90, 95], [126, 76]] },
    { at: [[60, 88], [78, 74], [85, 90], [58, 102], [73, 95], [82, 105], [56, 140], [74, 115], [102, 142]], edge: [[85, 108], [122, 86]] },
    { at: [[58, 90], [78, 76], [88, 90], [55, 105], [73, 95], [86, 100], [55, 140], [74, 118], [105, 142]], edge: [[76, 108], [118, 100]] },
    { at: [[60, 88], [73, 83], [82, 100], [60, 108], [70, 103], [78, 112], [56, 142], [75, 122], [108, 142]], edge: [[72, 133], [102, 160]] },
    { at: [[82, 90], [102, 78], [105, 92], [78, 106], [92, 96], [106, 105], [75, 140], [95, 118], [118, 142]], edge: [[92, 113], [134, 103]] },
    { at: [[88, 92], [110, 85], [105, 95], [88, 110], [102, 108], [112, 112], [60, 142], [100, 122], [112, 145]], edge: [[120, 138], [157, 159]] },
  ],
  liv: [
    { at: [[78, 72], [96, 70], [110, 72], [80, 88], [96, 90], [105, 88], [72, 135], [95, 112], [122, 135]], edge: [[118, 63], [158, 76]] },
    { at: [[88, 78], [107, 70], [105, 85], [90, 92], [98, 85], [110, 92], [80, 135], [95, 108], [103, 128]], edge: [[113, 120], [129, 30]] },
    { at: [[80, 85], [95, 68], [110, 80], [62, 98], [95, 92], [105, 95], [70, 138], [92, 115], [112, 132]], edge: [[113, 69], [155, 55]] },
    { at: [[80, 82], [94, 80], [112, 82], [60, 92], [92, 95], [105, 92], [65, 138], [90, 118], [113, 135]], edge: [[108, 69], [155, 86]] },
    { at: [[88, 80], [106, 70], [103, 82], [78, 98], [97, 88], [112, 88], [78, 135], [95, 108], [109, 132]], edge: [[105, 87], [150, 60]] },
    { at: [[82, 80], [100, 75], [112, 82], [78, 95], [92, 88], [108, 90], [70, 138], [90, 108], [114, 135]], edge: [[110, 68], [158, 112]] },
    { at: [[65, 100], [82, 98], [95, 108], [62, 115], [80, 112], [102, 118], [68, 140], [85, 128], [120, 142]], edge: [[112, 125], [150, 142]] },
    { at: [[82, 82], [98, 78], [112, 85], [80, 95], [94, 92], [108, 92], [60, 142], [92, 112], [118, 138]], edge: [[118, 78], [157, 112]] },
    { at: [[82, 80], [98, 78], [112, 90], [80, 95], [88, 92], [105, 98], [60, 142], [92, 115], [118, 138]], edge: [[116, 60], [130, 150]] },
  ],
};

// 화살을 쏜 뒤 접촉까지 몸을 돌리는 시간(초). 비행 시간(중간 .136, 먼 거리 .164)보다 짧아
// 쏘는 순간의 열린 몸이 그대로 보인다.
export const WIDE_LEAD = { mid: .115, far: .14 };
const BEATS = ['turn', 'load', 'contact', 'press', 'exit'];
const name = (zone, beat) => `hero-reel-wide-${zone}-${beat}`;

/** 큰 막기 시트를 더한다. reel은 reel.json의 '<인물>-wide'. withGuardReel 다음에 부른다. */
export function withWideReel(art, reel, url) {
  const zones = CATCH[art.id];
  if (!reel || !url || !zones || !art.guardUrl) return art;
  const row = 'wide', { cell, cols, pivot } = reel;
  const frames = [], clips = new Map(), bodies = new Map(), framed = [];
  const contactMarks = { ...art.contactMarks }, bladeTips = { ...art.bladeTips }, cells = {};
  const rest = art.socketsStart('hero-ready');
  // 같은 칸도 막기마다 발 자리가 다르므로 (칸, 옮긴 거리)마다 프레임을 따로 둔다. 그림은 한 번만 저장한다.
  const frame = (i, dx, body) => {
    const x = i % cols * cell, y = Math.floor(i / cols) * cell;
    frames.push({ key: `${row}:${frames.length}`, x, y, sheet: row, cell, pivot: [pivot[0] - dx, pivot[1]] });
    framed.push(body);
    return { i: frames.length - 1, x, y };
  };
  const wideDefense = zones.map(({ at, edge }, zone) => {
    const step = reel.clips[`${zone}-contact`].dx[0];
    const put = ([x, y]) => [x + step - pivot[0] + PIVOT[0], y - pivot[1] + PIVOT[1]];
    const body = at.map((p, z) => { const [x, y] = put(p); return { ...rest[z], x, y }; });
    const [a, b] = edge.map(put);
    for (const beat of BEATS) {
      const pose = name(zone, beat), { frames: list, ms, dx } = reel.clips[`${zone}-${beat}`];
      const drawn = list.map((i, j) => ({ ...frame(i, dx[j], body), d: ms[j] / 1000 }));
      clips.set(pose, { name: pose, row, loop: false, next: null, total: ms.reduce((s, v) => s + v, 0) / 1000, frames: drawn });
      bodies.set(pose, body);
      contactMarks[pose] = [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
      bladeTips[pose] = [b, a];
      cells[pose] = `${row}:${drawn.at(-1).i}`;
    }
    const pose = beat => name(zone, beat), near = art.liveDefense[zone];
    return { ...near, prepare: pose('load'), contact: pose('contact'), recover: pose('press'), wide: true,
      guard: { ...near.guard, stance: pose('contact'), turn: pose('turn'), load: pose('load'), press: pose('press'), exit: pose('exit'), a, b } };
  });
  return {
    ...art, wideUrl: url, wideDefense, contactMarks, bladeTips,
    liveDefense: art.liveDefense.map(move => ({ ...move, defenseSlots: { ...move.defenseSlots, ...cells }, guard: { ...move.guard, lead: WIDE_LEAD } })),
    frames: [...art.frames, ...frames],
    clip: pose => clips.get(pose) ?? art.clip(pose),
    known: pose => clips.has(pose) || art.known(pose),
    socketsAt: (r, i) => r === row ? framed[i] : art.socketsAt(r, i),
    socketsStart: pose => bodies.get(pose) ?? art.socketsStart(pose),
    socketsFor: pose => bodies.get(pose) ?? art.socketsFor(pose),
  };
}
