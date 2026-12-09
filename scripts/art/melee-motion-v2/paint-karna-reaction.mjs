import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {PixelBuf} = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const source = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name, pixels]) => [name, Buffer.from(pixels, 'base64')]));
const size = 160;
const make = () => {
  const p = new PixelBuf(size, size);
  p.brush({occ: 255, ztest: false});
  return p;
};

const ink = 0x1d1018, shade = 0x361c24, leather = 0x4d2e37, plate = 0x6c454a;
const edge = 0x7f585d, copper = 0xb96d5e, skin = 0xf7a982, skinLight = 0xfbaf8c;
const skinShadow = 0xcd785e, cloth = 0xbd5335, clothDark = 0x6a2d2f;
const clothLight = 0xdc8762, metal = 0xd4ada2, polished = 0xf7e8db;

function transfer(to, from, dx = 0, dy = 0, contour, omit = new Set(), omitPixels = []) {
  const mask = make();
  if (contour) mask.poly(contour, ink);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    if (!from[i+3] || (contour && !mask.has(x,y)) || omitPixels.some(([u,v]) => x===u && y===v)) continue;
    const color = (from[i] << 16) | (from[i+1] << 8) | from[i+2];
    if (!omit.has(color)) to.put(x+dx,y+dy,color);
  }
}

function arm(body, points, nearArm) {
  const [shoulder, elbow, hand] = points;
  body.line(...shoulder,...elbow,ink,nearArm ? 15 : 13);
  body.line(...shoulder,...elbow,skinShadow,nearArm ? 12 : 10);
  body.line(shoulder[0]-1,shoulder[1]-1,elbow[0]-2,elbow[1]-1,skin,nearArm ? 8 : 6);
  body.line(shoulder[0]-3,shoulder[1],elbow[0]-3,elbow[1]-1,skinLight,3);
  body.line(...elbow,...hand,ink,13);
  body.line(...elbow,...hand,leather,10);
  body.line(elbow[0]-1,elbow[1]-1,hand[0]-2,hand[1]-2,plate,7);
  body.line(elbow[0]-3,elbow[1],hand[0]-3,hand[1]-1,edge,3);
  body.line(elbow[0],elbow[1]+3,elbow[0]+4,elbow[1]+2,copper,2);
  body.put(elbow[0]-2,elbow[1]-2,0xdd9975);
  body.put(elbow[0]+3,elbow[1]+2,0x9d615b);
  body.ellipse(...hand,5,4,ink);
  body.ellipse(hand[0],hand[1]-1,4,3,skinShadow);
  body.line(hand[0]-2,hand[1]-1,hand[0]+3,hand[1]-2,skin,2);
  body.put(hand[0]-1,hand[1]-2,skinLight);
  body.put(hand[0]+2,hand[1]+1,0xb96d5e);
}

function drawAxe(weapon, front, rear) {
  const dx = front[0] - rear[0], dy = front[1] - rear[1];
  const length = Math.hypot(dx, dy);
  const point = (u,v) => [
    Math.round(front[0] + (dx*u - dy*v)/length),
    Math.round(front[1] + (dy*u + dx*v)/length),
  ];
  const poly = (color, points) => weapon.poly(points.map(([x,y]) => point(x,y)),color);
  const back = -43;
  weapon.line(...point(back,0),...point(23,0),ink,7);
  weapon.line(...point(back+1,0),...point(23,0),0x6c3d3a,5);
  weapon.line(...point(back+2,-1),...point(23,-1),copper,2);
  for (const x of [back+4,back+10,-8,4,12]) weapon.line(...point(x,-2),...point(x+1,2),shade);
  weapon.line(...point(back,-2),...point(back,2),edge,2);
  poly(ink, [[19,-5],[23,-5],[22,-13],[25,-16],[33,-13],[36,-9],[32,-7],[33,0],
    [37,7],[37,12],[31,16],[23,18],[15,16],[11,12],[17,10],[22,7],[24,2],[22,2],[20,4],[18,2]]);
  poly(edge, [[22,-3],[25,-6],[24,-12],[25,-14],[32,-12],[34,-9],[31,-7],[31,0],
    [35,7],[35,11],[30,15],[22,16],[15,14],[13,12],[18,11],[24,6],[25,1]]);
  poly(plate, [[23,-3],[25,-7],[28,-8],[30,-5],[30,0],[33,6],[33,9],[30,10],[24,10],[22,8],[25,4]]);
  poly(metal, [[12,12],[17,10],[21,12],[28,12],[33,9],[35,7],[36,10],[32,14],[24,17],[17,15]]);
  poly(polished, [[13,12],[17,11],[21,12],[25,13],[30,12],[28,14],[23,16],[18,15]]);
  poly(0xe6c3b1, [[23,-13],[25,-15],[33,-12],[35,-9],[31,-9],[27,-11]]);
  weapon.put(...point(26,-1),0xe8cabf);
  weapon.put(...point(31,5),0xab5f4b);
  return {tip:point(31,14), shaft:[point(back,0),point(23,0)]};
}

