import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { PixelBuf } = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const sources = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0,'utf8')))
  .map(([label,pixels])=>[label,Buffer.from(pixels,'base64')]));
const size=160, ground=144;
const ink=0x211a23, blackIron=0x2a2028, wool=0x3f3036, seam=0x4b3a3e, edge=0x645055;
const oak=0x584137, copper=0x926e59, brass=0xb89679, glint=0xe5b98b, ash=0xb19f98;
const scarlet=0x552e33, red=0x763f43, lightRed=0x9d5858;

function plane() {
  const image=new PixelBuf(size,size);
  image.brush({occ:255,ztest:false});
  return image;
}

function pair([x,y],[dx,dy,angle]) {
  const co=Math.cos(angle),si=Math.sin(angle);
  return {
    at([u,v]){
      return [Math.round(x+dx+(u-x)*co-(v-y)*si),Math.round(y+dy+(u-x)*si+(v-y)*co)];
    },
    from(u,v){
      return [Math.round(x+(u-x-dx)*co+(v-y-dy)*si),Math.round(y-(u-x-dx)*si+(v-y-dy)*co)];
    },
  };
}

function transfer(target,source,contour,motion,exclude) {
  const shape=plane();
  if (contour) shape.poly(contour,ink);
  const covered=exclude?plane():null;
  covered?.poly(exclude,ink);
  for (let y=0;y<ground;y++) for (let x=0;x<size;x++) {
    const [u,v]=motion?motion.from(x,y):[x,y];
    if (u<0||u>=size||v<0||v>=size||(contour&&!shape.has(u,v))||covered?.has(u,v)) continue;
    const i=(v*size+u)*4;
    if (source[i+3]) target.put(x,y,(source[i]<<16)|(source[i+1]<<8)|source[i+2]);
  }
}

const vertical={
  pivot:[83,107],head:[82,65],arm:[86,87],grip:[77,95],rackAt:[101,80],clothAt:[109,108],
  torso:[[70,64],[79,56],[91,57],[104,63],[112,73],[114,87],[110,96],[116,110],
    [120,124],[111,137],[97,140],[86,137],[72,129],[63,124],[56,124],[56,114],[57,99],[56,83],[63,69]],
  face:[[74,63],[76,48],[81,43],[89,46],[92,54],[91,64],[88,75],[80,78],[75,74]],
  sleeve:[[56,74],[63,69],[73,73],[83,80],[89,88],[87,98],[81,100],[73,97],
    [62,96],[55,90],[53,81]],
  front:[[54,115],[64,111],[72,116],[75,129],[71,138],[66,143],[55,144],[54,140],[59,135],[56,127]],
  rear:[[86,117],[101,113],[109,122],[111,131],[109,140],[105,144],[94,144],[92,140],[92,132],[88,125]],
  rack:[[89,26],[96,15],[102,14],[105,16],[108,11],[112,11],[114,16],[114,20],[119,23],[120,30],
    [116,37],[119,45],[120,60],[121,71],[120,81],[121,94],[115,99],[107,99],[100,94],
    [101,81],[96,74],[97,62],[93,54],[94,42],[90,36]],
};
const horizontal={
  pivot:[84,115],head:[56,82],arm:[74,98],grip:[68,107],rackAt:[94,88],clothAt:[106,105],
  torso:[[46,76],[53,68],[68,62],[79,66],[90,71],[97,81],[100,94],[105,101],[106,113],
    [113,123],[114,135],[104,138],[95,143],[78,140],[68,134],[58,128],[45,130],[42,114],[40,103],[43,91]],
  face:[[43,78],[46,71],[51,65],[61,64],[70,69],[70,79],[68,86],[65,93],[57,94],[49,90],[45,85]],
  sleeve:[[53,94],[61,90],[71,91],[79,96],[84,102],[82,110],[74,115],[65,112],[55,111],[46,107],[47,99]],
  front:[[42,117],[51,117],[59,120],[65,129],[64,137],[60,144],[43,144],[40,141],[44,136],[43,128]],
  rear:[[84,121],[93,117],[107,118],[112,130],[122,134],[130,141],[125,144],[97,144],[89,138],[87,131]],
  rack:[[73,72],[83,65],[91,65],[97,69],[103,63],[114,65],[118,69],[124,65],[132,65],[138,71],
    [143,72],[145,80],[144,90],[147,98],[144,100],[131,101],[122,96],[110,97],[102,93],[95,96],
    [87,90],[82,92],[76,87]],
};

