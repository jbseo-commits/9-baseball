import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {PixelBuf} = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const source = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name, pixels]) => [name, Buffer.from(pixels, 'base64')]));
const cell = 160;
const make = () => {
  const p = new PixelBuf(cell, cell);
  p.brush({occ: 255, ztest: false});
  return p;
};
const ink = 0x0a0307, outer = 0x1b0d10, dark = 0x341c23;
const leather = 0x3e272b, mauve = 0x4f2f37, fold = 0x6a4649, bevel = 0x8b615d;
const skinShadow = 0xad5f3c, skin = 0xcd775a, skinLit = 0xe99e79;
const metal = 0xcbc1c1, edge = 0xf4f3f0;

function transfer(to, from, dx = 0, dy = 0, shape, omit = []) {
  const gate = make();
  if (shape) gate.poly(shape, ink);
  for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
    const i = (y * cell + x) * 4;
    if (!from[i+3] || (shape && !gate.has(x, y))) continue;
    const rgb = (from[i] << 16) | (from[i+1] << 8) | from[i+2];
    if (!omit.includes(rgb)) to.put(x + dx, y + dy, rgb);
  }
}

function gauntlet(body, {shoulder, elbow, grip}, rear = false) {
  const [ax,ay] = shoulder, [ex,ey] = elbow, [x,y] = grip;
  body.line(ax,ay,ex,ey,ink,11);
  body.line(ax,ay,ex,ey,skinShadow,8);
  body.line(ax-1,ay,ex-1,ey-1,rear ? 0xb36953 : skin,6);
  body.line(ax-2,ay+1,ex-2,ey-1,rear ? skin : skinLit,2);
  body.ellipse(ax,ay,5,4,outer);
  body.ellipse(ax-1,ay-1,4,3,rear ? mauve : fold);
  body.line(ax-4,ay-1,ax-1,ay-3,rear ? fold : bevel,2);
  body.line(ex,ey,x,y,ink,10);
  body.line(ex,ey,x,y,leather,7);
  body.line(ex-1,ey-1,x-1,y-2,mauve,5);
  body.line(ex-2,ey-2,x-2,y-3,fold,2);
  body.put(ex,ey-2,bevel);
  body.put(ex+1,ey-3,0xa1776e);
  let vx = x - ex, vy = y - ey;
  const len = Math.hypot(vx, vy);
  if (len > 4) {
    vx /= len;
    vy /= len;
    const wrap = (fraction, width, color) => {
      const cx = ex + (x - ex) * fraction, cy = ey + (y - ey) * fraction;
      body.line(Math.round(cx - vy*width), Math.round(cy + vx*width),
        Math.round(cx + vy*width), Math.round(cy - vx*width), color);
    };
    wrap(.48, 3, dark);
    wrap(.43, 2, rear ? fold : bevel);
    wrap(.75, 3, outer);
    wrap(.78, 2, 0x774037);
  }
  body.ellipse(x,y,4,4,ink);
  body.ellipse(x,y-1,3,3,skinShadow);
  body.line(x-2,y-1,x+2,y-2,skin,2);
  body.put(x-1,y-2,skinLit);
  body.put(x+1,y+1,dark);
}

function dagger(weapon, grip, tip) {
  const x = tip[0]-grip[0], y = tip[1]-grip[1];
  const length = Math.hypot(x, y);
  const pt = (u,v) => [Math.round(grip[0]+(x*u-y*v)/length),
                       Math.round(grip[1]+(y*u+x*v)/length)];
  const outline = (rgb, pairs) => weapon.poly(pairs.map(([u,v]) => pt(u,v)), rgb);
  weapon.line(...pt(-6,0),...pt(5,0),ink,4);
  weapon.line(...pt(-5,0),...pt(4,0),0x5a3627,2);
  weapon.put(...pt(-5,-1),0xdeb189);
  outline(ink, [[4,-2],[length*.64,-3],[length*.8,-2],[length,0],[length*.7,2],[4,2]]);
  outline(metal, [[5,-1],[length*.65,-2],[length-1,0],[length*.7,1],[5,1]]);
  weapon.line(...pt(5,-1),...pt(length*.8,-1),edge);
  weapon.line(...pt(4,-3),...pt(4,3),ink,2);
  weapon.line(...pt(4,-2),...pt(4,2),0x9e6f6c);
  weapon.put(...pt(4,-2),0xf2cca6);
  weapon.put(...tip,metal);
  return pt(4,0);
}

