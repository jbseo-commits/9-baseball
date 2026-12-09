import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const skill = process.argv[2];
const {PixelBuf} = await import(pathToFileURL(resolve(skill, 'assets/engine/gfx/pixelbuf.js')));
const cell = 160;
const input = JSON.parse(readFileSync(0, 'utf8'));
const seeds = Object.fromEntries(Object.entries(input).map(([name, bytes]) =>
  [name, Buffer.from(bytes, 'base64')]));

// Pigments match the existing character: warm black, dull brass trims, grey
// plate, coarse cream tabard, auburn-edged hair, and red wool.
const ink = 0x140e12, edge = 0x1d1418, dark = 0x2c2026;
const leather = 0x432a31, plum = 0x493a43, cloth = 0x53404a;
const plate = 0x5a484b, plateTop = 0x746064, plateEdge = 0x957f7a;
const buckle = 0x866d68, silver = 0xa49290, brightestPlate = 0xc0aba2;
const goldDark = 0x7f5f45, gold = 0xa17c53, brass = 0xc79a66, goldLit = 0xcca46a;
const skinDark = 0xa86950, skin = 0xe0a37f, skinLit = 0xf9caad;
const redDark = 0x5a242f, red = 0x782c3b, redLit = 0x8c3546;
const steelDark = 0x85767b, steel = 0xa099a7, steelLit = 0xe0d6d6;

const make = () => {
  const surface = new PixelBuf(cell, cell);
  surface.brush({occ: 255, ztest: false});
  return surface;
};
const p = (surface, color, points) => surface.poly(points, color);
const line = (surface, color, a, b, width = 1) => surface.line(...a, ...b, color, width);
const dot = (surface, color, [x,y]) => surface.put(x, y, color);

function paste(surface, bytes, dx = 0, dy = 0, mask = null) {
  for (let y = 0; y < cell; y++) {
    for (let x = 0; x < cell; x++) {
      const i = (y * cell + x) * 4;
      if (!bytes[i + 3] || (mask && !mask.has(x, y))) continue;
      const rgb = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      surface.put(x + dx, y + dy, rgb);
    }
  }
}

function fragment(surface, seed, points, dx = 0, dy = 0) {
  const mask = make();
  p(mask, ink, points);
  paste(surface, seeds[seed], dx, dy, mask);
}

function lamedShoulder(body, [x, y], far) {
  if (!far) {
    fragment(body, 'idle', [[65,75],[68,73],[75,73],[80,76],[80,81],[77,85],[71,86],[66,82]],
             x - 73, y - 80);
    return;
  }
  const shape = (color, points) => p(body, color, points.map(([u,v]) => [Math.round(0.85*u)+x,v+y]));
  shape(ink, [[-8,-3],[-6,-7],[1,-9],[6,-7],[9,-2],[8,5],[4,8],[-5,7],[-8,3]]);
  shape(far ? leather : plum, [[-7,-3],[-5,-6],[1,-8],[6,-5],[7,1],[5,6],[-4,6],[-7,2]]);
  shape(far ? plate : plateTop, [[-6,-3],[-4,-6],[1,-7],[5,-5],[5,-1],[1,3],[-4,3]]);
  shape(goldDark, [[-7,-1],[-2,0],[3,-3],[5,-2],[3,1],[-2,3],[-7,2]]);
  shape(gold, [[-5,-6],[-1,-7],[1,-7],[-1,-5],[-4,-3],[-6,-3]]);
  shape(plate, [[-5,4],[-1,5],[3,4],[6,1],[6,4],[2,7],[-4,6]]);
  shape(far ? plum : buckle, [[-5,-4],[-2,-5],[1,-5],[2,-3],[-1,-1],[-4,-1]]);
  shape(far ? dark : leather, [[-6,1],[-2,2],[3,1],[2,3],[-3,4],[-6,3]]);
  shape(goldDark, [[-6,4],[-2,5],[2,4],[1,6],[-2,7],[-5,6]]);
}

