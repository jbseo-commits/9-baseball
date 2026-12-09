import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { PixelBuf } = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const keys = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name, pixels]) => [name, Buffer.from(pixels, 'base64')]));
const cell = 160;
const ground = 144;
const ink = 0x231c25;
const bronze = 0x936a49;
const brass = 0xba8c5e;
const shine = 0xe0b47e;
const mahogany = 0x554038;
const iron = 0x47383b;
const coldIron = 0x373932;
const dullMetal = 0x756160;
const greenShade = 0x375653;
const green = 0x578375;
const reflected = 0xa6cdb9;

function surface() {
  const image = new PixelBuf(cell,cell);
  image.brush({occ:255,ztest:false});
  return image;
}

function mount([ox,oy],[dx,dy,angle]) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return {
    to([x,y]) {
      return [Math.round(ox+dx+(x-ox)*c-(y-oy)*s),Math.round(oy+dy+(x-ox)*s+(y-oy)*c)];
    },
    from(x,y) {
      return [Math.round(ox+(x-ox-dx)*c+(y-oy-dy)*s),Math.round(oy-(x-ox-dx)*s+(y-oy-dy)*c)];
    }
  };
}

function redraw(to, pixels, points, motion) {
  const stencil = surface();
  if (points) stencil.poly(points,ink);
  for (let y=0;y<ground;y++) for (let x=0;x<cell;x++) {
    const [u,v] = motion ? motion.from(x,y) : [x,y];
    if (u<0 || v<0 || u>=cell || v>=cell || (points && !stencil.has(u,v))) continue;
    const i = (v*cell+u)*4;
    if (pixels[i+3]) to.put(x,y,(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]);
  }
}

const vertical = {
  chassis: [86,90], plate: [111,74], lens: [60,53], jaw: [60,69], hub: [83,81],
  ring: [[54,26],[54,19],[67,14],[81,15],[94,18],[108,24],[119,33],[127,46],[129,59],
    [124,69],[121,80],[117,89],[105,95],[94,100],[76,99],[56,94],[48,89],[48,82],[59,78],
    [72,76],[63,65],[62,50],[61,38]],
  primary: [[16,49],[23,45],[41,35],[53,30],[59,29],[62,33],[62,60],[58,62],[48,60],[30,55]],
  mirror: [[104,64],[108,61],[119,61],[124,64],[124,76],[122,83],[116,87],[106,86],[103,82]],
  near: [[45,103],[52,98],[61,101],[60,108],[51,118],[45,131],[47,141],[40,144],[22,144],
    [23,138],[30,134],[34,125],[38,116]],
  far: [[105,102],[112,97],[120,99],[126,109],[131,120],[134,132],[142,139],[148,143],[118,144],
    [114,140],[117,133],[109,121],[104,113]],
  back: [[77,103],[87,103],[93,110],[93,122],[100,134],[98,138],[73,138],[73,132],[77,122]],
};
const lowered = {
  chassis: [84,99], plate: [126,86], lens: [64,88], jaw: [61,110], hub: [88,91],
  ring: [[43,54],[45,46],[57,41],[71,41],[84,44],[100,47],[112,53],[120,63],[124,72],
    [116,78],[117,89],[112,99],[111,107],[101,113],[90,120],[75,120],[59,117],[50,111],
    [47,103],[56,97],[61,92],[66,79],[55,66]],
  primary: [[20,96],[31,88],[45,81],[62,76],[64,75],[67,80],[66,98],[60,103],[49,103],[29,100]],
  mirror: [[114,74],[122,69],[133,72],[139,77],[138,88],[132,95],[124,99],[116,94],[113,85]],
  near: [[44,112],[54,107],[61,113],[58,121],[53,133],[52,141],[42,144],[22,144],[22,138],[29,133],[37,121]],
  far: [[105,106],[113,104],[120,106],[127,116],[133,128],[139,136],[141,143],[109,144],
    [107,139],[111,132],[108,123],[103,116]],
  back: [[75,109],[85,105],[91,112],[92,125],[96,133],[99,139],[95,142],[68,142],[66,137],[73,130]],
};

