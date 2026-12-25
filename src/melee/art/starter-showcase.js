import { filmShow } from './film-cast.js';

// 덱 선택의 짧은 시연. 몸과 자취는 전투 영상의 장 그대로고, 여기서는 날아오는 화살과 발밑의 그늘만 더한다.
export const starterReel = filmShow;

export function sampleReel(reel, t) {
  let frame = reel.frames[0][0];
  for (const [i, at] of reel.frames) if (t >= at) frame = i;
  const [w, h] = reel.size;
  return {
    frame, x: frame % reel.columns * w, y: Math.floor(frame / reel.columns) * h,
    // 쳐 낸 뒤의 부러진 화살은 영상의 장에 그려져 있다
    transit: reel.guards.map(({ hit: [hx, hy], t: at }) => {
      const age = t - at;
      return { x: hx + Math.round(Math.max(0, -age) * 506), y: hy - Math.round(Math.max(0, -age) * 58), age };
    }),
  };
}

const ARROW = [[0, 0, 5, 1, '#fff6d5'], [1, -1, 3, 3, '#cdd7e2'], [5, 0, 26, 1, '#e2a764'], [5, 1, 26, 1, '#7c4b2c'], [27, -2, 7, 2, '#c8323a'], [27, 1, 7, 2, '#7c1f2c']];

export function paintReel(g, sheet, reel, t) {
  const [w, h] = reel.size;
  const { x, y, transit } = sampleReel(reel, t);
  g.clearRect(0, 0, w, h);
  g.imageSmoothingEnabled = false;
  for (const [rx, ry, shade] of [[62, 5, '#0c091666'], [44, 3, '#0c091688']]) {
    g.fillStyle = shade;
    for (let j = -ry; j <= ry; j++) {
      const half = Math.round(rx * Math.sqrt(1 - (j / (ry + 1)) ** 2));
      g.fillRect(120 - half, 133 + j, half * 2, 1);
    }
  }
  g.drawImage(sheet, x, y, w, h, 0, 0, w, h);
  for (const { x: ax, y: ay, age } of transit) {
    if (age < -.23 || age >= 0) continue;
    for (const [dx, dy, pw, ph, colour] of ARROW) {
      g.fillStyle = colour;
      g.fillRect(ax + dx, ay + dy - Math.round(dx * .11), pw, ph);
    }
  }
}