function arm(body, {shoulder, elbow, wrist, hand}, far = false) {
  // Contours are painted on the body; the grip remains under the fingers.
  line(body, ink, shoulder, elbow, far ? 9 : 11);
  line(body, far ? leather : skinDark, shoulder, elbow, far ? 7 : 9);
  line(body, far ? 0xc98564 : skin, [shoulder[0]-1,shoulder[1]], [elbow[0]-1,elbow[1]-1], far ? 5 : 7);
  if (!far) line(body, skinLit, [shoulder[0]-3,shoulder[1]+2], [elbow[0]-2,elbow[1]-1], 2);
  line(body, ink, elbow, wrist, far ? 9 : 11);
  line(body, dark, elbow, wrist, far ? 7 : 9);
  line(body, far ? plum : plate, [elbow[0]-1,elbow[1]-1], [wrist[0]-1,wrist[1]-1], far ? 5 : 6);
  line(body, goldDark, [elbow[0]-2,elbow[1]-3], [wrist[0]-2,wrist[1]-2]);
  if (!far) {
    line(body, gold, [elbow[0]+2,elbow[1]+1], [wrist[0]+1,wrist[1]+1]);
    dot(body, brass, [elbow[0]-1,elbow[1]-2]);
    dot(body, plateEdge, [elbow[0]+2,elbow[1]-2]);
  }
  line(body, ink, wrist, hand, 8);
  line(body, skinDark, wrist, hand, 6);
  line(body, far ? 0xc98564 : skin, [wrist[0]+1,wrist[1]-1], hand, 4);
  line(body, skinDark, [hand[0]-1,hand[1]+1], [hand[0]+2,hand[1]+2]);
  dot(body, leather, [hand[0]+1,hand[1]+1]);
  dot(body, 0xf0bf9b, [hand[0],hand[1]]);
  dot(body, skinLit, [hand[0]-1,hand[1]-1]);
  dot(body, far ? skinDark : skinLit, [hand[0]+1,hand[1]-2]);
  dot(body, leather, [hand[0]+2,hand[1]+2]);
  lamedShoulder(body, shoulder, far);
}

function backPlate(body, [x,y], lean = 0) {
  const shape = (color, points) => p(body, color, points.map(([u,v]) =>
    [x+Math.round(u*.86)+(v<4?lean:0),y+v]));
  shape(ink, [[-14,0],[-9,-7],[6,-7],[13,-2],[15,8],[11,22],[7,31],[-8,31],[-13,22],[-16,9]]);
  shape(leather, [[-13,0],[-9,-6],[5,-6],[12,0],[13,9],[9,21],[6,30],[-7,30],[-11,21],[-14,9]]);
  shape(plate, [[-11,0],[-7,-5],[5,-5],[10,-1],[11,9],[7,18],[3,22],[-4,21],[-10,16],[-12,7]]);
  shape(plateTop, [[-10,1],[-7,-3],[-1,-2],[4,1],[4,5],[-2,7],[-10,5]]);
  shape(plateTop, [[6,-3],[10,0],[10,6],[7,8],[6,5]]);
  shape(plum, [[-10,6],[-4,9],[0,8],[6,9],[10,6],[9,13],[5,17],[-3,17],[-9,14]]);
  shape(goldDark, [[-12,-2],[-10,-2],[-7,2],[-5,8],[-4,13],[-6,13],[-8,7],[-11,3]]);
  shape(gold, [[-12,-2],[-11,-1],[-8,3],[-8,6],[-9,6],[-11,2]]);
  shape(goldDark, [[8,-3],[10,-2],[10,1],[6,7],[5,10],[3,9],[6,4]]);
  shape(buckle, [[-3,0],[1,1],[1,5],[-1,7],[-4,9],[-5,7],[-3,5]]);
  shape(plateTop, [[-4,9],[-1,8],[3,7],[6,8],[4,10],[-2,12]]);
  shape(leather, [[-4,12],[1,11],[5,12],[5,14],[1,15],[-1,14],[-5,15]]);
  shape(plateTop, [[-7,16],[-2,14],[4,15],[7,17],[4,20],[-3,20],[-7,18]]);
  shape(dark, [[-9,21],[-5,20],[0,22],[4,21],[8,20],[7,26],[-7,27]]);
  shape(goldDark, [[-10,26],[-5,25],[1,27],[7,25],[8,28],[2,31],[-6,30],[-10,29]]);
  shape(gold, [[-9,26],[-4,26],[-1,28],[-5,28],[-9,28]]);
  shape(plateEdge, [[-7,-2],[-4,-2],[-3,-1],[-7,0]]);
  shape(buckle, [[-5,17],[-1,15],[2,15],[1,17],[-3,18]]);
  shape(dark, [[2,19],[5,18],[6,18],[4,21],[1,21]]);
  shape(goldLit, [[-9,5],[-8,5],[-8,6],[-9,6]]);
  shape(brass, [[0,27],[3,26],[4,27],[4,29],[0,29]]);
}

