import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {PixelBuf} = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const source = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name, rgba]) => [name, Buffer.from(rgba, 'base64')]));
const size = 160;
const ink = 0x201015, dark = 0x332125, leather = 0x584040, seam = 0x422b30;
const fabric = 0x85695d, edge = 0x98786d, trim = 0x98875b, olive = 0xa59d61;
const gold = 0xb9ab6e, warm = 0xaf8572, skin = 0xf8d3b7, pale = 0xf5ddcf;
const skinShade = 0xd6ae9c, metal = 0xe5c2b3, steel = 0xc79c91;

function plane() {
  const p = new PixelBuf(size, size);
  p.brush({occ: 255, ztest: false});
  return p;
}

function transfer(to, rgba, contour, offset = [0,0], omit = [], exclude) {
  const mask = plane();
  if (contour) mask.poly(contour,ink);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i = 4*(y*size+x);
    if (!rgba[i+3] || (contour && !mask.has(x,y)) || exclude?.(x,y)) continue;
    const color = (rgba[i]<<16) | (rgba[i+1]<<8) | rgba[i+2];
    if (!omit.includes(color)) to.put(x+offset[0],y+offset[1],color);
  }
}

function paintArm(body, [shoulder, elbow, grip], near) {
  body.line(...shoulder,...elbow,ink,near ? 12 : 10);
  body.line(...shoulder,...elbow,leather,near ? 9 : 7);
  body.line(shoulder[0]-2,shoulder[1]-2,elbow[0]-1,elbow[1]-2,seam,6);
  body.line(shoulder[0]-3,shoulder[1]-3,elbow[0]-2,elbow[1]-2,fabric,3);
  body.line(...elbow,...grip,ink,10);
  body.line(...elbow,...grip,leather,7);
  body.line(elbow[0]-2,elbow[1]-1,grip[0]-2,grip[1]-1,warm,5);
  body.line(elbow[0]-3,elbow[1]-2,grip[0]-2,grip[1]-2,skinShade,2);
  const shoulderTrim = (color, contour) => body.poly(contour.map(([x,y]) => [x+shoulder[0],y+shoulder[1]]),color);
  if (near) {
    shoulderTrim(ink,[[-6,-4],[-3,-8],[4,-8],[8,-5],[8,1],[5,5],[-2,4],[-6,1]]);
    shoulderTrim(0x6b4b51,[[-5,-4],[-2,-7],[4,-7],[7,-4],[7,1],[4,3],[-2,2],[-5,0]]);
    shoulderTrim(fabric,[[-5,-4],[-2,-6],[3,-6],[5,-4],[3,-2],[-1,-2],[-4,-1]]);
    shoulderTrim(edge,[[-4,-4],[-2,-5],[2,-5],[3,-4],[-1,-3],[-4,-2]]);
    shoulderTrim(seam,[[-4,0],[0,-1],[4,-1],[6,-2],[5,1],[2,2],[-3,2]]);
    shoulderTrim(0x94695d,[[-3,1],[2,0],[4,1],[1,3],[-3,3]]);
  }
  const fold = (factor, n) => [Math.round(elbow[0]+(grip[0]-elbow[0])*factor)+n,
    Math.round(elbow[1]+(grip[1]-elbow[1])*factor)-n];
  body.line(...fold(.26,-2),...fold(.34,2),0x755253,2);
  body.line(...fold(.48,-1),...fold(.66,-1),edge,2);
  body.line(...fold(.72,-2),...fold(.79,2),seam,2);
  body.put(...fold(.61,-1),metal);
  body.ellipse(...grip,4,4,ink);
  body.ellipse(grip[0],grip[1]-1,3,3,warm);
  body.line(grip[0]-2,grip[1]-2,grip[0]+2,grip[1]-2,skin,2);
  body.put(grip[0]-2,grip[1]-3,pale);
}

