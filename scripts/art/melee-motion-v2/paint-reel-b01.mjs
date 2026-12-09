import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {PixelBuf} = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const source = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0,'utf8')))
  .map(([name,rgba])=>[name,Buffer.from(rgba,'base64')]));
const size=160;
const ink=0x231c25,dark=0x322329,steel=0x514954,plate=0x57574a,olive=0x45463a,metal=0x87716d;
const brown=0x694d3a,brass=0x936a49,bronze=0xba8c5e,light=0xe0b47e,linen=0xd9c5a6;

function plane() {
  const p=new PixelBuf(size,size);
  p.brush({occ:255,ztest:false});
  return p;
}

function stamp(to,image,contour,pivot=[0,0],offset=[0,0],angle=0,axis=[1,0],scale=1) {
  const mask=plane();
  if (contour) mask.poly(contour,ink);
  const c=Math.cos(angle),s=Math.sin(angle);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const ax=x-pivot[0]-offset[0],ay=y-pivot[1]-offset[1];
    const tx=c*ax+s*ay,ty=-s*ax+c*ay;
    const resize=(tx*axis[0]+ty*axis[1])*(1/scale-1);
    const u=Math.round(pivot[0]+tx+resize*axis[0]),v=Math.round(pivot[1]+ty+resize*axis[1]);
    if(u<0 || v<0 || u>=size || v>=size || (contour && !mask.has(u,v)))continue;
    const j=(v*size+u)*4;
    if(image[j+3]) to.put(x,y,(image[j]<<16)|(image[j+1]<<8)|image[j+2]);
  }
}

const upright={
  far:[[31,78],[37,62],[48,49],[59,44],[70,41],[82,42],[95,48],[103,60],[107,76],[105,96],
    [95,108],[81,113],[64,110],[54,105],[47,97],[45,89],[34,89]],
  near:[[83,71],[88,56],[99,43],[112,38],[123,38],[136,40],[143,49],[146,63],[145,80],
    [143,94],[139,108],[132,116],[118,119],[101,116],[91,110],[86,100],[83,89]],
  mounts:[[65,78],[114,80]],
};
const horizontal={
  far:[[38,94],[44,88],[55,85],[71,85],[84,88],[89,95],[89,106],[85,115],[76,119],[59,117],[49,112],[43,103]],
  near:[[81,96],[88,88],[104,88],[112,87],[126,85],[137,87],[143,92],[145,104],[144,111],[139,119],
    [130,123],[115,121],[106,116],[97,119],[89,114],[85,107]],
  mounts:[[66,100],[117,101]],
};

const legPlates={
  front:{
    upper:{base:[61,114],end:[50,124],contour:[[59,110],[66,110],[69,114],[63,122],
      [54,126],[46,129],[43,125],[48,120],[53,115]]},
    lower:{base:[50,124],end:[33,141],contour:[[47,121],[54,124],[54,130],[43,137],
      [41,141],[41,143],[24,143],[24,140],[30,135],[36,129],[41,126]]},
  },
  rear:{
    upper:{base:[115,114],end:[110,127],contour:[[108,112],[118,111],[123,115],[122,121],
      [118,126],[115,131],[105,130],[102,126],[105,120]]},
    lower:{base:[110,127],end:[106,141],contour:[[104,125],[115,125],[117,131],[116,135],
      [119,140],[115,143],[97,143],[95,139],[99,133],[99,129]]},
  },
};

function plateSpan(body,patch,destination,end) {
  const move=([x,y])=>[destination[0]-x,destination[1]-y];
  const angle=([x,y],[u,v])=>Math.atan2(v-y,u-x);
  const length=([x,y],[u,v])=>Math.hypot(u-x,v-y);
  const align=angle(patch.base,patch.end);
  stamp(body,source.upright,patch.contour,patch.base,move(patch.base),
    angle(destination,end)-align,[Math.cos(align),Math.sin(align)],
    length(destination,end)/length(patch.base,patch.end));
}