function breastplate(body, [x,y]) {
  const shape = (color, points) => p(body, color, points.map(([u,v]) => [x+u,y+v]));
  shape(ink, [[-10,1],[-8,-3],[-1,-5],[7,-3],[14,1],[15,7],[9,14],[8,20],[5,27],
    [-7,27],[-12,20],[-14,12],[-14,6]]);
  shape(leather, [[-10,1],[-7,-2],[0,-4],[7,-2],[13,1],[13,8],[7,14],[7,20],[4,25],[-7,25],[-11,18],[-13,10]]);
  shape(plateTop, [[-9,1],[-6,-1],[-1,-1],[4,0],[8,-1],[11,1],[11,6],[6,10],
    [0,11],[-7,9],[-12,6],[-12,3]]);
  shape(buckle, [[-9,1],[-5,1],[-3,2],[-2,5],[-5,7],[-9,6],[-11,4]]);
  shape(brightestPlate, [[-8,2],[-6,2],[-4,3],[-5,5],[-8,5],[-9,4]]);
  shape(silver, [[0,4],[2,2],[5,1],[8,3],[8,5],[5,6],[2,7],[0,6]]);
  shape(plate, [[-12,7],[-8,9],[-4,10],[0,9],[5,9],[9,6],[9,10],[4,13],[-2,13],[-9,11]]);
  shape(dark, [[-10,13],[-5,14],[-2,15],[3,14],[7,13],[5,17],[0,18],[-6,18]]);
  shape(plateTop, [[-10,13],[-7,13],[-4,15],[-2,16],[-5,16],[-8,16]]);
  shape(plate, [[-9,18],[-4,19],[-1,19],[3,18],[5,17],[5,21],[0,23],[-6,23],[-9,21]]);
  shape(goldDark, [[-10,22],[-6,23],[0,24],[5,22],[5,25],[0,26],[-6,25],[-10,25]]);
  shape(gold, [[-7,23],[-3,24],[0,24],[2,25],[-3,25],[-7,24]]);
  shape(brass, [[-1,23],[1,23],[2,24],[2,26],[-1,26]]);
}

function necklace(body, [x,y], rear) {
  p(body, edge, [[x-7,y-3],[x+5,y-4],[x+8,y],[x+4,y+6],[x-3,y+7],[x-8,y+3]]);
  p(body, redDark, [[x-6,y-3],[x+5,y-3],[x+6,y+1],[x+2,y+5],[x-3,y+5],[x-7,y+1]]);
  line(body, red, [x-6,y],[x+3,y+3], 2);
  line(body, redLit, [x-5,y-2], [x+1,y], rear ? 2 : 1);
}