function paintTorso(body, [x,y], lean) {
  const shape = (c, points) => body.poly(points.map(([a,b]) => [x+a+Math.round((13-b)*lean),y+b]),c);
  shape(ink,[[-12,-11],[-5,-14],[5,-13],[13,-8],[14,2],[11,13],[8,22],[-2,25],[-10,21],[-12,11],[-14,0]]);
  shape(leather,[[-11,-10],[-5,-12],[5,-11],[12,-7],[12,3],[10,12],[7,20],[-2,23],[-9,20],[-11,10],[-13,1]]);
  shape(fabric,[[-11,-8],[-5,-10],[1,-9],[3,-5],[1,0],[-6,2],[-10,0]]);
  shape(edge,[[-10,-7],[-5,-9],[0,-8],[-1,-6],[-6,-5],[-10,-3]]);
  shape(dark,[[-10,3],[-5,4],[2,2],[8,-3],[11,0],[9,7],[6,10],[2,10],[-1,12],[-8,10]]);
  shape(fabric,[[6,-7],[9,-6],[10,-2],[5,1],[4,1]]);
  shape(fabric,[[-9,11],[-3,13],[2,12],[8,9],[8,12],[3,16],[-3,17],[-8,15]]);
  shape(seam,[[-10,16],[-4,18],[3,16],[9,15],[9,19],[4,22],[-4,23],[-9,20]]);
  shape(trim,[[-8,17],[-3,19],[2,18],[8,16],[7,19],[2,21],[-4,21],[-8,20]]);
  shape(olive,[[0,0],[2,2],[0,4],[-1,3]]);
  shape(gold,[[3,5],[5,5],[5,7],[3,7]]);
  shape(trim,[[2,12],[4,12],[4,14],[2,14]]);
  shape(0x94695d,[[-6,-7],[-3,-9],[-1,-8],[-1,-6],[-4,-5]]);
  shape(0x996c6d,[[-10,-1],[-7,0],[-6,3],[-8,4],[-11,2]]);
  shape(0x755253,[[-2,14],[0,14],[1,16],[-2,17],[-5,16]]);
  shape(0xb2a062,[[0,-2],[2,-2],[2,0],[0,1]]);
}

function paintBack(body, [x,y], side) {
  const patch = (c,q) => body.poly(q.map(([a,b])=>[x+a,y+b]),c);
  patch(ink,[[-15,-7],[-8,-13],[2,-14],[11,-11],[16,-5],[15,7],[11,16],[8,22],[0,24],
    [-8,22],[-12,16],[-14,5]]);
  patch(leather,[[-14,-6],[-8,-11],[2,-12],[10,-10],[14,-5],[13,7],[9,16],[7,21],[-1,22],
    [-7,20],[-11,15],[-13,4]]);
  patch(fabric,[[-13,-5],[-7,-9],[1,-10],[8,-8],[11,-5],[8,-1],[3,0],[-3,-1],[-7,0],[-11,2]]);
  patch(edge,[[-12,-5],[-5,-8],[1,-8],[7,-6],[4,-4],[-3,-5],[-8,-2],[-11,-2]]);
  patch(seam,[[-11,3],[-6,5],[-3,4],[4,4],[11,0],[12,3],[9,8],[4,9],[-3,7],[-8,9]]);
  patch(fabric,[[-10,10],[-5,10],[-1,10],[4,12],[9,9],[8,13],[3,17],[-3,14],[-8,15]]);
  patch(dark,[[-8,17],[-4,18],[2,17],[8,16],[9,19],[7,22],[-1,23],[-8,21]]);
  patch(trim,[[-6,19],[2,19],[7,17],[7,20],[1,22],[-5,22],[-7,21]]);
  patch(0x6b4b51,[[-3,-9],[0,-7],[2,-3],[4,0],[3,4],[0,3],[-2,-2],[-5,-6]]);
  const [hx,hy]=side.head;
  const hair = (c,q) => body.poly(q.map(([a,b])=>[hx+a,hy+b]),c);
  hair(ink,[[-10,-7],[-6,-11],[2,-13],[7,-10],[11,-6],[11,1],[8,7],[5,10],[4,14],[-4,14],[-6,9],[-10,5],[-12,1]]);
  hair(warm,[[-9,-6],[-5,-10],[2,-11],[6,-9],[9,-5],[10,0],[7,6],[4,9],[3,12],[-4,12],[-5,8],[-9,4]]);
  hair(skinShade,[[-9,-5],[-4,-9],[2,-10],[6,-8],[8,-5],[7,-1],[2,0],[-3,-1],[-7,1],[-9,0]]);
  hair(pale,[[-7,-6],[-4,-8],[1,-9],[5,-7],[6,-5],[3,-5],[0,-6],[-3,-5],[-7,-3]]);
  hair(0xf7d7c1,[[-6,-7],[-3,-9],[0,-9],[-1,-7],[-4,-6]]);
  hair(0x98786d,[[3,-7],[6,-7],[9,-5],[7,-3],[6,-1],[3,-1],[5,-3]]);
  hair(edge,[[4,-2],[8,-4],[9,0],[7,5],[5,6],[4,10],[2,10],[3,4]]);
  hair(seam,[[-5,8],[0,8],[4,9],[3,12],[1,14],[-4,13]]);
  if (side.back === 'left') {
    hair(ink,[[-9,-4],[-7,-2],[-7,1],[-8,5],[-8,8],[-11,7],[-12,5],[-15,3],[-12,0]]);
    hair(skinShade,[[-10,-3],[-7,-2],[-7,1],[-8,4],[-9,7],[-11,6],[-12,4],[-14,3],[-12,1]]);
    hair(skin,[[-11,-1],[-8,-1],[-10,2],[-13,3],[-11,4],[-10,5],[-11,5],[-13,4]]);
    body.line(hx-11,hy,hx-9,hy,ink);
    body.put(hx-13,hy+3,pale);
  } else {
    hair(skinShade,[[-9,2],[-7,0],[-6,3],[-8,7],[-10,6]]);
    body.put(hx-8,hy+3,pale);
  }
}