const poses = {
  'recoil': { frame:[4,2,0.045], lens:[-2,1,-0.14], mirror:[1,1,0.02], jaw:7, near:[0,0,0], far:[0,0,0],
    load:0, hinge:0, posture:'the-shutter-rebounds-toward-its-rail' },
  'reload-draw': { frame:[0,2,-0.065], lens:[-2,5,0.12], mirror:[-1,0,0.04], jaw:12, near:[-1,0,0], far:[0,0,0],
    load:1, hinge:0, posture:'the-shutter-slides-open-to-seat-the-prism' },
  'reload-latch': { frame:[-1,0,0.035], lens:[1,1,-0.04], mirror:[0,1,-0.03], jaw:4, near:[-1,0,0], far:[0,0,0],
    load:2, hinge:0, posture:'the-slide-locks-under-the-prism' },
  'retreat-cant': { frame:[6,-2,0.135], lens:[5,-2,0.05], mirror:[3,-2,0.1], jaw:4, near:[11,-7,-0.08],
    far:[4,0,0], load:2, hinge:0, posture:'front-foot-lifts-and-rear-foot-braces' },
  'retreat-set': { frame:[6,2,-0.12], lens:[6,0,-0.01], mirror:[4,0,-0.08], jaw:3, near:[12,0,0.06],
    far:[3,0,0], load:2, hinge:0, posture:'front-foot-resets-under-the-returning-frame' },
  'crown-recoil': { frame:[4,7,0.16], lens:[1,-7,0.34], mirror:[1,1,0.095], jaw:5, near:[1,0,0], far:[1,0,0],
    load:2, hinge:0, hit:[63,34], posture:'the-upper-hoop-and-prism-yaw-back' },
  'frame-recoil': { frame:[3,9,-0.085], lens:[-3,2,0.11], mirror:[6,3,-0.16], jaw:9, near:[-1,0,0],
    far:[2,0,0], load:2, hinge:0, hit:[90,87], posture:'the-reflector-and-mid-brace-twist-apart' },
  'axle-recoil': { frame:[-5,8,0.075], lens:[2,2,0.02], mirror:[2,2,0.08], jaw:4, near:[-8,0,-0.17],
    far:[3,0,0], load:2, hinge:0, hit:[54,118], posture:'the-front-leg-knee-folds-under-the-slide' },
  'stagger-rock': { frame:[5,9,-0.195], lens:[-4,2,0.26], mirror:[5,6,0.19], jaw:11, near:[-2,0,0.14],
    far:[8,-5,-0.08], load:1, hinge:0, hit:[87,103], posture:'two-optics-swing-in-opposite-directions-over-the-jack' },
  'latch-break': { frame:[4,8,0.115], lens:[-2,3,-0.1], mirror:[0,11,0.38], jaw:14, near:[-6,0,-0.08],
    far:[2,0,0], load:2, hinge:1, hit:[111,83], posture:'the-rear-mirror-hinge-shears-and-the-bracket-hangs' },
  'broken-rest': { frame:[1,4,0.07], lens:[-1,3,0.04], mirror:[1,8,0.30], jaw:10, near:[-2,0,0],
    far:[2,0,0], load:2, hinge:1, posture:'the-mirror-remains-hanging-on-the-bottom-hinge' },
};

function line(image,a,b,color,width) {
  image.line(...a,...b,color,width);
}

function gear(image,[x,y],radius=4) {
  image.ellipse(x,y,radius,radius,ink);
  image.ellipse(x-1,y-1,radius-1,radius-1,mahogany);
  image.line(x-radius+1,y-2,x+radius-2,y-2,bronze,2);
  image.put(x-2,y-2,shine);
}

function leg(body, pixels, contour, foot, pose, hip, knee, dim=false) {
  const step = mount(foot,pose);
  const bend = step.to(knee);
  line(body,hip,bend,ink,dim?9:13);
  line(body,hip,bend,dim?coldIron:iron,dim?5:8);
  line(body,[hip[0]-1,hip[1]-1],[bend[0]-1,bend[1]-2],dim?mahogany:bronze,2);
  redraw(body,pixels,contour,step);
  if (!dim) gear(body,bend,4);
}

function lens(weapon,pixels,shape,frame,pose,low) {
  const center = frame.to(shape.lens);
  const spun = mount(shape.lens,[center[0]-shape.lens[0]+pose.lens[0],center[1]-shape.lens[1]+pose.lens[1],
    0.65*pose.frame[2]+pose.lens[2]]);
  const grip = spun.to(shape.lens);
  const right = spun.to([shape.lens[0]+2,shape.lens[1]+10]);
  const left = spun.to(low ? [28,96] : [24,49]);
  redraw(weapon,pixels,shape.primary,spun);
  if (pose.load===0) {
    const rim = low ? [[24,96],[62,79],[64,99]] : [[20,49],[58,31],[59,60]];
    weapon.poly(rim.map(spun.to),ink);
    const aperture = low ? [[32,95],[60,84],[62,96]] : [[28,49],[56,36],[56,56]];
    weapon.poly(aperture.map(spun.to),iron);
    line(weapon,spun.to(rim[0]),spun.to(rim[1]),dullMetal,2);
  }
  line(weapon,grip,right,ink,6);
  line(weapon,[grip[0]-1,grip[1]],[right[0]-1,right[1]-1],mahogany,4);
  gear(weapon,grip);
  return {grip,tip:left,right};
}