function reverseHead(body, [x,y]) {
  // Back-facing crown and the profile at the far shoulder. Every contour
  // here is drawn for this view.
  const shape = (color, points) => p(body, color, points.map(([u,v]) => [x+u,y+v]));
  shape(ink, [[-11,-4],[-8,-9],[2,-11],[10,-7],[11,-2],[9,5],[6,9],[-4,12],[-11,8],[-15,4],[-14,1]]);
  shape(leather, [[-10,-3],[-6,-8],[1,-10],[8,-6],[9,-2],[7,5],[4,8],[-5,8],[-9,5]]);
  shape(cloth, [[-8,-4],[-5,-7],[0,-9],[6,-7],[6,-5],[1,-3],[-3,1],[-9,2]]);
  shape(plate, [[-7,-5],[-3,-7],[1,-8],[3,-7],[0,-6],[-3,-5],[-7,-3]]);
  shape(dark, [[0,-3],[6,-6],[9,-3],[8,4],[4,7],[0,6],[-3,3]]);
  shape(plum, [[3,-4],[6,-5],[8,-3],[7,0],[5,2],[6,-1]]);
  shape(leather, [[-4,-4],[0,-6],[2,-6],[-1,-3],[-4,0],[-7,2]]);
  shape(skinDark, [[-11,0],[-8,-1],[-6,1],[-7,4],[-4,7],[-4,10],[-9,9],[-13,6],[-14,4]]);
  shape(skin, [[-12,0],[-9,0],[-8,2],[-10,5],[-7,6],[-7,8],[-11,7],[-11,5],[-14,4],[-13,2]]);
  shape(skinLit, [[-12,1],[-10,1],[-10,3],[-12,4],[-14,3]]);
  shape(edge, [[-12,0],[-10,0],[-10,1],[-11,2],[-12,2]]);
  shape(goldDark, [[3,-9],[6,-8],[6,-5],[2,-2],[0,-2],[1,-5]]);
  shape(brass, [[3,-9],[5,-8],[3,-5],[2,-5]]);
  shape(0xf0d8c7, [[4,-8],[5,-7],[3,-6]]);
}

function reverseLower(body) {
  // From behind, the leftward toe and the folded rear ankle carry the
  // rotation through the hips. The long tabard is visible at the side seam.
  p(body, ink, [[73,100],[86,99],[98,105],[104,113],[106,122],[111,136],[110,143],
    [92,143],[92,139],[96,135],[93,124],[85,118],[78,129],[66,138],[64,144],[49,144],
    [48,141],[51,138],[58,136],[64,125],[67,116],[68,109]]);
  p(body, leather, [[75,102],[88,101],[98,107],[101,116],[102,125],[108,134],[108,141],[94,141],
    [96,138],[98,135],[94,126],[90,118],[84,115],[77,127],[65,137],[62,142],[50,142],
    [52,139],[59,137],[66,125],[68,115]]);
  p(body, cloth, [[74,104],[85,103],[89,107],[85,112],[79,120],[73,123],[68,121],[69,115]]);
  p(body, plateTop, [[72,106],[78,105],[83,106],[79,110],[73,111],[70,113],[71,108]]);
  p(body, plum, [[85,106],[90,103],[98,108],[101,115],[99,120],[94,119],[90,114]]);
  p(body, plateTop, [[94,109],[98,110],[100,115],[99,117],[96,115],[94,113]]);
  p(body, plate, [[65,121],[71,118],[76,120],[75,125],[72,129],[67,130],[64,127]]);
  p(body, buckle, [[66,122],[70,120],[72,120],[73,122],[71,125],[67,125]]);
  line(body,goldDark,[66,127],[72,126],2);
  line(body,brass,[66,123],[69,122]);
  p(body, dark, [[63,128],[68,131],[66,135],[61,138],[62,141],[53,141],[55,139],[61,137]]);
  line(body,goldDark,[61,135],[66,133]);
  line(body,plateTop,[54,140],[61,139],2);
  line(body,plateEdge,[54,141],[57,141]);
  p(body, plate, [[96,119],[101,121],[102,126],[106,132],[105,136],[100,136],[97,131],[95,125]]);
  line(body,goldDark,[98,126],[101,127],2);
  p(body, dark, [[100,135],[106,135],[107,141],[94,141],[96,139],[101,138]]);
  line(body,plateTop,[96,140],[105,139]);
  p(body, edge, [[82,101],[88,101],[93,107],[98,114],[96,121],[91,122],[91,116],[85,111],[82,114],[77,115],[77,111]]);
  p(body, 0xa68d82, [[83,103],[87,103],[92,107],[95,114],[94,119],[92,118],[92,114],[87,110],[81,111]]);
  p(body, 0xf0d8c7, [[83,103],[87,104],[90,107],[91,110],[86,108],[81,110]]);
  p(body, cloth, [[72,102],[80,101],[83,104],[80,110],[75,113],[69,118],[63,117],[66,113]]);
  line(body, gold,[70,107],[78,104]);
  line(body, brass,[77,104],[81,104]);
}