function paintWaist(body, [cx,cy], [hx,hy]) {
  const upper = cy + 15;
  body.poly([[cx-10,upper],[cx+8,upper],[hx+9,hy+5],[hx+1,hy+9],[hx-9,hy+7],[hx-13,hy+2]],ink);
  body.poly([[cx-8,upper],[cx+7,upper],[hx+7,hy+4],[hx+1,hy+7],[hx-8,hy+5],[hx-11,hy+2]],leather);
  body.poly([[cx-7,upper+1],[cx+4,upper+1],[hx+4,hy-1],[hx-4,hy+2],[hx-9,hy]],fabric);
  body.poly([[hx-10,hy],[hx-3,hy-1],[hx+6,hy-3],[hx+6,hy],[hx+2,hy+2],[hx-7,hy+3]],seam);
  body.line(hx-9,hy+1,hx+5,hy-1,trim,2);
}

function paintBraid(braid, joints) {
  const drawKnot = ([x,y], [u,v], width) => {
    braid.line(x,y,u,v,ink,width+2);
    braid.line(x,y,u,v,warm,width);
    braid.line(x-1,y-1,u-1,v-1,skinShade,width-2);
    braid.ellipse(x-1,y-1,Math.ceil(width/2)-1,2,pale);
    braid.line(u-2,v+1,u+1,v+1,seam,2);
  };
  for (let i=0;i<joints.length-1;i++) drawKnot(joints[i],joints[i+1],8-Math.min(5,i));
  const [x,y]=joints.at(-1);
  braid.put(x,y+1,ink);
  braid.put(x-1,y+1,skinShade);
}

function paintHem(hem, [x,y], sweep) {
  const p = ([a,b]) => [x+a+Math.round(b*sweep), y+b];
  const shape = (c, points) => hem.poly(points.map(p),c);
  shape(ink,[[-3,-2],[4,-1],[5,5],[2,14],[2,23],[-2,30],[-6,24],[-7,16],[-4,8]]);
  shape(trim,[[-2,0],[3,0],[3,5],[1,14],[1,22],[-2,28],[-5,22],[-6,15],[-3,7]]);
  shape(olive,[[-1,1],[2,1],[2,6],[0,15],[0,21],[-2,25],[-4,20],[-4,15],[-2,7]]);
  shape(gold,[[-1,2],[0,2],[-1,9],[-2,13],[-3,13],[-2,7]]);
  return {anchor:p([0,1]),tip:p([-2,26]),layer:'front'};
}