function limb(body,hip,knee,foot,faint,armored) {
  const outer=faint?dark:ink;
  const shell=faint?0x433b43:plate;
  body.line(...hip,...knee,outer,faint?12:16);
  body.line(...hip,...knee,shell,faint?9:13);
  body.line(hip[0]-3,hip[1]-2,knee[0]-2,knee[1]-3,faint?brown:steel,5);
  body.line(hip[0]-3,hip[1]-3,knee[0]-2,knee[1]-3,faint?brass:metal,2);
  body.ellipse(...hip,7,6,outer);
  body.ellipse(hip[0]-1,hip[1]-1,5,4,faint?brown:olive);
  body.put(hip[0]-2,hip[1]-2,bronze);
  body.ellipse(...knee,7,6,outer);
  body.ellipse(knee[0]-1,knee[1]-1,5,4,shell);
  body.line(knee[0]-4,knee[1]-2,knee[0]+3,knee[1]-3,faint?brown:brass,2);
  body.line(...knee,...foot,outer,faint?10:12);
  body.line(...knee,...foot,shell,faint?7:8);
  body.line(knee[0]-2,knee[1]+2,foot[0]-3,foot[1]-2,faint?brown:metal,3);
  const [x,y]=foot;
  body.poly([[x-9,y],[x-7,y-5],[x-3,y-7],[x+3,y-7],[x+7,y-3],[x+9,y+1],[x-10,y+1]],outer);
  body.poly([[x-8,y],[x-6,y-4],[x-2,y-6],[x+3,y-6],[x+6,y-2],[x+7,y],[x-7,y]],shell);
  body.line(x-5,y-4,x+3,y-4,faint?brass:bronze,2);
  body.put(x-4,y-5,faint?bronze:light);
  if (armored) {
    plateSpan(body,armored.upper,hip,knee);
    plateSpan(body,armored.lower,knee,foot);
  }
}

function drawCradle(body,y,pull,broken) {
  body.poly([[39+pull,y-5],[69,y-9],[91,y-12],[124,y-12],[137,y-2],[145,y+7],[133,y+13],[104,y+15],
    [79,y+16],[53,y+13],[39+pull,y+9]],ink);
  body.poly([[42+pull,y-3],[69,y-7],[91,y-10],[123,y-10],[135,y-1],[141,y+7],[132,y+11],[104,y+13],
    [79,y+14],[54,y+11],[42+pull,y+8]],olive);
  body.poly([[43+pull,y],[61,y-2],[88,y-5],[117,y-6],[132,y-1],[132,y+5],[101,y+7],[70,y+8],[46+pull,y+6]],brown);
  body.line(45+pull,y,122,y-4,brass,3);
  body.line(47+pull,y-1,120,y-5,bronze,1);
  body.line(51,y+7,130,y+6,dark,4);
  for (const x of [51,69,93,115,129]) {
    body.ellipse(x,y+3,2,2,ink);
    body.put(x-1,y+2,light);
  }
  if (broken) {
    body.poly([[68,y-5],[77,y-4],[87,y+1],[85,y+7],[89,y+11],[84,y+17],[76,y+16],[71,y+12],[69,y+5]],ink);
    body.poly([[70,y-4],[76,y-3],[84,y+2],[83,y+7],[87,y+11],[83,y+15],[76,y+14],[72,y+11],[71,y+4]],steel);
    body.line(72,y-1,83,y+4,metal,2);
    body.line(75,y+11,82,y+13,bronze,2);
  }
}

