import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { PixelBuf } = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const reference = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name, data]) => [name, Buffer.from(data, 'base64')]));
const size = 160;
const ground = 144;
const ink = 0x211a23;
const seam = 0x312229;
const shadow = 0x3f3036;
const wool = 0x4b3a3e;
const edge = 0x645055;
const stone = 0x594a52;
const wood = 0x584137;
const brass = 0x926e59;
const gold = 0xb89679;
const lit = 0xe5b98b;

function plane() {
  const image = new PixelBuf(size, size);
  image.brush({ occ: 255, ztest: false });
  return image;
}

function hinge([x, y], [dx, dy, angle]) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return {
    at([u, v]) {
      return [Math.round(x + dx + cos * (u - x) - sin * (v - y)),
        Math.round(y + dy + sin * (u - x) + cos * (v - y))];
    },
    from(u, v) {
      return [Math.round(x + cos * (u - x - dx) + sin * (v - y - dy)),
        Math.round(y - sin * (u - x - dx) + cos * (v - y - dy))];
    },
  };
}

function transfer(to, pixels, contour, motion) {
  const mask = plane();
  if (contour) mask.poly(contour, ink);
  for (let y = 0; y < ground; y++) for (let x = 0; x < size; x++) {
    const [u, v] = motion ? motion.from(x, y) : [x, y];
    if (u < 0 || u >= size || v < 0 || v >= size || (contour && !mask.has(u, v))) continue;
    const i = (v * size + u) * 4;
    if (pixels[i + 3]) to.put(x, y, (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
  }
}

const upright = {
  origin: [86, 105], hood: [73, 73], hand: [86, 114], grip: [65, 93], lamp: [131, 76],
  torso: [[72,58],[91,58],[111,61],[129,65],[134,72],[133,82],[126,95],[123,113],[124,126],
    [111,133],[100,136],[86,133],[76,128],[62,128],[53,122],[54,103],[60,88],[62,72]],
  face: [[61,66],[65,57],[71,52],[83,51],[93,54],[99,63],[94,71],[90,78],[82,89],[71,91],
    [69,84],[63,78]],
  sleeve: [[106,83],[113,88],[110,100],[102,109],[96,116],[96,121],[89,126],[83,121],[82,112],
    [87,106],[93,96],[97,86]],
  knee: [[40,121],[45,108],[51,102],[62,100],[72,105],[78,118],[79,131],[81,141],[73,143],
    [73,144],[36,144],[35,139]],
  rear: [[86,123],[97,118],[110,117],[118,120],[125,130],[127,139],[122,144],[87,144],[84,138]],
  hem: [[118,100],[121,103],[123,119],[130,133],[138,140],[135,143],[123,143],[117,135],
    [112,122],[112,110]],
  fall: [131, 141],
};
const pressed = {
  origin: [88, 105], hood: [68, 87], hand: [89, 108], grip: [80, 117], lamp: [134, 88],
  torso: [[51,77],[62,65],[77,58],[90,58],[112,62],[129,66],[137,77],[138,89],[131,102],[129,116],
    [126,130],[118,140],[103,139],[104,119],[105,109],[101,103],[82,102],[70,109],[56,110],[47,105],
    [37,105],[38,100]],
  face: [[49,86],[52,75],[60,64],[75,58],[86,59],[92,63],[90,74],[83,80],[79,89],[74,104],
    [67,106],[58,100],[52,95]],
  sleeve: [[109,85],[116,90],[113,99],[107,106],[102,111],[96,115],[87,115],[83,111],[85,106],
    [94,100],[99,91]],
  knee: [[107,112],[118,109],[127,121],[130,132],[128,139],[125,144],[111,144],[107,136]],
  rear: [[110,123],[121,115],[131,120],[136,130],[140,138],[141,142],[135,144],[112,144],[108,138]],
  hem: [[125,105],[130,105],[133,118],[138,129],[144,138],[144,143],[132,143],[125,134],
    [121,124],[118,114]],
  fall: [140, 139],
};

const fan = [
  { center: [58, 78], cut: [[31,58],[39,57],[58,64],[62,69],[62,77],[56,82],[47,82],[27,77],[26,72],[29,64]] },
  { center: [54, 92], cut: [[20,91],[22,85],[27,79],[36,78],[52,79],[58,83],[57,93],[52,99],[44,101],[18,97]] },
  { center: [51, 103], cut: [[18,113],[25,106],[37,100],[51,101],[51,111],[45,117],[31,126],[22,130],[20,124]] },
];
const slats = [
  { center: [91,118], cut: [[20,115],[29,110],[70,109],[106,111],[112,115],[112,120],[104,123],[25,122],[19,120]] },
  { center: [93,128], cut: [[20,121],[26,121],[81,121],[112,122],[111,132],[102,134],[20,133],[18,130]] },
  { center: [93,138], cut: [[19,132],[30,133],[81,133],[112,132],[111,140],[105,143],[20,143],[18,140]] },
];

const poses = {
  'recoil': { body:[3,-2,0.07], hood:[1,-2,0.08], arm:[-1,-5,-0.19], knee:0, brace:0,
    plates:[-0.36,0.07,0.12], slats:[-0.06,0,0], chain:-3, hem:0.035, cue:'open-tablet-rebounds-at-the-hinge' },
  'reload-draw': { body:[-3,2,-0.055], hood:[-2,2,-0.11], arm:[-10,-6,-0.13], knee:-3, brace:0,
    plates:[-0.16,0.28,-0.14], slats:[-0.21,-0.08,0], chain:3, hem:-0.045, cue:'front-hand-grips-the-raised-slate' },
  'reload-latch': { body:[1,1,0.045], hood:[0,1,0.07], arm:[-8,-1,0.15], knee:-1, brace:0,
    plates:[-0.14,0.15,0.23], slats:[-0.11,0.035,0], chain:0, hem:0.025, cue:'three-plates-draw-back-to-the-hinge' },
  'retreat-cant': { body:[7,-3,0.12], hood:[2,-1,0.10], arm:[2,-5,0.14], knee:5, brace:4,
    plates:[0.28,0.16,-0.17], slats:[0.085,0.065,0], chain:-4, hem:0.12, cue:'front-knee-lifts-and-rear-leg-accepts-weight' },
  'retreat-set': { body:[6,0,-0.045], hood:[-1,1,-0.025], arm:[-2,0,-0.08], knee:9, brace:4,
    plates:[0.12,-0.035,-0.19], slats:[0.03,0.015,0], chain:3, hem:-0.055, cue:'both-knees-reset-behind-the-press' },
  'crown-recoil': { body:[7,1,0.12], hood:[5,-5,0.28], arm:[3,-3,-0.04], knee:1, brace:3,
    plates:[-0.34,0.12,0.26], slats:[-0.13,0.07,0], chain:-6, hem:0.11, hit:[71,67], cue:'hood-and-lantern-support-roll-back' },
  'frame-recoil': { body:[4,7,-0.105], hood:[-4,3,-0.14], arm:[-10,-2,0.31], knee:-1, brace:2,
    plates:[0.08,0.24,0.33], slats:[-0.21,0.15,0.04], chain:4, hem:-0.07, hit:[94,93], cue:'elbow-cradles-the-folding-stack' },
  'axle-recoil': { body:[-2,6,0.09], hood:[-2,2,-0.11], arm:[-3,-5,-0.16], knee:-10, brace:4,
    plates:[0.18,0.12,-0.12], slats:[0.16,0.035,0], chain:5, hem:-0.06, hit:[54,132], cue:'left-knee-buckles-under-the-hinge' },
  'stagger-rock': { body:[5,4,-0.17], hood:[5,-1,-0.18], arm:[-9,3,0.21], knee:-5, brace:4,
    plates:[-0.33,0.29,-0.25], slats:[-0.29,0.16,0.04], chain:-6, hem:0.12, hit:[86,106], cue:'opposed-slates-swing-while-the-lamp-lags' },
  'latch-break': { body:[5,7,0.095], hood:[-4,2,-0.08], arm:[-7,5,0.27], knee:-5, brace:3,
    plates:[0.36,-0.15,-0.34], slats:[-0.32,0.15,0.055], chain:6, hem:0.09, hit:[58,99], broken:true,
    cue:'the-top-hinge-fails-but-holds-the-slate' },
  'broken-rest': { body:[2,4,0.06], hood:[-2,2,-0.035], arm:[-5,4,0.15], knee:-3, brace:1,
    plates:[0.31,-0.08,-0.25], slats:[-0.24,0.12,0.035], chain:3, hem:-0.025, broken:true,
    cue:'the-damaged-plate-remains-open' },
};

function line(image, a, b, color, width) {
  image.line(...a, ...b, color, width);
}

function pin(image, [x, y]) {
  image.ellipse(x, y, 3, 3, ink);
  image.ellipse(x, y, 2, 2, brass);
  image.put(x-1, y-1, gold);
}

function backfill(body, motion, low) {
  const mid = low ? [[47,105],[57,90],[65,82],[87,78],[117,82],[124,99],[122,125],[108,137],[77,136],[57,128]]
    : [[56,97],[63,85],[77,74],[94,77],[118,88],[122,112],[119,135],[98,141],[67,133],[50,120]];
  body.poly(mid.map(motion.at), ink);
  body.poly(mid.map(([x,y]) => motion.at([x+2,y+2])), shadow);
  if (low) {
    for (const [left,right,bottom] of [[48,67,125],[60,79,132],[75,99,138]]) {
      body.poly([[left,107],[right,112],[right+5,bottom-4],[right,bottom],
        [left+11,bottom-4]].map(motion.at),wool);
      line(body,motion.at([left+4,111]),motion.at([right-2,bottom-4]),edge,2);
      line(body,motion.at([left+9,115]),motion.at([right+1,bottom-3]),seam,2);
    }
  }
  for (const shift of [0, 6, 13]) {
    const x = low ? 94+shift : 96+shift;
    line(body, motion.at([x,105]), motion.at([x+5,127]), wool, 3);
    line(body, motion.at([x,110]), motion.at([x+4,124]), edge, 1);
  }
}

function lantern(loose, body, eye, sway) {
  const [x,y] = eye;
  const pivot = [x+sway,y+13];
  line(loose, eye, pivot, ink, 3);
  line(loose, [x,y+1], [pivot[0],pivot[1]-1], brass, 1);
  for (let i = 0; i < 3; i++) loose.put(Math.round(x+sway*i/3)-1,y+i*4+1,gold);
  transfer(loose, reference.upright,
    [[124,94],[128,91],[137,91],[141,95],[141,105],[139,111],[135,117],[131,119],[128,115],[124,110]],
    hinge([131,93],[pivot[0]-131,pivot[1]-93,0.023*sway]));
  line(body, [x-8,y-4], eye, ink, 5);
  line(body, [x-8,y-5], [x,y-1], brass, 2);
  body.ellipse(x-1,y-1,3,3,wood);
  body.put(x-2,y-2,gold);
  return { anchor:eye, tip:[pivot[0]+1,pivot[1]+20], layer:'front' };
}

function tablets(weapon, bodyMotion, grip, pose, low) {
  const layout = low ? slats : fan;
  const tilt = low ? pose.slats : pose.plates;
  const image = reference[low ? 'press' : 'upright'];
  let tip;
  for (const [i, panel] of layout.entries()) {
    const mount = bodyMotion.at(panel.center);
    if (low) mount[1] = panel.center[1] + Math.max(-4, Math.min(2, mount[1]-panel.center[1]));
    const displaced = pose.broken && i === 0 ? (low ? [-5,2] : [-4,4]) : [0,0];
    const end = [mount[0]+displaced[0],mount[1]+displaced[1]];
    const turn = hinge(panel.center, [end[0]-panel.center[0],end[1]-panel.center[1],tilt[i]]);
    line(weapon, end, grip, ink, low ? 7 : 5);
    line(weapon, [end[0],end[1]-1], [grip[0],grip[1]-1], wood, 2);
    const brokenEdge = [[28,65],[34,65],[33,61],[38,60],[39,57],[58,64],[62,69],
      [62,77],[56,82],[47,82],[27,77],[26,72]];
    transfer(weapon, image, pose.broken && i === 0 && !low ? brokenEdge : panel.cut, turn);
    pin(weapon, end);
    if (pose.broken && i === 0) {
      const points = [[-12,-3],[-8,-6],[-5,-5],[-2,-8]].map(([a,b]) => [end[0]+a,end[1]+b]);
      for (let j = 1; j < points.length; j++) line(weapon, points[j-1], points[j], ink, 2);
      weapon.put(points[1][0]-1,points[1][1]-1,lit);
      if (!low) {
        line(weapon,turn.at([29,66]),turn.at([34,66]),gold,2);
        line(weapon,turn.at([34,66]),turn.at([34,62]),brass,2);
      }
    }
    if (i === 0) tip = turn.at(low ? [26,116] : [33,67]);
  }
  pin(weapon,grip);
  return tip;
}

function handsOnPress(body, motion, sleeve, pose) {
  const hands = plane();
  const near = [[39,95],[45,94],[51,98],[53,104],[49,113],[44,115],[37,112],[34,108]];
  const far = [[92,101],[97,104],[99,109],[97,113],[91,116],[85,116],[82,111],[85,106]];
  const left = motion.at([43,109]);
  transfer(hands,reference.press,near,hinge([43,109],[left[0]-43,left[1]-109+Math.round(pose.arm[1]*0.4),pose.body[2]]));
  transfer(hands,reference.press,far,sleeve);
  transfer(body,hands.albedo);
  return hands;
}

function underneathHands(weapon, hands) {
  const spans = [];
  for (let y=0;y<ground;y++) {
    let start = null;
    for (let x=0;x<=size;x++) {
      const hidden = x<size && hands.has(x,y) && weapon.has(x,y);
      if (hidden && start===null) start=x;
      if (!hidden && start!==null) {
        spans.push([y,start,x]);
        start=null;
      }
    }
  }
  return spans;
}

function compose(name, pose, phase) {
  const low = phase === 2, shape = low ? pressed : upright;
  const image = reference[low ? 'press' : 'upright'];
  const body = plane(), weapon = plane(), lanternPixels = plane(), hem = plane();
  const base = plane();
  const motion = hinge(shape.origin,pose.body);
  const head = motion.at(shape.hood);
  const wrist = motion.at(shape.hand);
  const grip = motion.at(shape.grip);
  if (low) grip[1] = Math.max(112,Math.min(121,grip[1]));

  backfill(body,motion,low);
  transfer(body,image,shape.torso,motion);
  transfer(body,image,shape.knee,hinge([low ? 116 : 57,139],[pose.knee,0,0]));
  transfer(body,image,shape.rear,hinge([118,139],[pose.brace,0,0]));
  if (low) {
    const foot = [120+pose.brace,143];
    line(body,[foot[0]-3,foot[1]-3],[foot[0]+3,foot[1]-2],wood,3);
    line(body,[foot[0]-3,foot[1]],[foot[0]+4,foot[1]],ink,1);
  }
  transfer(body,image,shape.face,hinge(shape.hood,[head[0]-shape.hood[0]+pose.hood[0],
    head[1]-shape.hood[1]+pose.hood[1],pose.hood[2]+pose.body[2]]));
  const arm = hinge(shape.hand,[wrist[0]-shape.hand[0]+pose.arm[0],
    wrist[1]-shape.hand[1]+pose.arm[1],pose.arm[2]+pose.body[2]]);
  transfer(body,image,shape.sleeve,arm);
  body.ellipse(...grip,4,4,shadow);
  body.put(grip[0]-1,grip[1]-1,edge);

  const tip = tablets(weapon,motion,grip,pose,low);
  const hands = low ? handsOnPress(body,motion,arm,pose) : null;
  const covered = low ? underneathHands(weapon,hands) : undefined;
  const lamp = motion.at(shape.lamp);
  const lampRig = lantern(lanternPixels,body,lamp,pose.chain);
  const [hemX,hemY] = shape.hem[0];
  const hemAnchor = motion.at([hemX,hemY]);
  const hemMotion = hinge([hemX,hemY],[hemAnchor[0]-hemX,hemAnchor[1]-hemY,pose.hem]);
  transfer(hem,image,shape.hem,hemMotion);
  const hemTip = hemMotion.at(shape.fall);
  hemTip[1] = Math.min(142,hemTip[1]);
  line(hem,hemAnchor,[hemAnchor[0]-1,hemAnchor[1]+4],shadow,2);
  for (const layer of [body,weapon,lanternPixels,hem]) {
    for (let y=ground;y<size;y++) for (let x=0;x<size;x++) layer.erase(x,y);
  }
  const ordered = low ? [hem,body,lanternPixels,weapon,hands] : [hem,weapon,body,lanternPixels];
  for (const layer of ordered) transfer(base,layer.albedo);
  const hit = pose.hit ? motion.at(low && pose.hit[1]<102 ? [pose.hit[0],pose.hit[1]+15] : pose.hit) : undefined;
  const parts = { body, weapon, lantern:lanternPixels, hem, composed:base };
  return {name,pixels:Object.fromEntries(Object.entries(parts).map(([key,layer]) =>
    [key,Buffer.from(layer.albedo).toString('base64')])),rig:{phase,grip,tip,hit,cue:pose.cue,
    weapon_order:low ? 'front' : 'back',weapon_occluded_spans:covered,
    loose_layers:{lantern:lampRig,hem:{anchor:hemAnchor,tip:hemTip,layer:'back'}}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name, pose]) =>
  [compose(name,pose,1),compose(`phase2-${name}`,pose,2)])));