function paintHook(weapon, tipHand, buttHand) {
  const vx = tipHand[0]-buttHand[0], vy = tipHand[1]-buttHand[1];
  const length = Math.hypot(vx,vy);
  const p = (x,y) => [Math.round(tipHand[0]+(vx*x-vy*y)/length), Math.round(tipHand[1]+(vy*x+vx*y)/length)];
  const shape = (c, points) => weapon.poly(points.map(([x,y])=>p(x,y)),c);
  weapon.line(...p(-52,0),...p(39,0),ink,6);
  weapon.line(...p(-51,0),...p(39,0),seam,4);
  weapon.line(...p(-51,-1),...p(39,-1),warm,2);
  for (const x of [-48,-42,-15,8,16,30]) weapon.line(...p(x,-2),...p(x+1,2),dark);
  weapon.line(...p(-51,-2),...p(-51,1),steel,2);
  shape(ink,[[35,-3],[40,-6],[39,-10],[42,-13],[49,-13],[55,-10],[59,-5],[61,1],[57,3],
    [50,-3],[46,-4],[42,-2],[40,3],[37,4],[34,2]]);
  shape(steel,[[37,-2],[42,-6],[41,-9],[43,-11],[49,-11],[55,-8],[58,-4],[59,1],[55,-2],
    [50,-5],[46,-6],[42,-4],[39,1],[37,2]]);
  shape(metal,[[41,-9],[43,-11],[49,-11],[55,-8],[58,-4],[55,-5],[50,-8],[46,-8],[43,-7]]);
  shape(pale,[[43,-10],[46,-11],[49,-10],[51,-9],[46,-10],[43,-8]]);
  return {tip:p(58,-2),shaft:[p(-51,0),p(39,0)]};
}

const crown = [[54,49],[59,45],[67,43],[73,46],[77,51],[77,60],[73,65],[69,68],[65,65],[61,64],[57,60]];
const standing = [[45,101],[60,97],[75,98],[86,103],[101,119],[104,135],[111,145],[28,145],[27,138],[34,120]];
const kneeling = [[55,110],[64,104],[76,106],[92,101],[111,103],[119,114],[121,133],[127,145],[41,145],[39,135]];
const wide = [[47,105],[64,98],[75,98],[92,101],[103,118],[112,136],[119,144],[33,145],[32,137]];
const lunge = [[40,107],[58,96],[77,95],[93,98],[104,105],[109,124],[115,145],[15,146],[16,137]];
const stride = [[45,108],[62,95],[83,94],[96,102],[104,119],[111,141],[38,145],[39,132]];
const settle = [[49,104],[66,96],[79,97],[98,100],[106,121],[112,145],[34,146],[34,136]];
const lowerMasks = {
  standing:(x,y)=>x<59 && Math.abs(y-(120-(x-29)*0.74))<(x<54 ? 6.5 : 4),
  stride:(x,y)=>x<68 && Math.abs(y-(110-(x-43)*0.64))<4,
  settle:(x,y)=>(x>81 && Math.abs(y-(89+(x-83)*0.53))<3) || (x===71 && y===113),
};