function chest(body, [dx,dy]) {
  const draw = (color, points) => body.poly(points.map(([x,y]) => [x+dx,y+dy]),color);
  draw(ink, [[58,70],[69,66],[85,68],[92,75],[89,88],[84,100],[74,106],[64,102],[58,94],[55,82]]);
  draw(leather, [[59,73],[70,67],[84,70],[90,76],[87,88],[82,99],[74,104],[64,101],[59,93],[57,83]]);
  draw(plate, [[63,73],[70,70],[80,70],[86,73],[85,81],[82,85],[69,85],[62,82]]);
  draw(edge, [[62,74],[69,72],[72,73],[71,77],[66,78],[62,77]]);
  draw(0x884f4e, [[78,72],[83,73],[85,76],[81,78],[77,77]]);
  draw(shade, [[58,84],[65,86],[72,88],[80,85],[85,85],[83,90],[76,92],[69,92],[61,89]]);
  draw(plate, [[62,90],[68,91],[74,94],[81,92],[81,95],[74,97],[66,95],[62,93]]);
  draw(0x6d3e2a, [[63,98],[72,100],[80,96],[83,97],[81,101],[75,104],[66,103]]);
  draw(0xb87662, [[70,99],[73,98],[77,97],[78,100],[74,102],[70,101]]);
  draw(shade, [[72,100],[73,99],[76,99],[75,101]]);
  transfer(body,source.idle,dx,dy,[[66,72],[74,69],[81,69],[86,73],[88,80],[84,87],
    [80,90],[76,90],[75,94],[69,95],[66,90],[65,82]],
  new Set([metal, polished, 0xe6c3b1, 0xe8cabf]));
}

function turnedChest(body, [dx,dy]) {
  const draw = (color, points) => body.poly(points.map(([x,y]) => [x+dx,y+dy]),color);
  draw(ink, [[57,71],[66,67],[83,68],[92,75],[91,85],[86,92],[84,100],[74,106],
    [64,102],[59,93],[56,82]]);
  draw(leather, [[58,74],[65,69],[83,70],[90,76],[89,84],[84,93],[82,100],[74,104],
    [65,100],[61,92],[57,82]]);
  draw(plate, [[61,75],[67,72],[78,72],[86,74],[88,79],[84,86],[80,86],[74,83],[67,85],[62,83]]);
  draw(edge, [[62,76],[68,73],[77,73],[83,74],[81,77],[73,77],[66,79],[62,81]]);
  draw(shade, [[61,84],[66,86],[73,85],[81,88],[85,85],[84,92],[77,94],[70,93],[63,91]]);
  draw(plate, [[64,92],[70,94],[77,96],[83,93],[82,97],[75,101],[67,98]]);
  draw(0x884f4e, [[64,76],[67,74],[72,77],[75,83],[80,90],[81,96],[77,98],[76,91],[71,85]]);
  draw(copper, [[66,75],[68,76],[71,81],[70,83],[67,79]]);
  draw(0xb87662, [[76,98],[81,96],[83,97],[81,101],[77,103],[75,101]]);
}