const limbs = {
  abdomen: {
    lower: 'idle', lowerMask: [[44,100],[63,101],[92,99],[103,108],[119,144],[30,144]],
    headOffset: [5,11], shirt: [4,9],
    shoulderBack: {shoulder: [83,83], elbow: [88,91], grip: [85,100]},
    shoulderFront: {shoulder: [65,82], elbow: [58,98], grip: [69,106]},
    tip: [45,96], offTip: [105,93], feet: [[39,143],[110,143]], hit: [77,97],
  },
  knee: {
    lower: 'down', lowerMask: [[58,104],[75,101],[104,102],[110,120],[109,143],[34,144],
                [36,134],[48,130],[56,116]],
    headOffset: [18,17], shirt: [10,13],
    shoulderBack: {shoulder: [90,89], elbow: [103,98], grip: [108,106]},
    shoulderFront: {shoulder: [78,87], elbow: [69,98], grip: [72,110]},
    tip: [47,109], offTip: [124,124], feet: [[103,142]], hit: [101,113],
  },
};

function tunic(body, [dx,dy], back) {
  const shirt = (color, points) => body.poly(points.map(([x,y]) => [x+dx,y+dy]), color);
  shirt(ink, [[58,73],[64,68],[77,68],[87,73],[89,84],[83,92],[77,102],[63,103],[59,96],[57,86]]);
  shirt(leather, [[59,76],[65,70],[77,70],[86,74],[86,85],[81,94],[76,101],[64,102],[60,96]]);
  shirt(mauve, [[64,74],[70,72],[81,73],[84,77],[84,84],[79,89],[68,90],[62,86]]);
  if (back) {
    shirt(fold, [[60,77],[65,72],[71,73],[74,75],[76,81],[73,85],[69,86],[64,83]]);
    shirt(bevel, [[63,74],[66,73],[69,74],[67,76],[63,76]]);
    shirt(0x653a46, [[78,73],[82,74],[85,78],[85,83],[82,85],[79,82]]);
    shirt(outer, [[73,73],[75,74],[76,79],[76,84],[74,90],[70,93],[70,90],[73,84],[74,79]]);
    shirt(0x59363a, [[62,82],[65,84],[69,87],[71,89],[68,90],[64,88],[61,85]]);
    shirt(0x774850, [[80,83],[84,82],[84,84],[81,87],[77,89],[76,87]]);
    shirt(0x774037, [[65,74],[67,74],[68,80],[69,84],[71,87],[70,89],[67,86],[66,80]]);
    shirt(0xad5f3c, [[65,75],[66,75],[66,78],[67,80],[66,80]]);
    shirt(dark, [[79,89],[81,88],[80,91],[77,94],[75,94]]);
  } else {
    transfer(body, source.idle, dx, dy,
      [[65,70],[74,67],[82,70],[87,76],[86,82],[80,86],[72,90],[71,94],[77,99],[64,100],[63,93],[66,89],[64,83],[61,80]],
      [metal, edge, 0xded8d7, 0xbaaeb0]);
  }
  shirt(dark, [[62,88],[68,91],[73,93],[81,89],[79,95],[72,98],[66,97]]);
  shirt(fold, [[64,89],[68,90],[71,93],[66,92]]);
  shirt(0x5a3627, [[63,97],[68,98],[77,96],[79,98],[76,101],[66,102],[63,101]]);
  shirt(0xb36953, [[69,99],[72,98],[74,99],[74,101],[69,102]]);
}