const poses={
  'recoil':{body:[3,2,0.07],head:[0,-2,0.07],arm:[-3,-8,-0.17],back:[1,0,0.10],tilt:0.19,
    step:[0,0,0],heel:[0,0,0],trail:-3,cue:'the-wick-hand-recoils-under-the-carried-rack'},
  'reload-draw':{body:[-2,3,-0.055],head:[-3,1,-0.07],arm:[-6,-5,0.11],back:[-2,1,-0.07],tilt:0.37,
    step:[0,0,0],heel:[0,0,0],trail:2,cue:'wick-hook-rises-to-the-near-cage'},
  'reload-latch':{body:[2,1,0.04],head:[-1,1,0.065],arm:[-1,-3,-0.18],back:[1,0,0.03],tilt:0.12,
    step:[-1,0,0],heel:[0,0,0],trail:1,cue:'the-wick-comes-back-to-the-loading-line'},
  'retreat-cant':{body:[6,-4,0.11],head:[2,-1,0.1],arm:[3,1,-0.09],back:[1,-3,0.11],tilt:0.18,
    step:[9,-8,-0.12],heel:[4,0,0],trail:-6,cue:'front-step-lifts-from-under-the-cape'},
  'retreat-set':{body:[7,0,-0.04],head:[-1,1,-0.035],arm:[3,-2,-0.02],back:[3,-1,-0.04],tilt:0.09,
    step:[10,0,0.1],heel:[5,0,0],trail:4,cue:'rear-foot-braces-the-frame-at-the-new-distance'},
  'crown-recoil':{body:[5,4,0.11],head:[6,-5,0.24],arm:[2,2,0.11],back:[3,-1,0.2],tilt:0.26,
    step:[0,0,0],heel:[2,0,0],trail:-6,hit:[80,62],cue:'the-cowl-rolls-away-first-and-the-frame-follows'},
  'frame-recoil':{body:[3,9,-0.12],head:[-4,1,-0.14],arm:[-9,4,0.21],back:[4,4,0.105],tilt:-0.09,
    step:[-2,0,0],heel:[2,0,0],trail:5,hit:[83,89],cue:'the-pinched-chest-takes-the-rack-off-level'},
  'axle-recoil':{body:[-3,10,0.09],head:[0,1,-0.14],arm:[-1,-2,-0.09],back:[4,2,0.06],tilt:0.25,
    step:[-9,0,-0.14],heel:[2,0,0],trail:4,hit:[62,126],cue:'the-front-knee-folds-and-the-supporting-heel-spreads'},
  'stagger-rock':{body:[5,8,-0.19],head:[5,-2,-0.14],arm:[-8,5,0.23],back:[6,3,0.24],tilt:-0.04,
    step:[-3,0,0.1],heel:[4,-4,0.06],trail:-7,hit:[83,110],cue:'the-lantern-frame-sways-over-one-planted-heel'},
  'latch-break':{body:[3,9,0.10],head:[-3,1,0.075],arm:[-7,5,0.20],back:[4,4,0.36],tilt:-0.07,
    step:[-3,0,-0.055],heel:[4,0,0],trail:6,hit:[101,77],break:true,cue:'the-frame-crossbar-splits-at-one-bolt'},
  'broken-rest':{body:[1,5,0.06],head:[-2,1,0.045],arm:[-4,4,0.11],back:[3,3,0.28],tilt:-0.03,
    step:[-1,0,0],heel:[2,0,0],trail:4,break:true,cue:'the-split-bar-remains-lowered'},
};

function line(image,a,b,color,width) { image.line(...a,...b,color,width); }

function bar(image,a,b,w) {
  line(image,a,b,ink,w);
  line(image,a,b,oak,w-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],copper,2);
}

function hem(pixels,body,anchor,drag) {
  const [x,y]=anchor;
  const bend=[x+7,y+8],end=[x+8+drag,y+21];
  pixels.poly([anchor,[x+3,y-1],[x+8,y+3],[x+9,y+8],[end[0]+2,end[1]-4],[end[0],end[1]],
    [end[0]-3,end[1]-5],[bend[0]-3,bend[1]],[x+2,y+4]],ink);
  line(pixels,anchor,bend,scarlet,4);
  line(pixels,bend,end,red,3);
  line(pixels,[x+1,y+1],[bend[0]-1,bend[1]-1],lightRed,1);
  line(body,[x-6,y-4],anchor,oak,5);
  return {anchor,tip:end,layer:'back'};
}

