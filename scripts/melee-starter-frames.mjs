// Stage the existing 108px card actors in 64 × 48 scenes. Keep the original
// pixel distance, silhouette and colours. The art director chooses one
// native framing and one contact for each actor, independently of combat.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePNG } from './lib/png.mjs';
import { canvas, swatches, steel, stone, hide, bronze, ink, sun, hot } from './lib/melee-card-workshop.mjs';
import { CARD_DEFS } from '../src/melee/engine/content.js';

const dir = 'assets/melee/repertoire/cards/';
const roles = { hero: '검은 검사', liv: '리브' };
const cards = {};

// Crop origin in the source, followed by the highlight in the card.
// Left hand pair is the swordswoman, right hand pair is Liv.
const framings = {
  precise:  [[18,  6, 35, 20], [30,  4, 43, 19], 'iron',  'court'],
  wide:     [[29,  0, 41, 20], [33, -2, 37, 25], 'tide',  'belfry'],
  cut:      [[24, 18, 46, 23], [34, 21, 46, 23], 'spark', 'vault'],
  assist:   [[18, 35, 41, 32], [23, 37, 42, 31], 'tide',  'river'],
  stance:   [[ 7, 24, 34, 33], [13, 24, 34, 32], 'bone',  'court'],
  heavy:    [[ 2, -5, 27, 13], [14, -4, 47, 12], 'spark', 'vault'],
  advance:  [[25, 16, 32, 19], [20, 14, 36, 17], 'iron',  'wind'],
  finisher: [[22, 40, 40, 30], [42, 63, 45, 33], 'blood', 'wind'],
  evade:    [[ 8, 52, 27, 30], [17, 64, 28, 31], 'spark', 'river'],
};

// Share the actor's existing leather, gold and bone with the scenery.
// Reserve the remaining wells for cool ambient light and the skill colour.
// This selects paints BEFORE drawing the new background. It never changes
// a source pixel or applies a filter to a rendered image.
function paints(actor, accent) {
  const colors = [...new Set(actor.map(([, , c]) => c))];
  const p = swatches[accent];
  for (const c of [p[2], p[4], stone[1], p[3], stone[3], p[5], sun, ink, hot, p[1]]) {
    if (colors.length < 48 && !colors.includes(c)) colors.push(c);
  }
  const rgb = color => color.match(/../g).map(n => parseInt(n, 16));
  const wells = colors.map(rgb);
  function use(color) {
    const [r, g, b] = rgb(color);
    let best, min = Infinity;
    for (const [i, [x, y, z]] of wells.entries()) {
      const cost = (r-x)**2 + (g-y)**2 + (b-z)**2;
      if (cost < min) { min = cost; best = colors[i]; }
    }
    return best;
  }
  return {
    ink: use(ink), sun: use(sun), hot: use(hot), p: p.map(use),
    stone: stone.map(use), bronze: bronze.map(use),
    hide: hide.map(use), steel: steel.map(use),
  };
}

function actorPixels(source, left, top) {
  const { width, height, data } = decodePNG(readFileSync(dir + source));
  if (width !== 108 || height !== 108) throw Error('Check framing of ' + source);
  const rgba = Buffer.from(data);
  const actor = [];
  for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) {
    const sx = x + left, sy = y + top;
    if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
    const i = 4 * (sx + width * sy);
    if (data[i+3] === 255) actor.push([x, y, rgba.toString('hex', i, i+3)]);
    else if (data[i+3]) throw Error('Unexpected alpha at ' + source + ' ' + sx + ',' + sy);
  }
  return actor;
}

function frame(owner, kind, draw) {
  const key = owner + '-' + kind;
  const source = key + '.png', file = key + '-scene.png';
  const liv = owner === 'liv';
  const [, , accent, backdrop] = framings[kind];
  const [left, top, x, y] = framings[kind][Number(liv)];
  const actor = actorPixels(source, left, top);
  const palette = paints(actor, liv && kind === 'finisher' ? 'sap' : accent);
  const g = canvas(palette.p, backdrop, left + top, palette);
  const place = () => { for (const pt of actor) g.dot(...pt); };
  draw({ ...g, ...palette, place, liv, x, y });
  const colors = new Set();
  for (let i = 0; i < g.data.length; i += 4) colors.add(g.data.readUInt32BE(i));
  if (colors.size > 48) throw Error('Palette overflow at ' + key);
  writeFileSync(dir + file, g.png());
  cards[key] = {
    file, source, origin: [left, top], focus: [x, y], palette: colors.size,
    caption: roles[owner] + ' / ' + CARD_DEFS[kind].name + ' / CARD',
  };
}

