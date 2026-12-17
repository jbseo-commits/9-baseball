import { gust } from './sunset-model.js';

const px = Math.round;
const { sin, cos } = Math;
const velvet = ['#300d18', '#4e0b16', '#721018', '#951218', '#b62016', '#d93616', '#ed631d'];
const braid = ['#692313', '#904317', '#b56121', '#db8532', '#f4a347', '#ffc968', '#fff099'];
const emblem = [
  '.......#.......', '......###......', '.....#####.....', '.....##.##.....',
  '......###......', '..##...#...##..', '.####..#..####.', '##..##.#.##..##',
  '#....#####....#', '....#######....', '......###......', '....#######....',
  '...#..###..#...', '..##...#...##..', '......###......', '.......#.......',
];
// The short cut, the central tongue and the frayed outer edge each have a
// different free length. Columns start on a slanted rod in the painting.
const hem = [69, 63, 60, 58, 55, 54, 57, 60, 63, 73, 84, 87, 83, 78, 76, 74, 74, 76, 78, 82, 86, 90, 96, 90];
function pixel(g, x, y, tint, w = 1, h = 1) {
  g.fillStyle = tint;
  g.fillRect(px(x), px(y), w, h);
}

// Travel a fold from the lacing to the fly, then let the tails snap back.
// The zero-displacement rail is shared by all phases and all camera scales.
export function standardFold(t, row) {
  const u = row / 96;
  const load = gust(t - .57 * u, 452);
  const wave = t * 4.26 - 7.9 * u;
  return {
    x: px(u ** 1.45 * ((load - .43) * 20 + sin(wave) * 7 + u * sin(wave * 1.72) * 2.5)),
    lift: px(u * u * (1 + load * 5 + 2 * sin(wave + .9))),
    phase: 2 * load + sin(wave) * (.3 + u) + 1.4 * u,
  };
}

// A shorter standard on the inner pier remains in the narrower 16:9 view.
// Its pole has two bronze rings. The cloth catches the same gust earlier.
export function drawGuidon(g, t) {
  pixel(g, 5, 3, '#27191c', 27, 3);
  pixel(g, 5, 3, '#be723c', 25);
  for (const x of [6, 29]) {
    pixel(g, x - 1, 2, '#643325', 3, 4);
    pixel(g, x, 2, '#ffbf63');
  }
  for (const x of [12, 23]) {
    pixel(g, x, 2, '#521322', 2, 7);
    pixel(g, x, 3, '#ec8b32', 1, 4);
  }
  for (let y = 0; y < 58; y++) {
    const u = y / 58, load = gust(t - .38 * u, 340);
    const roll = 4.6 * t - 7 * u;
    const edge = 10 + px(u * u * ((load - .43) * 11 + 4 * sin(roll)));
    for (let i = 0; i < 16; i++) {
      const end = 46 + Math.floor(Math.abs(i - 7.5) * 1.54);
      if (y > end) continue;
      const gold = i === 1 || i === 14 || y === 2 || y === end - 2 || emblem[y - 10]?.[i] === '#';
      const light = px(2.32 + 1.43 * sin(i * .85 + sin(roll) + load * 2) - u * .7);
      pixel(g, edge + i + 2, 10 + y, '#250f1780', 2);
      pixel(g, edge + i, 8 + y, i === 15 ? velvet[0] : (gold ? braid : velvet)[light]);
    }
  }
}

const hookY = i => 30 - Math.floor((i + 1) / 4);
// Masonry revealed under the moving standard. Its mortar and chipped edge
// stay on the wall, including when the pennant lifts off the stone.
export function drawPier(g) {
  const brick = ['#34282a', '#463632', '#59433a', '#453637', '#372e30', '#302728'];
  for (let i = 0; i < hem.length; i++) {
    for (let y = hookY(i); y <= Math.max(hem[i], hem[i - 1] ?? 0, hem[i + 1] ?? 0) + hookY(i) + 3; y++) {
      const course = Math.floor((y + 1) / 11), r = (y + 1) % 11;
      const seam = (i + (course % 2) * 8) % 17;
      const grain = (y * 31 + i * 13 + i * y) % 17;
      const shade = i < 3 || i > 20 ? 0 : i < 8 ? 2 : 3;
      pixel(g, 441 + i, y, r === 0 || seam === 1 ? '#211b21'
        : r === 1 && grain > 3 ? '#71553c' : brick[shade + (grain % 3)]);
    }
  }
}

