import { gust } from './sunset-model.js';

// Draw the two ends of each small stalk separately. Stems stay rooted and
// the intact flower heads follow their own stalk tips, including the shadows.
const px = Math.round;
function stroke(g, x, y, dx, dy, bend, color, thickness = 1) {
  const count = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.5 + Math.abs(bend));
  g.fillStyle = color;
  for (let j = 0; j <= count; j++) {
    const u = j / count;
    g.fillRect(px(x + u * dx + 4 * u * (1 - u) * bend), px(y + u * dy), thickness, 1);
  }
}

function grass(g, x, y, height, tilt, t, side) {
  for (let i = 0; i < 7; i++) {
    const q = t - i * .085;
    const pressure = gust(q, side);
    const lean = tilt + (i - 3) * 3 + pressure * 6 + Math.sin(4.8 * q + x) * 1.5;
    const h = height - (i * 5 % 13) + Math.round(2 * pressure);
    const base = x + i * 2;
    stroke(g, base, y, lean, -h, -1.5, '#17191b', 2);
    stroke(g, base, y, lean, -h, -1.5, i % 2 ? '#44341f' : '#252318');
    if (i % 3 === 0) stroke(g, base + lean, y - h, 4, -2, 0, '#b47330');
  }
}

// Tawny ears in the original painting have no stems. Draw a flexible stalk
// from behind the stone to the moving base of each ear, keeping its pixels.
function grain(g, art, t, left, x, y, w, h, rootX, rootY) {
  const q = t - y * .013;
  const pressure = gust(q, left ? x : x + 360);
  const bend = Math.round(8 * (pressure - .45) + Math.sin(q * 4));
  const dx = x + bend, dy = y + Math.round(bend * (left ? .48 : -.48));
  const tip = dx + (left ? 1 : w - 2);
  g.clearRect(x, y, w, h);
  stroke(g, rootX, rootY, tip - rootX, dy + h - 2 - rootY, left ? -2.5 : 2.5, '#45301c');
  g.drawImage(art, (left ? 0 : 360) + x, (left ? 169 : 177) + y, w, h, dx, dy, w, h);
}

export function poppies(g, art, t) {
  g.drawImage(art, 360, 177, 120, 93, 0, 0, 120, 93);
  grain(g, art, t, false, 91, 13, 19, 12, 114, 38);
  grain(g, art, t, false, 82, 25, 17, 9, 102, 43);
  // Rigid sprite cutouts from the flower atlas; no texture skewing.
  // Include row 40 of the tall bloom, up to the fixed stalk on its right.
  for (const [x, y, w, h, stemX, stemY] of [[56, 21, 21, 20, 78, 40], [44, 45, 15, 12, 64, 66]]) {
    const q = t - y * .014;
    const bend = 7 * (gust(q, 455) - .48) + 1.3 * Math.sin(3.1 * q + y);
    const dx = px(bend), dy = px(-.43 * bend);
    g.clearRect(x, y, w, h);
    const tx = x + w / 2 + dx, ty = y + h / 2 + dy;
    stroke(g, stemX, stemY, tx - stemX, ty - stemY, 1, '#30271e', 2);
    g.drawImage(art, 360 + x, 177 + y, w, h, x + dx, y + dy, w, h);
  }
  grass(g, 42, 74, 22, -9, t, 420);
  grass(g, 95, 48, 19, -8, t + .16, 474);
}

export function relic(g, art, t) {
  g.drawImage(art, 0, 169, 120, 101, 0, 0, 120, 101);
  // A worn leather tie wraps the rigid pommel. It can whip back against
  // the grip, but never detaches from it.
  g.clearRect(4, 22, 18, 19);
  for (let j = 0; j < 2; j++) {
    let x = 21, y = 22;
    for (let i = 0; i < 18; i++) {
      const f = i / 18;
      const u = -1.1 + (j ? .48 : 0) + f * (.77 + .48 * Math.sin(t * 5 - f * 6)) + .55 * (gust(t - f * .24, 26) - .5);
      g.fillStyle = j ? '#48111a' : '#741622';
      g.fillRect(px(x), px(y), 2, 2);
      x += Math.sin(u); y += Math.cos(u);
    }
  }
  grain(g, art, t, true, 58, 36, 18, 13, 51, 69);
  grain(g, art, t, true, 61, 51, 13, 9, 56, 70);
  grass(g, 50, 69, 28, 3, t, 65);
  grass(g, 73, 83, 19, 2, t + .3, 74);
  // An occasional broken glint on the edge of the hilt.
  const glint = (t * 14) % 61;
  if (glint < 10) stroke(g, 36 + glint, 43 - glint * .45, 2, -1, 0, '#f4b064');
}

export function maple(g, art, t) {
  g.drawImage(art, 0, 0, 160, 58, 0, 0, 160, 58);
  for (const [x, y, w, h, ax, ay] of [[36, 30, 29, 23, 42, 30], [125, 19, 17, 14, 125, 25]]) {
    g.clearRect(x, y, w, h);
    g.save();
    g.translate(ax, ay);
    g.rotate((.5 - gust(t, x)) * .39 + .055 * Math.sin(5 * t + x));
    g.drawImage(art, x, y, w, h, x - ax, y - ay, w, h);
    g.restore();
  }
}

const wings = [
  ['#.....#', '.##.##.', '...#...'],
  ['.......', '###.###', '...#...'],
  ['...#...', '.##.##.', '#.....#'],
  ['.......', '.##.##.', '...#...'],
];
// Clean cloud samples behind each of the eight static silhouettes. The
// actual flock travels in the vista, behind battlements and tree branches.
const birds = [[254, 78], [246, 82], [275, 82], [258, 84], [239, 87], [252, 87], [268, 89], [259, 93]];
export function flock(g, sky, t) {
  for (const [x, y] of birds) {
    // In the tight centre of the flock an upward sample would duplicate
    // the wing of a neighbour. Take clean sky to the side or below.
    const side = x === 258;
    const below = x === 252 || x === 259;
    g.drawImage(sky, side ? x + 4 : x - 4, y + (side ? -2 : below ? 2 : -6), 9, 4, x - 4, y - 2, 9, 4);
  }
  for (let i = 0; i < birds.length; i++) {
    const [x, y] = birds[i];
    const phase = (t * 10 + 145) % 370;
    const left = Math.round(x + 145 - phase + 2 * Math.sin(.63 * t + i));
    const top = Math.round(y + 2 * Math.sin(1.43 * t + i) + 4 * Math.sin(t * .75) - 1);
    const pose = Math.floor(t * 5.6 + i * 1.8) % 6;
    const cel = wings[[0, 1, 2, 3, 1, 0][pose]];
    g.fillStyle = '#532f34';
    for (const [row, line] of cel.entries()) {
      for (let j = 0; j < line.length; j++) if (line[j] === '#') g.fillRect(left + j - 3, top + row, 1, 1);
    }
  }
}
