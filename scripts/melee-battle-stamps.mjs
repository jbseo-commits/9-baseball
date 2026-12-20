// Four controls + the symbol on a leap card. Each dot is one transparent
// pixel on a 16px plate. Use the same iron, gilt and patina as the orders.
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePNG } from './lib/png.mjs';

const ink = {
  '#': '1a1218', b: '49353a', c: '784537', o: 'b16a3c', g: 'db9f55', y: 'fbd788', w: 'fff5ce',
  n: '212335', i: '36465a', a: '637d91', s: '99b5c0', l: 'dbe4d9',
  r: 'a12428', f: 'e5462d', t: 'e4834d', v: '245653', j: '46a38d', k: '89e4bb',
};
const stamps = {
  menu: [
    '................',
    '.##############.',
    '#ywwwwlllyygggo#',
    '#gooooooooccooc#',
    '.##############.',
    '................',
    '.##############.',
    '#ywwwwlllyygggo#',
    '#gooooooooccooc#',
    '.##############.',
    '................',
    '.##############.',
    '#ywwwwlllyygggo#',
    '#gooooooooccooc#',
    '.##############.',
    '................',
  ],
  undo: [
    '.....#..........',
    '....#w#.........',
    '...#ww#.........',
    '..#wwy#######...',
    '.#wwyywwwwyyg#..',
    '#wwyyygggggggg#.',
    '.#yyggccccccogo#',
    '..#ygg######cgg#',
    '...#go#.....#og#',
    '....#o#.....#oo#',
    '.....#......#oo#',
    '...........#go#.',
    '.........##go#..',
    '.......#ogyc#...',
    '.......####.....',
    '................',
  ],
  deck: [
    '....###########.',
    '...#wwwyygoyyyo#',
    '..##yiaaaaiaigo#',
    '.#g#yainnbbiiao#',
    '#yg#gignnygnaoc#',
    '#ww#gninywginao#',
    '#wl#onnywyginac#',
    '#yl#yiiyygcniao#',
    '#ys#giaogcnbigo#',
    '#ya#oinaobnaigo#',
    '#gs#oniaianaioc#',
    '#gi#gyyggcgoocb#',
    '#oa############.',
    '#gggggoocoo#....',
    '.##########.....',
    '................',
  ],
  save: [
    '......####......',
    '.....#wyyg#.....',
    '.....#wygg#.....',
    '.....#wygg#.....',
    '.....#wygg#.....',
    '..####wygg####..',
    '.#wyyywygggggo#.',
    '..#yyyggooooc#..',
    '...#yggggooc#...',
    '.#..#gggooc#..#.',
    '#l#..#gooc#..#s#',
    '#w#...#oc#...#s#',
    '#l#####c######a#',
    '#sllssssaaaaaaa#',
    '#aiiiiiiiiiiiii#',
    '.##############.',
  ],
  leap: [
    '.........######.',
    '........#wkkkkl#',
    '.........#kjjkk#',
    '........#wkjvjk#',
    '.......#wkj#.#j#',
    '......#wkj#...##',
    '.....#wkj#......',
    '.....#kj#.......',
    '....#kj#........',
    '....#j#.........',
    '...#j#..........',
    '...##...#..#..#.',
    '...#..#y##y##y#.',
    '.#y##yg#yg#yg#..',
    '#ottttttooooocc#',
    '.##############.',
  ],
};

const dest = 'assets/melee/ui-fx/battle';
mkdirSync(dest, { recursive: true });
for (const [name, rows] of Object.entries(stamps)) {
  if (rows.length !== 16 || rows.some(row => row.length !== 16)) throw Error(name);
  const data = Buffer.alloc(16 * 16 * 4);
  [...rows.join('')].forEach((key, i) => {
    if (key === '.') return;
    if (!ink[key]) throw Error(key);
    data.writeUInt32BE(parseInt(ink[key] + 'ff', 16), i * 4);
  });
  writeFileSync(dest + '/' + name + '.png', encodePNG({ width: 16, height: 16, data }));
}