function turnedHead(body, [x,y], lookLeft) {
  const draw = (color, points) => body.poly(points.map(([u,v]) => [x+u,y+v]),color);
  draw(ink, [[-12,-6],[-13,-10],[-9,-9],[-7,-13],[-1,-12],[3,-15],[7,-12],[11,-12],
    [12,-8],[15,-7],[12,-5],[14,1],[12,0],[12,8],[8,12],[3,17],[-3,17],[-5,13],
    [-10,10],[-11,6],[-14,4],[-12,1]]);
  draw(shade, [[-11,-5],[-10,-8],[-6,-11],[0,-11],[3,-13],[8,-10],[10,-11],[11,-7],
    [13,-6],[11,-4],[12,0],[11,8],[7,12],[3,15],[-2,15],[-4,9],[-9,6],[-10,0]]);
  draw(0x6a2d2f, [[-10,-5],[-7,-9],[-3,-11],[3,-12],[7,-10],[9,-9],[10,-6],[12,-5],
    [8,-4],[10,1],[7,2],[9,5],[6,5],[5,8],[2,12],[-4,11],[-6,8],[-5,4],[-9,1]]);
  draw(0x8a393f, [[-10,-5],[-7,-8],[-5,-10],[0,-11],[3,-12],[7,-10],[9,-8],[9,-6],
    [5,-9],[2,-8],[5,-5],[6,-2],[3,-4],[-1,-6],[-3,-4],[-5,-5],[-8,-1]]);
  draw(0xab5f4b, [[-8,-7],[-5,-9],[-2,-9],[0,-10],[2,-10],[3,-8],[-1,-8],[-3,-6],[-6,-6],[-9,-4]]);
  draw(0x884f4e, [[6,-3],[10,-4],[11,1],[9,1],[10,5],[8,8],[7,6],[8,3]]);
  draw(0x361c24, [[-3,-2],[0,-3],[3,-1],[4,3],[3,7],[1,9],[0,6],[1,2]]);
  body.put(x-6,y-8,copper);
  body.put(x+2,y-11,0xb85d58);
  draw(skinShadow, [[-3,10],[1,11],[4,10],[4,14],[1,16],[-2,15]]);
  if (lookLeft) {
    draw(skinShadow, [[-11,-3],[-7,-3],[-6,0],[-6,3],[-5,5],[-5,8],[-7,11],[-10,8],[-11,6],[-14,4],[-11,0]]);
    draw(skin, [[-11,-1],[-8,-1],[-7,1],[-9,3],[-13,4],[-10,5],[-7,5],[-7,8],[-9,8],[-11,6]]);
    body.line(x-11,y+1,x-9,y+1,ink);
    body.line(x-12,y+3,x-13,y+4,skinLight);
  } else {
    draw(skinShadow, [[-10,4],[-8,3],[-7,5],[-7,8],[-8,9],[-10,7]]);
    body.put(x-9,y+5,skin);
  }
}

const lowerIdle = [[53,104],[67,101],[95,100],[101,111],[117,144],[31,145],[36,126]];
const lowerDown = [[56,113],[61,106],[80,102],[99,106],[108,125],[110,145],[34,145],[31,132],[48,125]];
const lowerLunge = [[44,110],[58,96],[70,96],[84,99],[100,110],[110,136],[118,145],[17,145],[16,139],[37,117]];
const lowerSettle = [[40,110],[56,101],[70,97],[86,101],[101,111],[108,134],[112,145],[21,145],[20,136]];
const lowerStride = [[50,101],[63,98],[83,98],[94,101],[99,120],[95,134],[104,144],[76,145],
  [81,128],[75,123],[62,120],[45,132],[44,144],[35,145],[34,134],[35,124]];