function paintKneelingLower(body) {
  transfer(body,source.kneeling,kneeling,[0,0],[gold,olive,trim],
    (x,y) => Math.abs(y - (110 + (x-48)*0.37)) < (x<56 ? 7 : 5));
  body.poly([[54,133],[59,123],[55,115],[56,111],[69,108],[85,111],[96,108],[106,112],
    [111,121],[116,131],[116,139],[108,142],[101,138],[101,126],[97,118],[91,119],
    [88,128],[88,141],[80,142],[72,135],[62,139],[56,138]],ink);
  body.poly([[55,133],[62,122],[57,114],[69,110],[84,113],[96,109],[105,113],[109,121],
    [115,132],[114,138],[109,140],[103,137],[103,126],[99,117],[92,117],[89,121],[87,128],
    [86,140],[81,140],[73,134],[62,137],[56,137]],leather);
  body.poly([[58,114],[68,111],[80,115],[84,125],[80,137],[74,132],[65,134],[61,130],[63,124],[60,120]],fabric);
  body.poly([[59,114],[66,113],[65,117],[64,123],[62,125],[63,129],[62,131],[60,128],[61,122]],edge);
  body.poly([[65,130],[71,131],[76,133],[81,137],[80,139],[73,135],[66,135]],seam);
  body.poly([[67,117],[71,117],[74,120],[74,125],[72,129],[68,129],[65,127],[66,122]],seam);
  body.poly([[68,118],[71,118],[73,121],[72,125],[71,126],[67,126],[67,122]],leather);
  body.poly([[76,121],[80,123],[82,127],[80,132],[77,130],[75,127]],0x6b4b51);
  body.line(59,133,64,132,0x755253,2);
  body.line(66,136,70,136,0x523540,2);
  body.line(79,135,80,137,edge);
  body.poly([[91,112],[98,111],[104,114],[106,120],[102,123],[99,116],[95,116]],edge);
  body.poly([[102,124],[106,122],[109,124],[112,132],[110,135],[105,132],[104,127]],seam);
  body.poly([[106,130],[110,132],[111,135],[109,136],[106,134]],fabric);
}

