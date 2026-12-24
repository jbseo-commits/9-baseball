// 주인공이 맞는 자세 (작가 확정 2026-12-24, docs/melee/ART-BRIEF.ko.md). 베기 영상에서 옮긴 그림을 다시 쓴다.
// 약한 타는 맞은 높이에 따라 다르다: 머리는 고개가 돌아가고, 몸은 웅크리고, 다리는 주저앉는다.
// 센 타는 그 자세에서 바로 무기를 짚고 낮게 버틴다. 눈은 적을 본다. 버틴 뒤에는 같은 영상의 일어서는 그림으로 이어진다.
import { PIVOT } from './assets.js';

const mid = (a, b) => a.map(([x, y], z) => [Math.round((x + b[z][0]) / 2), Math.round((y + b[z][1]) / 2)]);

// 그림 번호와 부위 아홉 곳(존 순서, 칸 180 픽셀). foot은 발 기준점을 옮길 양이다.
const HERO_LOW = [[87, 117], [110, 114], [116, 128], [87, 141], [101, 129], [125, 151], [50, 151], [84, 133], [84, 155]];
const HERO_FOLD = [[87, 99], [106, 91], [114, 104], [91, 121], [101, 107], [118, 134], [54, 144], [84, 121], [104, 144]];
const LIV_LOW = [[74, 97], [92, 90], [94, 107], [57, 90], [84, 114], [104, 121], [57, 155], [74, 128], [131, 148]];
export const HURT = {
  hero: {
    high: { frame: 29, foot: [0, -7], at: [[63, 106], [66, 88], [91, 101], [60, 121], [77, 109], [94, 121], [65, 144], [81, 128], [108, 148]] },
    mid: { frame: 52, at: HERO_FOLD },
    low: { frame: 51, at: mid(HERO_LOW, HERO_FOLD) },
    // 버티는 자세도 높이마다 다르다: 머리는 비틀대며 칼을 고쳐 쥐고, 몸은 칼을 짚고, 다리는 땅에 붙는다
    brace: { high: { frame: 30, foot: [0, -7] }, mid: { frame: 50, at: HERO_LOW }, low: { frame: 48, at: HERO_LOW } },
    rise: { high: [30], mid: [53], low: [52], brace: { high: [54], mid: [52, 53], low: [51, 53] } },
  },
  liv: {
    high: { frame: 14, at: [[54, 70], [67, 60], [74, 80], [47, 84], [65, 84], [81, 67], [48, 145], [65, 101], [98, 151]] },
    mid: { frame: 33, foot: [14, 0], at: [[81, 77], [91, 60], [111, 80], [87, 97], [94, 87], [118, 101], [104, 148], [101, 107], [118, 148]] },
    low: { frame: 51, at: [[87, 90], [104, 80], [114, 97], [74, 97], [101, 104], [121, 114], [67, 148], [91, 121], [128, 148]] },
    brace: { high: { frame: 12 }, mid: { frame: 49, at: LIV_LOW }, low: { frame: 46, at: LIV_LOW } },
    rise: { high: [55], mid: [55], low: [55], brace: { high: [54], mid: [50, 51], low: [48, 51] } },
  },
};
// 전투가 끝난 자세 (작가 확정 2026-12-24). 이기면 무기를 내리고 곧게 서고, 지면 휘청이며 버티다 한 번에 무릎이 꺾인다.
// low: 내려찍은 낮은 자세에서 일어서는 앞 그림. wide는 넓은 가드 시트의 그림이다.
const wide = i => ({ frame: i, wide: true });
export const END = {
  hero: { low: [{ frame: 51 }, { frame: 52 }], stand: [{ frame: 53 }, { frame: 54 }], stagger: { frame: 30, foot: [0, -7] }, drop: { frame: 51 }, kneel: { frame: 50, at: HERO_LOW } },
  liv: { low: [{ frame: 51 }, wide(34)], stand: [wide(35), wide(36)], stagger: { frame: 12 }, drop: { frame: 51 }, kneel: { frame: 49, at: LIV_LOW } },
};
const HIT = .15, RISE = .06, BRACE = .19;

/** 맞는 자세의 클립과 부위. frames에 발 자리가 다른 그림을 더하므로 시트를 읽기 전에 부른다. */
export function hurtReel(id, frames, pivot, rest, cols) {
  const book = HURT[id], row = 'reel', clips = new Map(), bodies = new Map(), starts = new Map();
  // 공격이 쓰는 같은 그림과 부위가 섞이지 않게 따로 한 장씩 둔다
  const cel = ({ frame, foot = [0, 0], at, wide: other }) => {
    const i = frames.length;
    const drawn = other ? { ...frames[0], sheet: 'wide', x: frame % cols * frames[0].cell, y: Math.floor(frame / cols) * frames[0].cell } : frames[frame];
    frames.push({ ...drawn, key: `${row}:${i}`, pivot: [pivot[0] + foot[0], pivot[1] + foot[1]] });
    const body = at && at.map(([x, y], z) => ({ ...rest[z], x: x - pivot[0] - foot[0] + PIVOT[0], y: y - pivot[1] - foot[1] + PIVOT[1] }));
    if (body) bodies.set(i, body);
    return i;
  };
  const rise = list => list.map(frame => [cel({ frame }), RISE]);
  const add = (name, list) => {
    clips.set(name, { name, row, loop: false, next: 'hero-ready', total: list.reduce((n, [, d]) => n + d, 0),
      frames: list.map(([i, d]) => ({ i, x: frames[i].x, y: frames[i].y, d })) });
    starts.set(name, bodies.get(list[0][0]));
  };
  for (const level of ['high', 'mid', 'low']) {
    const hit = cel(book[level]);
    add('hero-hit-' + level, [[hit, HIT], ...rise(book.rise[level])]);
    add('hero-brace-hit-' + level, [[hit, .04], [cel(book.brace[level]), BRACE], ...rise(book.rise.brace[level])]);
  }
  const end = (name, list) => {
    add(name, list);
    clips.set(name, { ...clips.get(name), next: null });
    starts.set(name, bodies.get(list.at(-1)[0]) ?? rest);
  };
  const { low, stand, stagger, drop, kneel } = END[id];
  const up = () => [[cel(stand[0]), .16], [cel(stand[1]), .5]];
  end('hero-victory', up());
  end('hero-victory-rise', [[cel(low[0]), .1], [cel(low[1]), .13], ...up()]);
  end('hero-down', [[cel(stagger), .3], [cel(drop), .05], [cel(kneel), .5]]);
  return { clips, bodies, starts };
}