function socket(weapon,x,y,tilt,hasHook) {
  const sign=tilt < 0 ? -1 : 1;
  const front=[x-26,y+tilt], back=[x+8,y];
  const [u,v]=front;
  weapon.poly([[u-3,v-6],[u+13,v-8],[back[0],y-5],[back[0]+1,y+4],
    [u+14,v+6],[u+2,v+7],[u-4,v+4]],ink);
  weapon.poly([[u-2,v-5],[u+12,v-6],[back[0],y-4],[back[0]-1,y+3],
    [u+13,v+5],[u+1,v+5],[u-3,v+3]],steel);
  weapon.line(u+1,v-5,u+12,v-5,metal,2);
  weapon.line(u+13,v-4,back[0]-2,y-3,brass,3);
  weapon.line(u+13,v-5,back[0]-3,y-4,bronze);
  weapon.line(u+14,v+3,back[0]-3,y+1,dark,3);
  weapon.poly([[u-2,v-4],[u+5,v-4],[u+6,v+2],[u+3,v+4],[u-2,v+3]],metal);
  weapon.poly([[u-1,v-3],[u+4,v-3],[u+4,v+2],[u+1,v+3],[u-1,v+2]],dark);
  weapon.line(u+8,v-5,u+8,v+4,ink,2);
  weapon.put(u+7,v-5,bronze);
  if (hasHook) {
    const bend=front[1]+sign;
    const center=front[0]-13;
    weapon.line(front[0]-2,bend,center+3,bend-4,ink,6);
    weapon.line(front[0]-2,bend-1,center+3,bend-5,bronze,3);
    weapon.line(front[0]-5,bend-2,center+3,bend-6,light);
    const hook=(points,shade)=>weapon.poly(points.map(([x,y])=>[center+x,bend+y]),shade);
    hook([[6,-5],[3,-7],[-2,-7],[-6,-4],[-7,0],[-5,4],[-1,6],[4,5],[5,2],
      [2,1],[0,3],[-2,2],[-3,0],[-2,-3],[1,-4],[4,-2]],ink);
    hook([[4,-5],[1,-6],[-2,-6],[-5,-3],[-6,0],[-4,4],[-1,5],[3,4],
      [4,2],[1,3],[-1,3],[-3,1],[-3,-1],[-1,-4],[1,-5],[3,-4]],linen);
    weapon.line(center-5,bend-2,center-2,bend-5,light,2);
    weapon.put(center-1,bend-5,0xefe1c2);
    return [center-5,bend-1];
  }
  return front;
}

function drawLauncher(weapon,grip,high,low,ready) {
  const [x,y]=grip;
  const base=Math.min(y+15,137);
  weapon.line(x,y-10,x,base,ink,12);
  weapon.line(x-1,y-10,x-1,base,brown,9);
  weapon.line(x-4,y-7,x-4,y+13,brass,2);
  const tip=socket(weapon,x-1,y-10,high,ready[0]);
  socket(weapon,x-1,y+10,Math.min(low,126-y),ready[1]);
  return tip;
}

function guideCord(cord,[x,y],sag) {
  const route=[[x,y],[x-5,y+3],[x-6,y+8],[x-3+sag,y+12],[x+2+sag,y+13]];
  for(let i=1;i<route.length;i++) {
    const a=route[i-1],b=route[i];
    cord.line(...a,...b,ink,3);
    cord.line(...a,...b,brass);
    cord.put(a[0]-1,a[1],bronze);
  }
  cord.put(...route.at(-1),0xc2ae96);
  return {anchor:route[0],tip:route.at(-1),layer:'front'};
}