function profile(body, hair, scarf, [hx,hy], [dx,dy]) {
  transfer(body, source.idle, hx, hy,
    [[68,47],[76,43],[87,45],[91,50],[93,55],[92,65],[87,72],[81,73],[76,69],[73,62],[68,58]]);
  transfer(hair, source.idle, hx, hy,
    [[56,43],[76,42],[80,48],[75,51],[71,58],[68,61],[63,64],[57,61]]);
  transfer(scarf, source.idle, dx, dy,
    [[45,56],[60,57],[68,61],[72,67],[70,72],[67,75],[61,77],[54,74],[46,77],[43,74]]);
  return {hair: {anchor:[74+hx,49+hy], tip:[65+hx,53+hy]},
    scarf: {anchor:[69+dx,69+dy], tip:[48+dx,73+dy]}};
}

function leftProfile(body, hair, scarf) {
  const shape = (layer, color, points) => layer.poly(points, color);
  shape(body, ink, [[67,56],[68,50],[74,46],[83,46],[90,50],[92,57],[88,64],[85,71],
    [76,73],[73,69],[67,66],[63,62],[65,58]]);
  shape(body, outer, [[68,55],[70,50],[77,47],[84,48],[89,52],[90,56],[87,61],[83,66],
    [79,66],[73,62],[69,62]]);
  shape(body, 0x311a12, [[69,54],[72,51],[77,49],[83,49],[87,52],[86,55],[81,56],[77,59],
    [72,58],[70,60]]);
  shape(body, 0x5a3627, [[71,52],[76,50],[82,50],[84,51],[81,53],[76,54],[72,56]]);
  shape(body, 0x753230, [[78,52],[82,51],[85,53],[83,54],[80,54]]);
  shape(body, dark, [[82,55],[87,53],[90,55],[88,62],[84,67],[81,66],[83,61]]);
  shape(body, skinShadow, [[67,58],[70,54],[72,55],[75,58],[74,62],[78,66],[79,70],
    [75,71],[70,67],[66,66],[63,62],[66,61]]);
  shape(body, skin, [[67,59],[70,57],[72,58],[72,61],[70,62],[74,66],[74,68],
    [70,66],[67,65],[64,62],[67,61]]);
  shape(body, skinLit, [[66,60],[68,58],[70,58],[69,60],[68,62],[65,62]]);
  body.put(68,58,ink);
  body.put(69,57,outer);
  body.put(82,53,0xf2cca6);
  body.put(83,52,0xdeb189);
  shape(hair, ink, [[82,48],[91,44],[99,44],[101,47],[108,47],[111,45],[112,47],[110,52],
    [103,55],[112,55],[117,59],[113,60],[106,60],[98,66],[93,64],[89,69],[85,65],[86,59]]);
  shape(hair, dark, [[84,48],[92,46],[99,46],[103,49],[111,47],[107,51],[101,54],[104,56],
    [112,56],[114,58],[105,58],[97,63],[91,63],[88,67],[87,64],[89,59]]);
  shape(hair, 0x4c2d26, [[87,48],[94,46],[99,47],[103,50],[106,50],[102,52],[97,50],[93,50],[88,52]]);
  shape(hair, 0x59363a, [[93,55],[99,54],[104,58],[109,57],[104,59],[98,59],[94,62],[90,62]]);
  shape(scarf, ink, [[80,66],[89,63],[97,63],[105,59],[111,53],[116,54],[115,57],[111,62],
    [119,59],[122,61],[120,65],[114,70],[119,68],[121,71],[117,75],[105,75],[95,81],
    [87,78],[82,73]]);
  shape(scarf, 0x653a46, [[82,67],[91,65],[97,65],[106,61],[112,55],[114,55],[113,60],[107,65],
    [115,63],[119,61],[120,63],[115,68],[110,71],[117,70],[118,72],[113,74],[106,73],[96,79],[88,76]]);
  shape(scarf, 0x87325e, [[84,67],[93,65],[100,66],[106,63],[112,57],[110,63],
    [102,70],[94,70],[87,72]]);
  shape(scarf, 0x87325e, [[91,72],[104,71],[112,67],[117,63],[114,68],[110,71],
    [104,73],[97,77],[92,76]]);
  return {hair: {anchor:[87,50],tip:[110,58]}, scarf: {anchor:[87,69],tip:[118,63]}};
}