function reverseCloth(hair, scarf) {
  p(hair, ink, [[78,49],[86,44],[93,43],[100,46],[104,49],[112,49],[116,47],[122,48],[119,52],[112,56],
    [105,56],[109,59],[118,58],[124,61],[118,65],[111,65],[105,69],[105,73],[99,72],[95,66],[89,64],[82,60]]);
  p(hair, dark, [[80,49],[86,45],[94,45],[100,48],[105,51],[116,50],[119,49],[116,53],[109,55],
    [103,54],[101,55],[110,61],[117,60],[121,62],[115,64],[108,65],[104,69],[101,70],[97,65],[92,63],[86,62],[81,58]]);
  p(hair, leather, [[83,49],[91,46],[98,48],[104,52],[112,52],[113,53],[107,54],[101,53],[94,50],[86,51]]);
  p(hair, cloth, [[86,47],[92,46],[98,48],[103,51],[98,51],[94,49],[89,49]]);
  p(hair, leather, [[85,55],[92,55],[98,57],[103,62],[109,63],[115,61],[117,62],[110,65],[104,66],
    [99,62],[95,60],[90,59],[86,60]]);
  p(hair, cloth, [[93,56],[98,57],[103,61],[111,63],[107,64],[102,63],[97,59]]);
  p(hair, dark, [[87,58],[95,61],[101,67],[104,69],[103,71],[99,70],[95,66],[91,64]]);
  p(scarf, ink, [[78,73],[89,69],[97,70],[104,72],[111,69],[117,65],[122,64],[126,66],[122,68],[118,72],
    [112,77],[105,80],[102,80],[107,82],[113,78],[120,77],[126,80],[122,83],[116,82],[108,89],[103,93],
    [99,94],[99,90],[103,85],[97,84],[88,82],[81,80]]);
  p(scarf, redDark, [[79,74],[90,71],[97,72],[104,74],[111,71],[118,66],[124,66],[116,73],[112,77],
    [106,78],[100,78],[105,83],[110,81],[117,78],[122,79],[123,81],[117,81],[110,86],[103,91],[101,92],
    [102,88],[106,84],[99,83],[89,80],[82,79]]);
  p(scarf, red, [[81,74],[91,72],[98,73],[104,75],[112,72],[118,67],[122,67],[115,73],[107,78],[99,77],[87,77]]);
  p(scarf, redLit, [[88,73],[94,73],[101,75],[106,75],[110,73],[107,76],[102,77],[97,75],[90,75]]);
  p(scarf, red, [[94,78],[100,80],[105,83],[112,81],[116,79],[120,80],[114,82],[107,87],[103,89],[105,85],[98,82]]);
}