const poses = {
  'rear-plant': {
    lower:'wide', contour:wide, chest:[66,74], lean:-0.18, head:[-5,5],
    near:[[55,72],[54,89],[61,101]], far:[[76,70],[81,80],[92,84]],
    braid:[[55,54],[49,62],[42,70],[34,77],[27,80],[23,84]], hem:[67,101,0.17],
    feet:[[37,143],[105,142]], orientation:'rearward-pole-brace',
  },
  'body-recoil': {
    lower:'standing', contour:standing, chest:[68,82], lean:0.42, head:[9,12],
    near:[[59,76],[64,91],[72,103]], far:[[83,76],[89,92],[96,96]],
    braid:[[64,60],[58,67],[52,77],[46,86],[41,93],[39,99]], hem:[70,105,-0.04],
    feet:[[35,143],[97,143]], impact:[79,92], orientation:'bowed-torso-brace',
  },
  'knee-brace': {
    lower:'kneeling', contour:kneeling, chest:[72,93], lean:0.26, head:[13,23],
    near:[[65,86],[67,103],[73,114]], far:[[86,89],[90,103],[97,113]],
    braid:[[69,70],[64,78],[60,86],[54,95],[50,105],[48,111]], hem:[74,117,-0.12],
    feet:[[110,142]], knee:[58,143], impact:[106,117], orientation:'rear-knee-hook-brace',
  },
  'brow-deflection': {
    lower:'wide', contour:wide, chest:[67,73], lean:-0.23, head:[1,0],
    near:[[57,69],[61,86],[77,90]], far:[[76,68],[86,66],[91,65]],
    braid:[[58,49],[52,56],[46,65],[42,75],[39,84],[34,92]], hem:[71,101,0.08],
    feet:[[37,143],[105,142]], impact:[102,45], orientation:'raised-shaft-deflection',
  },
  'bind-deflection': {
    lower:'wide', contour:wide, chest:[68,75], lean:0.08, head:[4,1],
    near:[[56,70],[59,91],[70,92]], far:[[82,70],[89,82],[91,87]],
    braid:[[62,50],[57,56],[49,65],[45,74],[41,82],[40,90]], hem:[71,101,-0.07],
    feet:[[37,143],[105,142]], impact:[120,79], orientation:'cross-axis-catch',
  },
  'shin-deflection': {
    lower:'wide', contour:wide, chest:[65,81], lean:-0.12, head:[1,6],
    near:[[56,78],[59,92],[65,100]], far:[[78,78],[90,88],[89,86]],
    braid:[[59,56],[54,61],[48,70],[45,81],[41,86],[35,91]], hem:[68,105,0.16],
    flipGrip:true, feet:[[37,143],[105,142]], impact:[34,119], orientation:'backward-low-hook-deflection',
  },
  'reach-thrust': {
    lower:'lunge', contour:lunge, chest:[70,77], lean:0.32, head:[8,7],
    near:[[57,75],[62,88],[68,89]], far:[[80,73],[89,79],[96,85]],
    braid:[[65,53],[60,60],[51,67],[45,73],[38,80],[31,83]], hem:[67,103,-0.26],
    feet:[[24,143],[102,143]], orientation:'long-haft-thrust',
  },
  'hook-pull': {
    lower:'standing', contour:standing, chest:[66,81], lean:-0.31, head:[2,6],
    near:[[53,75],[56,88],[67,92]], far:[[78,74],[84,86],[92,99]],
    braid:[[59,54],[55,62],[48,71],[47,81],[46,91],[47,97]], hem:[70,107,0.31],
    feet:[[36,143],[101,143]], orientation:'reel-held-hook-in',
  },
  'stride-hook': {
    lower:'stride', contour:stride, chest:[74,73], lean:0.29, head:[11,2],
    near:[[63,69],[60,89],[69,93]], far:[[85,68],[94,71],[94,79]],
    braid:[[68,49],[62,54],[57,62],[48,69],[42,74],[35,77]], hem:[72,101,-0.27],
    feet:[[46,143]], orientation:'stepping-hook',
  },
  'turn-back': {
    lower:'wide', contour:wide, chest:[70,76], head:[69,58], back:'left',
    near:[[80,69],[74,75],[64,75]], far:[[57,74],[57,87],[79,89]],
    braid:[[73,54],[74,62],[73,70],[70,79],[68,88],[65,95]], hem:[67,102,0.23], flipGrip:true,
    feet:[[37,143],[105,142]], orientation:'left-profile-turn',
  },
  'turn-cross': {
    lower:'lunge', contour:lunge, chest:[72,77], lean:0.16, head:[10,4],
    near:[[59,72],[63,85],[68,85]], far:[[85,72],[92,83],[94,89]],
    braid:[[68,51],[62,55],[55,62],[47,69],[39,77],[32,81]], hem:[66,104,-0.48],
    feet:[[24,143],[102,143]], orientation:'waist-high-turn-catch',
  },
  'recovery-plant': {
    lower:'settle', contour:settle, chest:[68,86], lean:0.32, head:[9,12],
    near:[[58,81],[57,97],[71,113]], far:[[83,80],[86,91],[85,87]],
    braid:[[64,59],[59,65],[53,73],[50,82],[44,91],[41,98]], hem:[67,111,-0.17],
    feet:[[42,143],[101,143]], orientation:'raise-on-planted-haft',
  },
  'chain-catch': {
    lower:'wide', contour:wide, chest:[68,75], lean:0.15, head:[4,7],
    near:[[56,72],[55,86],[67,90]], far:[[79,70],[86,76],[92,88]],
    braid:[[63,56],[58,63],[54,71],[49,77],[42,81],[37,87]], hem:[69,103,-0.21],
    feet:[[37,143],[105,142]], orientation:'first-beat-lateral-catch',
  },
  'chain-lift': {
    lower:'standing', contour:standing, chest:[70,71], lean:0.2, head:[8,-3],
    near:[[59,67],[62,85],[72,89]], far:[[81,66],[90,62],[89,68]],
    braid:[[64,44],[56,51],[51,60],[46,67],[43,76],[39,83]], hem:[71,100,-0.11],
    feet:[[36,143],[101,143]], orientation:'second-beat-angled-lift',
  },
  'chain-reap': {
    lower:'settle', contour:settle, chest:[72,84], lean:0.22, head:[10,11],
    near:[[58,79],[59,93],[69,97]], far:[[86,82],[93,90],[94,104]],
    braid:[[66,61],[61,67],[50,73],[44,80],[37,87],[33,92]], hem:[69,110,-0.42],
    feet:[[42,143],[101,143]], orientation:'third-beat-low-reap',
  },
  'spin-coil': {
    lower:'wide', contour:wide, chest:[64,80], lean:-0.16, head:[0,6],
    near:[[55,74],[48,87],[61,90]], far:[[78,74],[86,80],[82,78]],
    braid:[[58,51],[51,57],[47,65],[43,76],[41,86],[38,94]], hem:[65,106,0.32], flipGrip:true,
    feet:[[37,143],[105,142]], orientation:'low-rotation-coil',
  },
  'spin-back': {
    lower:'settle', contour:settle, chest:[73,84], head:[70,65], back:'rear',
    near:[[84,79],[76,87],[70,96]], far:[[62,79],[74,86],[90,89]],
    braid:[[75,61],[76,67],[75,74],[71,79],[68,84],[65,91]], hem:[67,109,-0.30], flipGrip:true,
    feet:[[42,143],[101,143]], orientation:'rear-low-sweep',
  },
  'spin-sweep': {
    lower:'lunge', contour:lunge, chest:[75,84], lean:0.31, head:[12,11],
    near:[[61,79],[64,96],[68,105]], far:[[87,82],[92,92],[94,107]],
    braid:[[71,55],[64,60],[56,63],[47,68],[40,70],[34,73]], hem:[67,111,-0.62],
    feet:[[24,143],[102,143]], orientation:'low-rotation-release',
  },
  'scoop-rising': {
    lower:'standing', contour:standing, chest:[70,68], lean:0.21, head:[7,-6],
    near:[[57,65],[60,81],[77,92]], far:[[82,64],[89,58],[91,62]],
    braid:[[64,41],[58,48],[53,57],[49,65],[45,73],[40,79]], hem:[71,100,-0.33],
    feet:[[35,143],[101,143]], orientation:'underhand-vertical-hook',
  },
  'mooring-reap': {
    lower:'lunge', contour:lunge, chest:[78,86], lean:0.43, head:[14,14],
    near:[[64,78],[64,94],[71,91]], far:[[86,84],[94,91],[95,107]],
    braid:[[72,57],[66,61],[57,67],[49,71],[39,75],[33,79]], hem:[68,112,-0.54],
    feet:[[24,143],[102,143]], orientation:'full-weight-mooring-reap',
  },
};