function tray(weapon, g, jaw, load, low) {
  const [x,y] = g;
  const a = [x-jaw-(low?7:2),Math.min(131,y+4)];
  const b = [x+7,y-3];
  line(weapon,a,b,ink,10);
  line(weapon,[a[0]+1,a[1]-1],[b[0]-1,b[1]-1],mahogany,6);
  line(weapon,[a[0]+2,a[1]-3],[b[0]-1,b[1]-3],bronze,2);
  gear(weapon,[a[0]+1,a[1]],3);
  if (load===1) {
    weapon.poly([[a[0]-2,a[1]-2],[b[0]-5,b[1]-4],[b[0]-4,b[1]+1]],greenShade);
    line(weapon,[a[0],a[1]-3],[b[0]-5,b[1]-4],green,2);
    weapon.put(b[0]-6,b[1]-4,reflected);
  }
}

function reflector(image,pixels,shape,frame,pose) {
  const center = frame.to(shape.plate);
  const turn = mount(shape.plate,[center[0]-shape.plate[0]+pose.mirror[0],center[1]-shape.plate[1]+pose.mirror[1],
    pose.mirror[2]+0.65*pose.frame[2]]);
  const grip = turn.to(shape.plate);
  redraw(image,pixels,shape.mirror,turn);
  if (pose.hinge) {
    const fault = [[-5,-5],[-1,-2],[0,2],[4,4]].map(([x,y])=>[grip[0]+x,grip[1]+y]);
    for (let i=1;i<fault.length;i++) line(image,fault[i-1],fault[i],ink,2);
    image.put(fault[1][0]-1,fault[1][1]+1,reflected);
  }
  return {grip,tip:turn.to([shape.plate[0]+2,shape.plate[1]-3]),kind:'reflector',layer:'front'};
}

function compose(name, pose, phase) {
  const low = phase===2, shape = low?lowered:vertical, pixels = keys[low?'lowered':'upright'];
  const body = surface(), weapon = surface(), offhand = surface(), composed = surface();
  const frame = mount(shape.chassis,pose.frame);
  const hub = frame.to(shape.hub);
  const deck = frame.to(shape.chassis);
  const back = frame.to([81,low?113:102]);
  const rearHip = frame.to([106,low?110:103]);
  leg(body,pixels,shape.back,[84,136],[0,0,0],back,[83,114],true);
  redraw(body,pixels,shape.ring,frame);
  line(body,deck,rearHip,ink,10);
  line(body,[deck[0],deck[1]-1],[rearHip[0],rearHip[1]-1],iron,5);
  leg(body,pixels,shape.far,[124,142],pose.far,rearHip,[119,low?121:116]);
  leg(body,pixels,shape.near,[37,142],pose.near,frame.to([63,low?112:100]),[50,low?121:111]);
  line(body,[hub[0]-12,hub[1]],[deck[0]+14,deck[1]+2],ink,12);
  line(body,[hub[0]-12,hub[1]-1],[deck[0]+14,deck[1]],mahogany,7);
  line(body,[hub[0]-11,hub[1]-3],[deck[0]+13,deck[1]-2],bronze,2);
  gear(body,deck,5);

  const optics = lens(weapon,pixels,shape,frame,pose,low);
  const feeder = frame.to(shape.jaw);
  line(body,hub,optics.grip,ink,7);
  line(body,[hub[0]-2,hub[1]-1],[optics.grip[0]-1,optics.grip[1]-1],mahogany,4);
  gear(body,optics.grip);
  line(weapon,optics.right,feeder,ink,6);
  tray(weapon,feeder,pose.jaw,pose.load,low);
  const rear = reflector(offhand,pixels,shape,frame,pose);
  const spine = frame.to([110,low?95:80]);
  const latch = [rear.grip[0]+(pose.hinge?1:0),rear.grip[1]+(pose.hinge?6:0)];
  line(body,spine,latch,ink,8);
  line(body,[spine[0]-1,spine[1]-2],latch,mahogany,4);
  gear(body,latch);
  if (pose.hinge) line(body,latch,rear.grip,mahogany,3);
  for (const layer of [body,weapon,offhand]) redraw(composed,layer.albedo);
  const hit = pose.hit ? frame.to([pose.hit[0],pose.hit[1]+(low&&pose.hit[1]<75?26:0)]) : undefined;
  return {name,pixels:Object.fromEntries(Object.entries({body,weapon,offhand,composed})
    .map(([id,image])=>[id,Buffer.from(image.albedo).toString('base64')])),rig:{phase,hit,offhand:rear,
    grip:optics.grip,tip:optics.tip,orientation:pose.posture,weapon_order:'front',loose_layers:{}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,pose])=>
  [compose(name,pose,1),compose(`phase2-${name}`,pose,2)])));