function leftLegs(body) {
  const shape = (color, points) => body.poly(points, color);
  shape(ink, [[72,100],[86,99],[96,104],[101,113],[103,124],[109,137],[108,143],[91,144],
    [89,141],[93,137],[97,135],[91,122],[84,117],[77,125],[65,136],[62,144],[47,144],
    [46,141],[50,137],[57,136],[62,127],[66,114],[66,106]]);
  shape(mauve, [[74,101],[85,101],[94,105],[99,113],[100,124],[106,135],[106,141],
    [92,141],[95,138],[100,135],[91,121],[84,114],[75,124],[63,135],[60,142],[48,142],[54,138],
    [59,137],[64,126],[68,113]]);
  shape(fold, [[72,104],[80,103],[85,105],[82,111],[77,116],[74,120],[68,121],[69,115]]);
  shape(0x774850, [[70,114],[74,111],[79,111],[76,115],[73,118],[69,120]]);
  shape(dark, [[66,122],[72,121],[75,123],[71,129],[65,132],[64,130], [68,126]]);
  shape(outer, [[62,130],[65,132],[62,138],[61,142],[48,142],[54,138],[57,138]]);
  body.line(52,141,60,139,fold);
  body.line(50,142,56,141,mauve);
  body.line(57,138,63,134,bevel);
  shape(0x653a46, [[87,104],[92,105],[97,110],[98,116],[93,118],[90,113]]);
  shape(fold, [[92,107],[95,109],[97,112],[96,114],[93,112]]);
  shape(leather, [[95,120],[99,120],[101,125],[104,132],[103,136],[99,133],[97,126]]);
  shape(outer, [[99,135],[104,134],[106,137],[105,141],[92,141],[94,139],[99,137]]);
  body.line(95,140,103,139,fold);
  body.line(99,133,103,133,bevel);
  body.line(68,119,73,118,0x845354);
  body.put(70,121,0xa1776e);
  body.put(68,125,bevel);
  body.line(96,119,99,120,0x774850);
  body.put(99,125,0x845354);
  shape(outer, [[69,97],[77,97],[87,99],[94,105],[93,111],[87,108],[83,111],[77,107],
    [70,114],[65,113],[59,119],[61,113],[65,107]]);
  shape(0x4c2d26, [[70,99],[79,99],[87,102],[91,105],[90,108],[85,106],[80,108],[76,105],
    [70,111],[65,111],[63,114],[64,109]]);
  body.line(70,101,80,101,0x8b615d);
  body.line(69,105,75,102,0x774037);
  shape(0xad5f3c, [[79,99],[83,100],[83,103],[79,103],[78,101]]);
  shape(dark, [[79,100],[82,100],[82,102],[79,102]]);
}

function waist(body, [dx,dy]) {
  // The shirt twists over the top of the original pelvis. Keep the inner
  // leather and belt continuous when the silhouette opens at either side.
  const x = Math.round(67 + dx*.42), y = Math.round(100 + dy*.35);
  const shape = (color, points) => body.poly(points.map(([px,py]) => [x+px,y+py]),color);
  shape(outer, [[-5,0],[4,-5],[12,-5],[20,-2],[23,2],[20,8],[13,10],[6,9],[0,7],[-5,5]]);
  shape(leather, [[-3,0],[4,-3],[12,-4],[21,0],[21,5],[17,7],[11,8],[5,7],[-1,5]]);
  shape(mauve, [[0,0],[6,-2],[13,-1],[17,0],[18,3],[12,5],[6,4],[1,3]]);
  shape(0x5a3627, [[-1,3],[6,4],[11,5],[18,3],[21,3],[19,6],[12,7],[6,6],[0,5]]);
  shape(bevel, [[1,3],[5,4],[8,5],[5,5],[2,4]]);
  shape(0xb36953, [[10,5],[13,4],[15,4],[15,6],[11,7],[10,6]]);
}