function paint(name, spec) {
  const body=plane(), braid=plane(), hem=plane(), weapon=plane();
  if (spec.lower === 'kneeling') paintKneelingLower(body);
  else {
    transfer(body,source[spec.lower],spec.contour,[0,0],[gold,olive,trim,metal,pale],lowerMasks[spec.lower]);
  }
  if (spec.chest[1]<=71) paintWaist(body,spec.chest,spec.hem);
  paintArm(body,spec.far,false);
  if (spec.back) paintBack(body,spec.chest,spec);
  else paintTorso(body,spec.chest,spec.lean);
  paintArm(body,spec.near,true);
  if (!spec.back) transfer(body,source.idle,crown,spec.head);
  paintBraid(braid,spec.braid);
  const hemRig=paintHem(hem,spec.hem,spec.hem[2]);
  const grip=spec.flipGrip ? spec.near[2] : spec.far[2];
  const support=spec.flipGrip ? spec.far[2] : spec.near[2];
  const {tip,shaft}=paintHook(weapon,grip,support);
  const composed=plane();
  const order = spec.back ? [weapon,body,braid,hem] : [braid,weapon,body,hem];
  for (const layer of order) transfer(composed,layer.albedo);
  return {
    name,
    pixels:Object.fromEntries(Object.entries({body,braid,hem,weapon,composed})
      .map(([layer,image]) => [layer,Buffer.from(image.albedo).toString('base64')])),
    rig:{
      orientation:spec.orientation,support_feet:spec.feet,support_knee:spec.knee,
      hit:spec.impact ?? tip,grip,tip,shaft,hands:[grip,support],weapon_order:'back',
      loose_layers:{braid:{anchor:spec.braid[0],tip:spec.braid.at(-1),layer:spec.back ? 'front' : 'back'},hem:hemRig},
    },
  };
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,spec]) => paint(name,spec))));