for (const owner of Object.keys(roles)) {
  // A single precise catch. Liv turns the incoming bolt with the high hook.
  frame(owner, 'precise', ({ x, y, p, liv, bolt, chips, flash, path, place, curve, spray }) => {
    for (const r of [10, 14]) {
      path(curve([x-2,y-r], [x+2*r,y], [x-1,y+r]), p[3]);
    }
    bolt(x, y, liv ? 19 : 1);
    chips(x, y, 42, 18, p, 6);
    place();
    spray(x, y, [[-4,-10],[8,-6],[8,10]]);
    flash(x, y, 5, p, liv ? 17 : 0);
  });
  // The row guard spans two more incoming shafts on the same line.
  frame(owner, 'wide', ({ x, y, p, hot, bolt, flash, path, line, place, fill }) => {
    for (const dx of [-19, 0, 18]) bolt(x+dx, y, -59, 28);
    fill([[1,y+1],[x,y-2],[63,y],[x,y+5]],p[2]);
    path([[1,y+1],[x,y-1],[63,y]],p[4],2);
    line(1,y,63,y,p[5]);
    for (const dx of [-19,18]) {
      line(x+dx-1,y+2,x+dx+3,y-6,p[4]);
      line(x+dx,y,x+dx+2,y-4,hot);
    }
    place();
    line(x-10,y,x+14,y,p[5]); flash(x,y,5);
  });
  // Crossing cuts meet beyond the guard. One high and one low fragment.
  frame(owner, 'cut', ({ x, y, p, sun, bolt, flash, path, line, place, arc, spray }) => {
    arc([x+4,0],[x-3,y-7],[x+1,43],5);
    bolt(x,y,-42,24);
    path([[18,y],[31,y+1],[61,y]],p[4],2);
    place();
    line(x,y-13,x,y+11,p[5]); line(x-9,y,x+14,y,sun);
    spray(x,y,[[12,9],[-6,10],[-4,-8]]); flash(x,y,5);
  });
  // A late low lift beneath a falling arrow.
  frame(owner, 'assist', ({ x, y, p, sun, bolt, arc, line, flash, place, spray }) => {
    arc([x-20,y+4],[x+3,y+8],[65,14],5);
    bolt(x,y,-54,35);
    line(x+12,0,x+3,19,p[3]);
    line(x+16,5,x+8,21,p[2]);
    place();
    line(x-8,y,x+9,y,sun);
    spray(x,y,[[-5,-11],[10,-3],[3,5]]); flash(x,y,4);
  });
  // A still breath with the hilt at the hip. No impact or projectile.
  frame(owner, 'stance', ({ x, y, p, bronze, liv, path, line, place, curve, dot, flash }) => {
    path(curve([12,31],[15,4],[41,3]),p[3]);
    path(curve([14,31],[17,7],[41,6]),bronze[2]);
    place();
    const dx=liv ? 5 : 0;
    path([[46+dx,15],[49+dx,17],[55+dx,17],[58+dx,14]],p[3]);
    line(50+dx,15,52+dx,15,p[4]); dot(55+dx,13,p[5]);
    flash(x,y,3,bronze,-23);
  });
  // A weapon held overhead. Heat rises from the iron.
  frame(owner, 'heavy', ({ x, y, p, liv, chips, flash, line, fill, place, dot }) => {
    for (const u of [4,13,26,35,47,54,64]) {
      const v = 6+u%17;
      fill([[u-9,46],[u-3,v+16],[u,v+21],[u+2,v],[u+7,46]],p[2]);
      line(u,v+17,u+1,v+4,p[3]);
      dot(u+1,v+1,p[4]);
    }
    chips(22,32,-72,30,p,9);
    place();
    line(x-7,y+(liv?4:-2),x+6,y+(liv?-3:2),p[4]);
    flash(x,y,4,p,liv?-22:14);
  });
  // The wind is behind the fighter. Keep the face clear of all speed lines.
  frame(owner, 'advance', ({ x, y, p, liv, path, line, place, chips, fill, sun }) => {
    fill([[0,0],[45,2],[2,20]],p[2]);
    for (let n = 0; n < 5; n++) {
      const u = 14 + n*6, v = 9 + n*7;
      line(-2,v+5,u,v-4,p[3]); line(u-11,v,u,v-4,p[5]);
    }
    chips(x+3,y+4,197,26,p,7);
    place();
    path([[0,38],[17,32],[liv?22:19,31]],p[4],2); line(3,37,18,32,sun);
    line(x+10,y+4,62,y-1,p[3]);
  });
  // The diagonal blade is the last bright point in an almost dark frame.
  frame(owner, 'finisher', ({ x, y, p, hot, liv, arc, line, place, flash, chips }) => {
    if (liv) {
      arc([6,39],[64,46],[56,1],9);
      arc([3,45],[65,49],[61,4],4);
      chips(x,y,-92,24,p,9);
      place();
      flash(x,y,6,p,-20);
      return;
    }
    arc([-2,37],[21,23],[68,25],6);
    arc([x-12,-3],[x-7,y+1],[64,39],5);
    chips(x+2,y-4,12,24,p,10);
    place();
    line(x-14,y-1,62,y-3,p[4],2);
    line(x-11,y,61,y-3,hot);
    flash(x,y,6,p,-4);
  });
  // Leave air below the trailing boot and broken floor at the bottom.
  frame(owner, 'evade', ({ x, y, p, hot, arc, path, line, place, fill, chips, dot }) => {
    arc([27,34],[52,21],[59,1],3);
    chips(x,y,-69,16,p,7);
    place();
    for (const [u,v] of [[3,41],[12,39],[21,42],[29,41],[41,39],[50,35],[54,38],[62,32]]) {
      fill([[u-6,47],[u,v],[u+3,46]],p[2]);
      line(u-4,44,u,v,p[4]); line(u-2,42,u,v,p[5]); dot(u,v,hot);
    }
    path([[x-10,y+6],[x-5,y+3],[x,y]],p[4]);
  });
}

writeFileSync(dir + 'scenes.json', JSON.stringify({ size: [64,48], cards }, null, 2) + '\n');