const lower = {
  // Preserve the original, asymmetrical boots, knees and tabard. Where a
  // reference has the sword beside a knee, its outline is outside this mask.
  idle: [[45,105],[53,104],[55,102],[100,101],[108,111],[119,145],[40,145],[41,114]],
  cross: [[51,103],[101,102],[112,119],[112,145],[52,145],[48,122]],
  reverse: [[62,101],[103,101],[111,117],[110,145],[60,145],[53,131],[54,115]],
  wide: [[60,101],[95,100],[105,106],[109,115],[132,145],[30,145],[39,122],[46,112]],
};
const crown = [[67,57],[79,49],[87,49],[96,54],[98,62],[96,70],[91,75],[82,75],[77,71],[75,65],[67,63]];
const looseHair = [[29,42],[67,41],[76,43],[82,52],[77,56],[74,62],[71,66],[64,73],[55,75],[39,70],[28,68]];
const looseScarf = [[28,68],[55,68],[69,75],[70,80],[66,84],[62,89],[58,91],[54,100],[47,106],[24,107],[25,75]];
function sword(on, grip, tip) {
  const dx = tip[0] - grip[0], dy = tip[1] - grip[1];
  const length = Math.hypot(dx, dy);
  const x = dx / length, y = dy / length;
  const xy = (along, cross) => [
    Math.round(grip[0] + x * along - y * cross),
    Math.round(grip[1] + y * along + x * cross),
  ];
  const ribbon = (color, pairs) => p(on, color, pairs.map(([a,c]) => xy(a,c)));
  line(on, ink, xy(-10,0), xy(8,0), 4);
  line(on, leather, xy(-9,0), xy(7,0), 2);
  line(on, goldDark, xy(-10,-1), xy(-8,-1), 2);
  dot(on, brass, xy(-10,-1));
  ribbon(ink, [[6,-3],[length*.66,-3],[length*.88,-2],[length,0],[length*.88,2],[length*.62,3],[6,3]]);
  ribbon(steelDark, [[7,-2],[length*.66,-2],[length*.89,-1],[length-1,0],[length*.87,1],[length*.58,2],[7,2]]);
  line(on, steelLit, xy(8,-1), xy(length*.76,-1), 2);
  line(on, steel, xy(length*.72,-1), xy(length-1,0));
  line(on, ink, xy(7,-5), xy(7,5), 3);
  line(on, goldDark, xy(7,-4), xy(7,3), 2);
  dot(on, goldLit, xy(7,-4));
  dot(on, brass, xy(7,-2));
  dot(on, steel, tip);
  return xy(7,0);
}

const turnTuck = {
  name: 'turn-tuck', lower: 'idle', surface: 'front', chest: [0,0],
  head: [-1,3], knot: [78,76], hair: [-2,3], scarf: [-2,1],
  far: {shoulder:[88,79],elbow:[95,89],wrist:[84,92],hand:[80,91]},
  near: {shoulder:[69,79],elbow:[62,90],wrist:[70,95],hand:[74,93]},
  blade: [[76,93],[92,48]], feet:[[49,142],[112,142]], angle:'closed-high',
};
const turnWind = {
  name: 'turn-wind', lower: 'idle', surface: 'back', chest: [78,76],
  head: [-3,3], knot: [75,72], hair: [-4,2], scarf: [-2,-2],
  far: {shoulder:[91,77],elbow:[93,89],wrist:[80,98],hand:[74,100]},
  near: {shoulder:[65,77],elbow:[58,91],wrist:[60,100],hand:[62,102]},
  blade: [[62,102],[23,93]], feet:[[49,142],[112,142]], angle:'rear-quarter-draw',
};
const turnHit = {
  name: 'turn-hit', lower: 'idle', surface: 'front', chest: [4,1],
  head: [8,5], knot: [87,78], hair: [8,3], scarf: [8,1],
  far: {shoulder:[88,82],elbow:[97,87],wrist:[107,95],hand:[112,96]},
  near: {shoulder:[76,81],elbow:[84,94],wrist:[97,99],hand:[104,98]},
  blade: [[109,97],[151,101]], feet:[[49,142],[112,142]], angle:'front-quarter-waist-contact',
};
const spinCross = {
  name: 'spin-cross', lower: 'cross', surface: 'back', chest: [80,74],
  head: [-1,1], knot: [78,71], hair: [-1,0], scarf: [1,-4],
  far: {shoulder:[92,75],elbow:[96,83],wrist:[90,87],hand:[85,89]},
  near: {shoulder:[65,75],elbow:[60,85],wrist:[69,91],hand:[76,92]},
  blade: [[77,91],[38,72]], feet:[[101,142]], angle:'rear-quarter-cross-step',
};
const spinReverse = {
  name: 'spin-reverse', lower: 'reverse', surface: 'reverse', chest: [81,74],
  head: [77,60], knot: [80,70], hair: [3,-5], scarf: [5,-3],
  far: {shoulder:[91,74],elbow:[99,76],wrist:[92,87],hand:[87,91]},
  near: {shoulder:[68,76],elbow:[61,87],wrist:[68,96],hand:[78,96]},
  blade: [[82,94],[114,64]], feet:[[53,142]], angle:'rear-left-profile',
};
const spinSpot = {
  name: 'spin-spot', lower: 'reverse', surface: 'back', chest: [82,72],
  head: [4,7], knot: [80,76], hair: [2,3], scarf: [1,-2],
  far: {shoulder:[94,77],elbow:[106,66],wrist:[104,55],hand:[101,56]},
  near: {shoulder:[69,78],elbow:[68,65],wrist:[86,58],hand:[94,57]},
  blade: [[98,56],[125,22]], feet:[[101,142]], angle:'unwinding-high',
};
const spinHit = {
  name: 'spin-hit', lower: 'wide', surface: 'front', chest: [3,0],
  head: [8,4], knot: [87,77], hair: [8,2], scarf: [7,-2],
  far: {shoulder:[91,78],elbow:[100,75],wrist:[109,76],hand:[115,75]},
  near: {shoulder:[75,80],elbow:[81,85],wrist:[102,81],hand:[108,78]},
  blade: [[113,76],[153,59]], feet:[[42,142]], angle:'front-quarter-rising-contact',
};