export function drawStandard(g, t) {
  // A narrow cast shadow stays behind the embroidered cloth.
  let prev;
  for (let row = 0; row < 96; row++) {
    const f = standardFold(t, row);
    for (let i = 0; i < 24; i++) {
      if (row >= hem[i]) continue;
      const x = 441 + i + f.x, y = hookY(i) + row - f.lift;
      pixel(g, x + 2, y + 2, '#210d18a0', 2);
      const ridge = sin(i * .67 + f.phase) + .42 * sin(i * .31 - f.phase * 1.3);
      const light = Math.max(0, Math.min(6, px(2.35 + ridge * 1.48 + (row > 59 ? 1 : 0) + (i < 3 ? 1 : 0))));
      const gold = i === 1 || i === 22 || row === 1 || hem[i] - row <= 2
        || (row >= 14 && emblem[Math.floor((row - 14) / 1.52)]?.[i - 4] === '#');
      const color = i === 0 || i === 23 ? (i === 0 ? '#e78034' : '#421521')
        : (gold ? braid : velvet)[light];
      pixel(g, x, y, color);
      // Fill only between neighbouring folds. A one-pixel turn never
      // opens a pinhole of masonry through the fabric.
      if (row && f.x !== prev.x) pixel(g, 441 + i + prev.x, y, color);
    }
    prev = f;
  }
}

export function hangingLinks(t) {
  let x = 73, y = -6;
  const chain = [{ x, y }];
  for (let n = 0; n < 12; n++) {
    const delay = n * .024, u = t - delay;
    const angle = .018 + .041 * sin(1.61 * u - 1.5) + .072 * (gust(u - .34, 466) - .5)
      + .011 * sin(u * 3.12 - .2 * n);
    x += 9.4 * sin(angle);
    y += 9.4 * cos(angle);
    chain.push({ x, y });
  }
  return chain;
}

// Length-constrained strips: angle, not a scale factor, changes the reach.
// The lee of the gate pulls the torn ends of the sash back to the left.
export function silkPath(t, loose, pin) {
  const count = loose ? 76 : 85;
  let x = pin.x + 5, y = pin.y - 4;
  const path = [];
  for (let i = 0; i < count; i++) {
    const u = i / count, load = gust(t - .48 * u, 474);
    const wave = 4.5 * t - 9.4 * u + (loose ? .65 : 0);
    const angle = 1.57 - u * (loose ? .63 : 1.68) - (load - .45) * u * 1.12
      + (.14 + .58 * u) * sin(wave) + u * .2 * sin(wave * 1.8);
    path.push({ x, y, angle, wave });
    x -= cos(angle);
    y += sin(angle);
  }
  return path;
}

function drawSilk(g, t, loose, pin) {
  const strip = silkPath(t, loose, pin);
  for (let i = 0; i < strip.length; i++) {
    const { x, y, angle, wave } = strip[i];
    const u = i / strip.length;
    const w = Math.max(1, px((loose ? 4 : 7) * (1 - u ** 3) * (.86 + .16 * cos(wave))));
    for (let j = -w; j <= w; j++) {
      const crease = sin(wave + 1.1 * j / w) + .62 * cos(wave * .37 - j * .55);
      const light = Math.max(0, Math.min(4, px((loose ? .6 : 1.5) + crease)));
      const tint = j === -w ? '#912b22' : (i > 32 && i < 46 && j === 1 && i % 4 < 2)
        ? '#b5743c' : velvet[light];
      pixel(g, x + j * sin(angle), y + j * cos(angle), tint, 2, 2);
    }
  }
}

export function drawChain(g, t) {
  const chain = hangingLinks(t);
  drawSilk(g, t, true, chain[0]);
  for (let i = 0; i < chain.length; i++) {
    const { x, y } = chain[i];
    const face = i % 2 === 0;
    const r = face ? 4 : 1;
    for (let j = -7; j <= 7; j++) {
      const d = Math.max(0, Math.abs(j) - 4);
      const span = Math.max(0, r - d);
      for (const side of [-1, 1]) {
        const l = x + side * span;
        pixel(g, l - 1, y + j, '#0e0c14', 3);
        pixel(g, l, y + j, side < 0 ? '#513839' : '#242029');
        if (side < 0 && (j === -4 || j === -3 || j === 5)) pixel(g, l - 1, y + j, '#97603a');
      }
    }
  }
  drawSilk(g, t, false, chain[0]);
}