const poses={
  'returned-hook':{turn:[-0.13,0.06],shift:[[0,-5],[1,2]],base:117,draw:[55,90],raise:-6,lower:3,ready:[false,true],bend:0,
    front:[35,143],rear:[118,143],orientation:'return-coil-checks-the-spindle'},
  'rewind-long':{turn:[0.10,-0.07],shift:[[4,-3],[0,0]],base:116,draw:[55,91],raise:-3,lower:-4,ready:[true,false],bend:2,
    front:[40,143],rear:[115,143],orientation:'long-cord-reseats-in-its-guide'},
  'rewind-short':{turn:[0.04,0.08],shift:[[1,1],[-3,-3]],base:116,draw:[57,92],raise:0,lower:3,ready:[true,true],bend:-1,
    front:[41,143],rear:[114,143],orientation:'short-cord-latch-closes'},
  'back-lift':{turn:[-0.08,0.13],shift:[[8,-3],[3,-2]],base:114,draw:[63,88],raise:3,lower:5,ready:[true,true],bend:-3,
    front:[45,135],rear:[124,143],orientation:'front-leg-lifts-as-rear-legs-reverse'},
  'back-plant':{turn:[0.075,-0.04],shift:[[6,1],[5,0]],base:116,draw:[63,93],raise:-3,lower:0,ready:[true,true],bend:0,
    front:[53,143],rear:[120,143],orientation:'claws-reset-under-the-wound-reels'},
  'reel-head-recoil':{turn:[-0.21,0.08],shift:[[4,-6],[0,1]],base:117,draw:[55,94],raise:-8,lower:3,ready:[true,true],bend:1,
    front:[39,143],rear:[116,143],hit:[69,53],orientation:'upper-reel-yaws-around-its-axle'},
  'carriage-compress':{turn:[0.12,-0.15],shift:[[2,6],[-3,7]],base:121,draw:[53,98],raise:1,lower:2,ready:[true,true],bend:2,
    front:[38,143],rear:[116,143],hit:[93,92],orientation:'center-beam-compresses-between-reels'},
  'claw-buckle':{turn:[-0.08,-0.06],shift:[[-3,8],[0,1]],base:119,draw:[52,98],raise:2,lower:7,ready:[true,true],bend:1,
    front:[29,143],rear:[117,143],hit:[46,128],low:true,orientation:'front-claw-buckles-under-the-reel'},
  'uneven-wind':{turn:[-0.17,0.17],shift:[[3,9],[5,5]],base:122,draw:[55,99],raise:5,lower:-3,ready:[true,false],bend:3,
    front:[34,143],rear:[123,141],hit:[92,117],low:true,orientation:'reels-lean-apart-as-the-chassis-staggers'},
  'guide-break':{turn:[0.19,-0.13],shift:[[-3,9],[4,5]],base:122,draw:[53,103],raise:-7,lower:8,ready:[false,true],bend:5,
    front:[38,143],rear:[122,143],hit:[77,112],broken:true,orientation:'winding-guide-shears-and-hangs-from-its-bracket'},
  'broken-rest':{turn:[0.12,-0.08],shift:[[0,5],[3,4]],base:119,draw:[55,100],raise:-3,lower:5,ready:[false,true],bend:4,
    front:[38,143],rear:[120,143],broken:true,orientation:'displaced-guide-stays-open-at-rest'},
};

function compose(name,p,phase) {
  const laid=phase===2,shape=laid?horizontal:upright,ref=laid?source.laid:source.upright;
  const body=plane(),weapon=plane(),cord=plane(),composed=plane();
  const b=p.base+(laid?1:0);
  const front=p.front,rear=p.rear;
  limb(body,[59,b-5],[53,b+8],[51,141],true);
  limb(body,[123,b-5],[135,b+5],[139,140],true);
  drawCradle(body,b,p.shift[0][0],p.broken);
  stamp(body,ref,shape.far,shape.mounts[0],p.shift[0],p.turn[0]);
  stamp(body,ref,shape.near,shape.mounts[1],p.shift[1],p.turn[1]);
  limb(body,[58,b-5],p.low ? [45,b+13] : [48,b+7],front,false,legPlates.front);
  limb(body,[110+p.shift[1][0],b-7],[109+p.shift[1][0],b+9],rear,false,legPlates.rear);
  for (let y=144;y<size;y++) for (let x=0;x<size;x++) body.erase(x,y);
  const grip=[p.draw[0],p.draw[1]+(laid?21:0)];
  body.line(61,b-1,...grip,ink,11);
  body.line(61,b-1,...grip,brown,6);
  body.ellipse(...grip,4,4,brass);
  body.put(grip[0]-1,grip[1]-1,light);
  const tip=drawLauncher(weapon,grip,p.raise,p.lower,p.ready);
  const rope=guideCord(cord,[grip[0]+5,grip[1]+2],p.bend);
  for (const layer of [body,cord,weapon]) stamp(composed,layer.albedo);
  const hit=p.hit ? [p.hit[0],p.hit[1]+(laid && p.hit[1]<100 ? 26 : 0)] : undefined;
  const feet=[[front[0],front[1]],[rear[0],rear[1]]].filter(([,y])=>y>=142);
  return {name,pixels:Object.fromEntries(Object.entries({body,weapon,tether:cord,composed})
    .map(([part,buf])=>[part,Buffer.from(buf.albedo).toString('base64')])),
  rig:{phase,orientation:p.orientation,grip,tip,hit,support_feet:feet,weapon_order:'front',loose_layers:{tether:rope}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,spec])=>
  [compose(name,spec,1),compose(`phase2-${name}`,spec,2)])));