function paintKey(spec) {
  const body = make(), hair = make(), scarf = make(), weapon = make();
  if (spec.surface === 'reverse') reverseLower(body);
  else fragment(body, spec.lower, lower[spec.lower]);
  arm(body, spec.far, true);
  if (spec.surface === 'front') {
    breastplate(body, [82 + spec.chest[0],78 + spec.chest[1]]);
  } else {
    backPlate(body, spec.chest, spec.surface === 'reverse' ? -1 : 1);
  }
  necklace(body, spec.knot, spec.surface !== 'front');
  if (spec.surface === 'reverse') reverseHead(body, spec.head);
  else fragment(body, 'idle', crown, ...spec.head);
  arm(body, spec.near);

  if (spec.surface === 'reverse') reverseCloth(hair, scarf);
  else {
    fragment(hair, 'idle', looseHair, ...spec.hair);
    fragment(scarf, 'idle', looseScarf, ...spec.scarf);
  }
  const bladeRoot = sword(weapon, ...spec.blade);
  const composed = make();
  for (const layer of [hair, scarf, weapon, body]) paste(composed, layer.albedo);

  return {
    name: spec.name,
    pixels: Object.fromEntries(Object.entries({body, hair, scarf, weapon, composed})
      .map(([name, layer]) => [name, Buffer.from(layer.albedo).toString('base64')])),
    rig: {
      orientation: spec.angle,
      support_feet: spec.feet,
      grip: spec.blade[0], hands: [spec.near.hand, spec.far.hand], blade_root: bladeRoot,
      tip: spec.blade[1],
      hair: spec.surface === 'reverse' ? {anchor:[84,54],tip:[119,51]}
        : {anchor: [76+spec.hair[0],54+spec.hair[1]], tip: [46+spec.hair[0],63+spec.hair[1]]},
      scarf: spec.surface === 'reverse' ? {anchor:[83,76],tip:[121,80]}
        : {anchor: [65+spec.scarf[0],80+spec.scarf[1]], tip: [35+spec.scarf[0],90+spec.scarf[1]]},
    },
  };
}

const keys = [turnTuck, turnWind, turnHit, spinCross, spinReverse, spinSpot, spinHit];
process.stdout.write(JSON.stringify(keys.map(paintKey)));