const stable = [[44,100],[63,101],[92,99],[103,108],[119,144],[30,144]];
const low = [[48,106],[64,103],[91,102],[109,112],[133,144],[27,144],[36,123]];
const stride = [[41,104],[66,101],[90,100],[103,108],[122,144],[30,144],[33,125]];
const wide = [[39,104],[60,103],[92,102],[100,111],[130,144],[19,144],[27,126]];
const attacks = {
  'turn-tuck': {
    lower:'idle', lowerMask:stable, headOffset:[-2,2], shirt:[-2,1],
    shoulderFront:{shoulder:[61,73], elbow:[57,87], grip:[68,94]},
    shoulderBack:{shoulder:[80,72], elbow:[88,83], grip:[84,89]},
    tip:[48,100], offTip:[106,84], feet:[[40,143],[109,143]], orientation:'close-front',
  },
  'turn-wind': {
    lower:'idle', lowerMask:stable, headOffset:[-3,4], shirt:[-4,1], back:true,
    shoulderFront:{shoulder:[60,74], elbow:[53,87], grip:[51,97]},
    shoulderBack:{shoulder:[80,74], elbow:[86,84], grip:[91,89]},
    tip:[28,92], offTip:[110,78], feet:[[40,143],[109,143]], orientation:'rear-quarter-load',
  },
  'turn-hit': {
    lower:'drive', lowerMask:wide, headOffset:[11,9], shirt:[13,5],
    shoulderFront:{shoulder:[76,78], elbow:[94,93], grip:[110,93]},
    shoulderBack:{shoulder:[90,78], elbow:[98,78], grip:[104,83]},
    tip:[134,102], offTip:[125,70], feet:[[25,143],[111,143]], orientation:'waist-cut',
  },
  'spin-cross': {
    lower:'step', lowerMask:stride, headOffset:[-2,0], shirt:[-2,0], back:true,
    shoulderFront:{shoulder:[62,72], elbow:[51,84], grip:[49,87]},
    shoulderBack:{shoulder:[80,72], elbow:[89,85], grip:[89,89]},
    tip:[27,78], offTip:[110,96], feet:[[112,143]], orientation:'cross-foot',
  },
  'spin-reverse': {
    lower:'idle', lowerMask:stable, headOffset:[0,0], shirt:[1,1], back:true, reverse:true,
    shoulderFront:{shoulder:[65,72], elbow:[57,81], grip:[53,88]},
    shoulderBack:{shoulder:[83,73], elbow:[94,78], grip:[96,85]},
    tip:[31,83], offTip:[118,91], feet:[[50,142],[95,142]], orientation:'left-profile',
  },
  'spin-open': {
    lower:'step', lowerMask:stride, headOffset:[5,3], shirt:[3,1], back:true,
    shoulderFront:{shoulder:[67,74], elbow:[63,60], grip:[68,51]},
    shoulderBack:{shoulder:[87,74], elbow:[98,60], grip:[102,51]},
    tip:[46,40], offTip:[123,43], feet:[[112,143]], orientation:'open-high',
  },
  'spin-hit': {
    lower:'guard', lowerMask:low, headOffset:[9,10], shirt:[12,8],
    shoulderFront:{shoulder:[76,80], elbow:[88,94], grip:[101,104]},
    shoulderBack:{shoulder:[93,82], elbow:[101,90], grip:[110,95]},
    tip:[124,113], offTip:[132,89], feet:[[31,143],[113,143]], orientation:'open-low-sweep',
  },
  'rise-hit': {
    lower:'drive', lowerMask:wide, headOffset:[7,2], shirt:[10,0],
    shoulderFront:{shoulder:[74,74], elbow:[88,72], grip:[98,62]},
    shoulderBack:{shoulder:[90,75], elbow:[100,83], grip:[106,81]},
    tip:[111,43], offTip:[128,69], feet:[[24,143],[110,143]], orientation:'diagonal-rise',
  },
  'drop-hit': {
    lower:'guard', lowerMask:low, headOffset:[14,12], shirt:[16,9],
    shoulderFront:{shoulder:[81,81], elbow:[98,93], grip:[108,105]},
    shoulderBack:{shoulder:[100,83], elbow:[113,90], grip:[119,99]},
    tip:[124,124], offTip:[141,106], feet:[[31,143],[112,143]], orientation:'following-drop',
  },
  'chain-side': {
    lower:'drive', lowerMask:wide, headOffset:[9,4], shirt:[11,3],
    shoulderFront:{shoulder:[75,76], elbow:[90,83], grip:[105,84]},
    shoulderBack:{shoulder:[82,75], elbow:[72,82], grip:[66,94]},
    tip:[131,82], offTip:[44,100], feet:[[26,143],[109,143]], orientation:'close-side-cut',
  },
  'chain-rise': {
    lower:'guard', lowerMask:low, headOffset:[4,0], shirt:[6,2],
    shoulderFront:{shoulder:[68,75], elbow:[87,85], grip:[102,84]},
    shoulderBack:{shoulder:[86,72], elbow:[93,70], grip:[93,65]},
    tip:[126,75], offTip:[108,45], feet:[[30,143],[112,143]], orientation:'higher-cross-cut',
  },
  'drop-lead': {
    lower:'guard', lowerMask:low, headOffset:[9,0], shirt:[10,2],
    shoulderFront:{shoulder:[72,75], elbow:[74,65], grip:[79,58]},
    shoulderBack:{shoulder:[90,75], elbow:[101,81], grip:[109,87]},
    tip:[65,39], offTip:[131,86], feet:[[31,143],[113,143]], orientation:'drop-leading-hand',
  },
  'chain-drop': {
    lower:'drive', lowerMask:wide, headOffset:[17,12], shirt:[13,9],
    shoulderFront:{shoulder:[77,83], elbow:[89,95], grip:[101,106]},
    shoulderBack:{shoulder:[98,84], elbow:[112,89], grip:[114,98]},
    tip:[118,124], offTip:[137,109], feet:[[28,143],[109,143]], orientation:'low-counterweight-cut',
  },
};