function wick(weapon,grip,tilt,low) {
  const step=[Math.round(49*Math.cos(tilt)),Math.round(49*Math.sin(tilt))];
  const tip=[grip[0]-step[0],grip[1]-step[1]];
  const butt=[grip[0]+9,grip[1]+Math.round(step[1]/4)];
  bar(weapon,tip,butt,4);
  const brighten=(t)=>[Math.round(tip[0]+(grip[0]-tip[0])*t),Math.round(tip[1]+(grip[1]-tip[1])*t)-1];
  line(weapon,brighten(0.19),brighten(0.45),brass,1);
  weapon.ellipse(tip[0],tip[1],low?2:3,2,oak);
  line(weapon,tip,[tip[0]+2,tip[1]],copper,2);
  weapon.put(tip[0]-1,tip[1]-1,ash);
  return {grip,tip,kind:'wick-lance',layer:'front'};
}

function compose(name,pose,phase) {
  const low=phase===2,shape=low?horizontal:vertical,image=sources[low?'horizontal':'vertical'];
  const body=plane(),weapon=plane(),lance=plane(),fabric=plane(),final=plane();
  const shapeMotion=pair(shape.pivot,pose.body);
  const hood=shapeMotion.at(shape.head);
  const elbow=shapeMotion.at(shape.arm);
  const cuff=pair(shape.arm,[elbow[0]+pose.arm[0]-shape.arm[0],elbow[1]+pose.arm[1]-shape.arm[1],pose.arm[2]+pose.body[2]]);
  const grip=cuff.at(shape.grip);
  const oldWick=low?[[38,91],[93,115],[91,120],[38,96]]:[[46,71],[96,102],[94,109],[46,77]];
  body.poly([[56,101],[62,82],[91,76],[105,95],[114,123],[104,142],[72,141],[56,132]].map(shapeMotion.at),ink);
  body.poly([[58,102],[64,86],[88,80],[102,96],[111,122],[101,139],[73,138],[59,130]].map(shapeMotion.at),wool);
  for (const a of [0,6,12]) line(body,shapeMotion.at([90+a,96]),shapeMotion.at([96+a,130]),seam,3);
  transfer(body,image,shape.torso,shapeMotion,oldWick);
  transfer(body,image,shape.front,pair([59,138],pose.step));
  transfer(body,image,shape.rear,pair([100,138],pose.heel));
  transfer(body,image,shape.face,pair(shape.head,[hood[0]+pose.head[0]-shape.head[0],hood[1]+pose.head[1]-shape.head[1],pose.head[2]+pose.body[2]]));
  transfer(body,image,shape.sleeve,cuff,oldWick);
  body.ellipse(...grip,3,3,wool);
  body.put(grip[0]-1,grip[1]-1,edge);
  const rackBase=shapeMotion.at(shape.rackAt);
  const rig=pair(shape.rackAt,[rackBase[0]+pose.back[0]-shape.rackAt[0],rackBase[1]+pose.back[1]-shape.rackAt[1],
    pose.back[2]+pose.body[2]*0.45]);
  const rackGrip=rig.at(shape.rackAt);
  const rackTip=rig.at(low?[130,80]:[110,30]);
  transfer(weapon,image,shape.rack,rig);
  bar(weapon,rackGrip,rig.at(low?[103,86]:[109,83]),5);
  bar(body,shapeMotion.at([95,94]),rackGrip,9);
  if (pose.break) {
    const split=rig.at(low?[123,82]:[109,66]);
    line(weapon,[split[0]-5,split[1]-6],split,ink,2);
    line(weapon,split,[split[0]-2,split[1]+5],ink,2);
    line(weapon,[split[0]-4,split[1]-2],[split[0]-2,split[1]],glint,1);
  }
  const cloth=hem(fabric,body,shapeMotion.at(shape.clothAt),pose.trail);
  const offhand=wick(lance,grip,pose.tilt+(low?0.2:0.43),low);
  for (const layer of [body,weapon,fabric,lance]) for (let y=ground;y<size;y++) for (let x=0;x<size;x++) layer.erase(x,y);
  for (const layer of [fabric,weapon,body,lance]) transfer(final,layer.albedo);
  const hit=pose.hit?shapeMotion.at([pose.hit[0]-(low?11:0),pose.hit[1]+(low&&pose.hit[1]<80?18:0)]):undefined;
  return {name,pixels:Object.fromEntries(Object.entries({body,weapon,offhand:lance,banner:fabric,composed:final})
    .map(([key,image])=>[key,Buffer.from(image.albedo).toString('base64')])),rig:{phase,hit,offhand,orientation:pose.cue,
    grip:rackGrip,tip:rackTip,weapon_order:'back',loose_layers:{banner:cloth}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,pose])=>
 [compose(name,pose,1),compose(`phase2-${name}`,pose,2)])));