const lowerWide = [[53,100],[66,95],[81,95],[95,100],[103,128],[113,144],[30,145],[29,134],[37,112]];
const lowerCross = [[48,107],[59,98],[69,97],[81,98],[97,107],[102,132],[112,144],[27,145],[30,130]];
const lowerBrace = [[46,111],[56,101],[67,96],[82,98],[99,104],[107,125],[113,144],[28,145],[28,134]];
const clothClippings = {
  idle:[[68,119],[68,120]], lunge:[[59,126],[55,126],[51,111]],
  settle:[[65,124]], wide:[[73,118]],
};
const cases = {
  'center-recoil': {
    lower:'idle', lowerContour:lowerIdle, offset:[5,8], head:[8,11],
    front:[[87,80],[101,97],[106,104]], rear:[[66,80],[57,100],[74,110]],
    waist:[74,108], hem:[7,4], feet:[[40,143],[108,143]], impact:[80,96],
    orientation:'waist-fold',
  },
  'knee-recoil': {
    lower:'down', lowerContour:lowerDown, offset:[9,17], head:[10,19],
    front:[[91,89],[103,107],[106,114]], rear:[[71,87],[62,106],[78,112]],
    waist:[79,116], hem:[8,10], feet:[[48,143]], knee:[83,143], impact:[97,124],
    orientation:'rear-knee-drop',
  },
  'brace-thrust': {
    lower:'lunge', lowerContour:lowerLunge, offset:[4,1], head:[6,3],
    front:[[90,72],[103,79],[111,86]], rear:[[64,71],[66,87],[81,87]],
    waist:[65,101], hem:[-4,-3,-0.21], feet:[[25,143],[103,142]], orientation:'shaft-forward',
  },
  'deflect-chop': {
    lower:'settle', lowerContour:lowerSettle, offset:[4,7], head:[8,9],
    front:[[90,76],[95,95],[102,108]], rear:[[65,81],[67,96],[80,101]],
    waist:[69,105], hem:[-1,0,-0.15], feet:[[31,143],[104,142]], orientation:'parry-downward',
  },
  'step-hook': {
    lower:'stride', lowerContour:lowerStride, offset:[10,-1], head:[13,0],
    front:[[95,67],[104,61],[111,65]], rear:[[70,67],[73,88],[90,78]],
    waist:[76,102], hem:[6,-1,-0.33], feet:[[88,143]], orientation:'stride-high',
  },
  'turn-back': {
    lower:'cross', lowerContour:lowerCross, offset:[-1,1], head:[68,57], turned:'left',
    front:[[60,69],[48,62],[39,71]], rear:[[82,73],[78,87],[61,80]],
    waist:[67,103], hem:[-4,0,0.28], feet:[[32,143],[105,143]], orientation:'back-three-quarter',
  },
  'turn-hit': {
    lower:'wide', lowerContour:lowerWide, offset:[6,1], head:[10,4],
    front:[[91,69],[107,78],[110,91]], rear:[[64,70],[74,92],[83,92]],
    waist:[72,100], hem:[0,-2,-0.60], feet:[[37,143],[103,142]], orientation:'waist-sweep',
  },
  'recovery-brace': {
    lower:'brace', lowerContour:lowerBrace, offset:[2,12], head:[7,15],
    front:[[87,84],[95,94],[103,102]], rear:[[65,88],[75,111],[87,119]],
    waist:[74,111], hem:[3,5,0.08], feet:[[35,143],[108,143]], orientation:'shaft-push-up',
  },
  'chain-heel': {
    lower:'wide', lowerContour:lowerWide, offset:[-1,6], head:[2,8],
    front:[[83,77],[91,100],[104,106]], rear:[[59,78],[60,99],[75,99]],
    waist:[68,103], hem:[-2,1,-0.21], feet:[[37,143],[103,142]], orientation:'heel-set-flat-cut',
  },
  'chain-lift': {
    lower:'idle', lowerContour:lowerIdle, offset:[4,-1], head:[8,-3],
    front:[[88,68],[103,63],[106,54]], rear:[[63,70],[77,82],[91,71]],
    waist:[75,101], hem:[5,-3,-0.28], feet:[[40,143],[108,143]], orientation:'raking-lift',
  },
  'chain-press': {
    lower:'lunge', lowerContour:lowerLunge, offset:[6,8], head:[12,7],
    front:[[88,77],[108,84],[116,97]], rear:[[65,80],[81,99],[95,88]],
    waist:[69,107], hem:[-4,2,-0.48], feet:[[25,143],[103,142]], orientation:'downward-shaft-press',
  },
  'spin-fold': {
    lower:'brace', lowerContour:lowerBrace, offset:[-3,4], head:[4,6],
    front:[[79,74],[69,92],[44,97]], rear:[[55,79],[61,102],[69,103]],
    waist:[67,102], hem:[-3,-1,-0.28], feet:[[35,143],[108,143]], orientation:'low-inward-coil',
  },
  'spin-back': {
    lower:'settle', lowerContour:lowerSettle, offset:[-5,7], head:[71,60], turned:'back',
    front:[[55,77],[40,91],[42,106]], rear:[[78,77],[81,96],[70,112]],
    waist:[66,105], hem:[-3,1,0.46], feet:[[31,143],[104,142]], orientation:'low-back-turn',
  },
  'spin-hit': {
    lower:'settle', lowerContour:lowerSettle, offset:[6,8], head:[9,10],
    front:[[88,78],[103,91],[109,107]], rear:[[67,81],[65,103],[88,112]],
    waist:[68,107], hem:[-1,2,-0.64], feet:[[31,143],[104,142]], orientation:'low-wide-rotation',
  },
  'rising-hit': {
    lower:'idle', lowerContour:lowerIdle, offset:[3,-4], head:[5,-5],
    front:[[85,65],[102,59],[108,48]], rear:[[59,66],[66,76],[97,74]],
    waist:[73,99], hem:[4,-4,-0.23], feet:[[40,143],[108,143]], orientation:'vertical-axe-lift',
  },
  'finisher-hit': {
    lower:'down', lowerContour:lowerDown, offset:[12,20], head:[13,19],
    front:[[94,90],[111,99],[115,117]], rear:[[73,92],[80,113],[96,110]],
    waist:[78,117], hem:[6,10,-0.27], feet:[[48,143]], knee:[83,143], orientation:'kneeling-heavy-slam',
  },
};

