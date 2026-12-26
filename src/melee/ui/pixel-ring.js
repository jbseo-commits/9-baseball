// 패링 고리를 도트로 그린다. 크기와 박자는 예전 고리와 같고, 줄어들어도 도트 하나의 크기는 그대로다.
const INK = '#120d18';

/** 반지름 r(칸), 두께 t(칸)의 고리에 드는 칸. dash면 그만큼씩 끊는다. [x, y] 목록, 가운데는 0,0 */
export function ringCells(r, t = 1, dash = 0) {
  const cells = [], outer = r + t / 2, inner = r - t / 2, n = Math.ceil(outer);
  for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
    const d = Math.hypot(x, y);
    if (d >= outer || d < inner) continue;
    if (dash && Math.floor((Math.atan2(y, x) + Math.PI) * r / dash) % 2) continue;
    cells.push([x, y]);
  }
  return cells;
}

const book = new Map();
const cellsOf = (r, t, dash) => {
  const key = r + ':' + t + ':' + dash;
  if (!book.has(key)) book.set(key, ringCells(r, t, dash));
  return book.get(key);
};

/** rings: [{ r, color, t, dash }] 뒤에 온 것이 위에 놓인다. 반지름은 반 칸 단위로 맞춘다. */
export function drawRings(ctx, size, rings) {
  const mid = size >> 1, step = r => Math.round(r * 2) / 2;
  ctx.clearRect(0, 0, size, size);
  const put = (r, t, dash, color) => { ctx.fillStyle = color; for (const [x, y] of cellsOf(r, t, dash)) ctx.fillRect(mid + x, mid + y, 1, 1); };
  for (const { r, color, t = 2, dash = 0 } of rings) {
    if (!dash) put(step(r), t + 2, 0, INK); // 밝은 배경에서도 읽히는 먹선
    put(step(r), t, dash, color);
  }
}
