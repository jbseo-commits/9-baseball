// 카드마다 제 동작을 갖게 하는 추가 클립 (작가 확정 2026-12-24: 모션 반복감 줄이기).
// 새로 그리지 않는다. 영상에서 옮긴 시트에서 공격이 아직 안 쓴 순서를 골라 카드 일곱 장이 모두 다르게 벤다.
// frames: [그림 번호, 초]. cut의 첫 그림이 닿는 순간이다. edge와 grip은 칸 180 픽셀.
export const MOVES = {
  hero: {
    // 상처 베기: 웅크렸다가 한 점을 찌른다
    woundCut: { wind: { frames: [[63, .16], [64, .26]], edge: [18, 90], grip: [67, 79] },
      cut: { frames: [[66, .08], [67, .1], [68, .07], [69, .09], [70, .1]], edge: [143, 95], grip: [127, 95] } },
    // 검흔 베기: 머리 위로 감아 앞으로 길게 긋는다
    heroRelease: { wind: { frames: [[60, .12], [61, .14], [62, .16]], edge: [20, 47], grip: [59, 74] },
      cut: { frames: [[0, .08], [1, .08], [2, .08], [3, .1], [70, .1]], edge: [160, 103], grip: [147, 95] } },
    // 달빛 관통: 겨눴다가 제자리에서 꿰뚫는다
    heroMoon: { wind: { frames: [[63, .16], [64, .26]], edge: [18, 90], grip: [67, 79] },
      cut: { frames: [[65, .08], [67, .1], [68, .07], [69, .07]], edge: [146, 96], grip: [126, 96] } },
    // 피의 맹세: 두 바퀴를 몰아 돈다
    heroOath: { wind: { frames: [[17, .1], [18, .1], [20, .11], [21, .11]], edge: [39, 59], grip: [93, 65] },
      cut: { frames: [[22, .07], [23, .06], [24, .06], [25, .06], [27, .06], [28, .07], [70, .1]], edge: [152, 78], grip: [126, 86] } },
  },
  liv: {
    // 상처 베기: 짚고 뛰어들며 갈고리로 발치를 찍는다
    woundCut: { wind: { frames: [[0, .2], [1, .22]], edge: [155, 40], grip: [133, 74] },
      cut: { frames: [[2, .08], [3, .08], [4, .08], [6, .1], [55, .1]], edge: [161, 136], grip: [137, 105] } },
    // 가시 거두기: 등을 돌렸다가 아래에서 걷어 올린다
    livReap: { wind: { frames: [[33, .14], [34, .14], [35, .14]], edge: [27, 72], grip: [66, 95] },
      cut: { frames: [[32, .09], [31, .08], [7, .12], [55, .14]], edge: [170, 62], grip: [138, 84] } },
    // 금빛 회오리: 크게 두 바퀴 돌아 후린다
    livStorm: { wind: { frames: [[17, .13], [18, .13], [19, .14], [20, .14]], edge: [40, 58], grip: [90, 57] },
      cut: { frames: [[12, .1], [11, .09], [10, .08], [55, .1]], edge: [138, 128], grip: [104, 111] } },
    // 수확의 낫질: 머리 위로 돌려 버티고 서서 낮게 후린다
    livHarvest: { wind: { frames: [[18, .1], [19, .1], [20, .11], [21, .11]], edge: [40, 58], grip: [90, 57] },
      cut: { frames: [[11, .1], [10, .09], [9, .08], [8, .08], [55, .1]], edge: [136, 130], grip: [103, 112] } },
  },
};

/** 받아치기의 네 번째 모양: 몸을 돌리며 벤다. 닿는 순간은 다른 받아치기와 같은 0.09초다. */
export const TURN_COUNTER = {
  hero: [[56, .036], [57, .042], [58, .07], [59, .06], [60, .07], [61, .06], [63, .08]],
  liv: [[25, .036], [28, .042], [26, .08], [29, .05], [30, .08], [55, .08]],
};

export function moveClips(id, frames, row) {
  const clip = (name, list) => [name, { name, row, loop: false, next: null, total: list.reduce((n, [, d]) => n + d, 0),
    frames: list.map(([i, d]) => ({ i, x: frames[i].x, y: frames[i].y, d })) }];
  return [
    ...Object.entries(MOVES[id]).flatMap(([move, beats]) => Object.entries(beats).map(([beat, { frames: list }]) => clip(`hero-reel-${move}-${beat}`, list))),
    clip('hero-reel-counter-turn', TURN_COUNTER[id]),
  ];
}
