// Original 16px stamps for the four orders. Drawn on this grid.
// Rebuild with node scripts/melee-order-stamps.mjs from the project root.
import { writeFileSync } from 'node:fs';
import { encodePNG } from './lib/png.mjs';

const ink = {
  '#': '1a1218', b: '49353a', c: '784537', o: 'b16a3c', g: 'db9f55', y: 'fbd788', w: 'fff5ce',
  n: '212335', i: '36465a', a: '637d91', s: '99b5c0', l: 'dbe4d9',
  r: 'a12428', f: 'e5462d', t: 'e4834d', v: '245653', j: '46a38d', k: '89e4bb',
};
const stamps = [
  // 맡긴다. An unbound gull's feather.
  [
    '...........####.',
    '.........##wly#.',
    '.......##wlsig#.',
    '.....##wwlsign#.',
    '....#wllsiagib#.',
    '...#wls#iayv.#..',
    '...#ls#sayj##...',
    '..#slilayjsib#..',
    '.#slilaykii##...',
    '.#llsayji##.....',
    '.#sisykinn#.....',
    '..#gyii###......',
    '..#go##.........',
    '.#yc#...........',
    '.#o#............',
    '..#.............',
  ],
  // 버텨. A plated fist gripping the red reins.
  [
    '...........##...',
    '......###.#g#...',
    '...###wyg##o#...',
    '..#wy#gsb#yc#...',
    '.#yi#wsag#gr##..',
    '.#ag#sa#goywo#..',
    '#yo#la#go#yic#..',
    '#a#liiaywyob#...',
    '.#lnigaygcib#...',
    '.#isiagiibin#...',
    '..#nacbbnic#....',
    '...#ywyygg##....',
    '..#foaococ#.....',
    '.#ft#ninnn#.....',
    '#fr#r#####......',
    '.##.##..........',
  ],
  // 굳혀. Iron ribs over a bronze-edged kite shield.
  [
    '.......##.......',
    '.....##wy##.....',
    '..###wgyggg###..',
    '.#wwysllsaaggo#.',
    '.#yliiigyinino#.',
    '.#gsin#yg#nino#.',
    '.#ga##ywyg##no#.',
    '.#giigwygooino#.',
    '.#gaivyyogvinc#.',
    '.#cgivigoivnb#..',
    '..#gajinovinc#..',
    '..#cyavgoibc#...',
    '...#cgyggo##....',
    '.....#ogc#......',
    '......#c#.......',
    '.......#........',
  ],
  // 몰아쳐. A hooked bronze lance, two scarf ends behind it.
  [
    '............###.',
    '..........##wy#.',
    '........##wyyg#.',
    '......##wwssgc#.',
    '.....#wlaalyoc#.',
    '...#.###ialgc#..',
    '....###sggio#...',
    '.##..#kycoi#....',
    '#ftr#kyo##c#....',
    '.#tfgyo#..#.....',
    '..#syiffr##.....',
    '.#ygb#rrftf#....',
    '#go#f#..##r#....',
    '#c#fr#....#.....',
    '.#fr#...........',
    '..##............',
  ],
];
const width = stamps.length * 16;
const data = Buffer.alloc(width * 16 * 4);
for (const [slot, tile] of stamps.entries()) {
  if (tile.length !== 16) throw new Error('stamp height ' + slot);
  for (const [y, row] of tile.entries()) {
    if (row.length !== 16) throw new Error('stamp ' + slot + ' row ' + y);
    for (const [x, pixel] of [...row].entries()) {
      if (pixel === '.') continue;
      if (!ink[pixel]) throw new Error(pixel);
      data.writeUInt32BE(parseInt(ink[pixel] + 'ff', 16), 4 * (y * width + slot * 16 + x));
    }
  }
}
writeFileSync('assets/melee/ui-fx/order-stamps.png', encodePNG({ width, height: 16, data }));