function paint(name, spec) {
  const body = make(), hem = make(), weapon = make();
  const [x,y] = spec.waist;
  const inner = (color, pairs) => body.poly(pairs.map(([u,v]) => [x+u,y+v]), color);
  inner(ink, [[-16,-4],[2,-10],[15,-8],[21,1],[16,10],[4,15],[-8,13],[-15,7]]);
  inner(leather, [[-15,-2],[1,-8],[14,-6],[19,0],[15,8],[3,13],[-7,11],[-13,6]]);
  inner(plate, [[-11,-4],[0,-6],[9,-4],[10,1],[6,5],[-1,6],[-9,3]]);
  const clothPigment = new Set([0xbd5335,0xee9874,0xdc8762,0xb24a33,0xb6553c,0x88372e,
    0xc56246,0xc4563c,0x904a21,0xe8cabf,0xf7e8db,0xe6c3b1,0xd4ada2]);
  transfer(body,source[spec.lower],0,0,spec.lowerContour,clothPigment,
    spec.hem.length === 3 ? clothClippings[spec.lower] : []);
  arm(body,spec.front,false);
  if (spec.turned) turnedChest(body,spec.offset);
  else chest(body,spec.offset);
  arm(body,spec.rear,true);
  transfer(body,source.idle,...spec.offset,[[52,62],[57,59],[64,59],[69,63],[71,69],
    [69,75],[63,79],[56,77],[52,72],[51,68]]);
  if (spec.turned) turnedHead(body,spec.head,spec.turned === 'left');
  else transfer(body,source.idle,...spec.head,[[66,47],[75,44],[87,45],[93,49],[95,58],[93,65],
    [91,71],[85,76],[78,75],[72,71],[68,64]]);
  const [hx,hy,swing = 0] = spec.hem;
  const clothPoint = ([u,v]) => [u+hx+Math.round(Math.max(0,v-104)*swing),v+hy];
  const clothPoly = (color, points) => hem.poly(points.map(clothPoint),color);
  clothPoly(ink, [[61,101],[71,98],[76,101],[75,111],[75,124],[73,132],[67,128],[64,125],
    [61,130],[57,128],[58,120],[59,110]]);
  clothPoly(cloth, [[62,103],[70,100],[74,102],[73,113],[73,125],[71,129],[66,124],[62,126],[60,124],[60,116]]);
  clothPoly(clothDark, [[67,104],[70,103],[68,110],[67,121],[65,123],[65,117],[66,111]]);
  clothPoly(clothLight, [[63,105],[68,103],[67,106],[64,112],[63,117],[61,118],[62,111]]);
  clothPoly(0xee9874, [[64,105],[66,104],[66,106],[64,109],[63,109]]);
  clothPoly(0xb24a33, [[72,106],[74,105],[73,114],[72,121],[71,126],[70,125],[70,116]]);
  if (!swing) {
    transfer(hem,source.idle,hx,hy,[[64,103],[69,101],[73,103],[73,111],[72,120],[71,127],
      [68,125],[66,122],[63,125],[61,121],[61,114]]);
  }
  const grip = spec.front[2], supportHand = spec.rear[2];
  const {tip,shaft} = drawAxe(weapon, grip, supportHand);
  const composed = make();
  for (const layer of [weapon, body, hem]) transfer(composed,layer.albedo);
  return {
    name,
    pixels: Object.fromEntries(Object.entries({body,weapon,hem,composed})
      .map(([p,s]) => [p,Buffer.from(s.albedo).toString('base64')])),
    rig: {
      orientation: spec.orientation, support_feet: spec.feet, hit: spec.impact ?? tip,
      grip, tip, shaft, hands:[grip,supportHand], weapon_order:'back',
      support_knee: spec.knee,
      loose_layers:{hem:{anchor:clothPoint([69,103]), tip:clothPoint([71,128]), layer:'front'}},
    },
  };
}

process.stdout.write(JSON.stringify(Object.entries(cases).map(([name,spec]) => paint(name,spec))));