function paint(name, spec) {
  const body = make(), hair = make(), scarf = make(), weapon = make(), offhand = make();
  if (spec.lower === 'guard') {
    body.poly([[58,105],[65,103],[70,104],[76,107],[86,107],[94,110],[96,114],[85,115],
      [72,115],[62,113],[58,110]], outer);
    body.poly([[60,106],[66,104],[70,106],[77,109],[85,109],[91,110],[91,113],
      [82,113],[74,114],[64,112],[60,109]], leather);
    body.line(63,107,72,111,mauve);
    body.line(74,112,85,112,fold);
  }
  if (spec.reverse) leftLegs(body);
  else transfer(body, source[spec.lower], 0, 0, spec.lowerMask, [metal, edge, 0xded8d7, 0xbaaeb0]);
  // The lower half of the drive cel retains one pixel from its old guard.
  if (spec.lower === 'drive') body.erase(95, 106);
  gauntlet(body, spec.shoulderBack, true);
  if (spec.orientation && !spec.reverse) waist(body, spec.shirt);
  tunic(body, spec.shirt, spec.back);
  gauntlet(body, spec.shoulderFront);
  const loose = spec.reverse ? leftProfile(body, hair, scarf) : profile(body, hair, scarf, spec.headOffset, spec.shirt);

  const grip = spec.shoulderFront.grip;
  const other = spec.shoulderBack.grip;
  const guard = dagger(weapon, grip, spec.tip);
  const otherGuard = dagger(offhand, other, spec.offTip);

  const composed = make();
  for (const layer of [hair, scarf, weapon, offhand, body]) transfer(composed, layer.albedo);
  return {
    name,
    pixels: Object.fromEntries(Object.entries({body, hair, scarf, weapon, offhand, composed})
      .map(([id, layer]) => [id, Buffer.from(layer.albedo).toString('base64')])),
    rig: {
      orientation: spec.orientation ?? (name === 'abdomen' ? 'mid-folds-at-abdomen' : 'low-knee-buckles'),
      support_feet: spec.feet, hit: spec.hit, grip, tip: spec.tip, blade_root: guard,
      offhand: {grip: other, tip: spec.offTip, guard: otherGuard},
      hands: [grip, other],
      ...loose,
    },
  };
}

process.stdout.write(JSON.stringify(Object.entries({...limbs, ...attacks}).map(([name, spec]) => paint(name, spec))));
