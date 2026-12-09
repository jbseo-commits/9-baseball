import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x211a23, soot=0x2a2028, dark=0x332730, hide=0x584137, clay=0x6b4d40;
const coat=0x3f3036, fold=0x4b3a3e, ash=0x645055, earth=0x775954, edge=0x926e59;
const plum=0x552e33, ox=0x763f43, brass=0xb89679, tan=0xcca076, linen=0xe1d0b7;
const waist=[78,100], collar=[78,60], tie=[91,89], tail=[86,98];
const hood=[[61,43],[63,41],[69,39],[74,37],[81,35],[86,36],[90,41],[94,46],[96,51],
  [94,56],[90,57],[85,59],[77,61],[72,58],[68,57],[65,52],[62,50]];
const bodice=[[69,58],[75,55],[83,54],[89,58],[94,63],[96,73],[94,84],[91,92],
  [95,104],[92,114],[84,112],[80,109],[72,114],[64,109],[63,103],[67,96],[66,85],
  [65,76],[66,66]];
const shoulder=[[81,57],[88,58],[94,62],[95,70],[93,76],[88,79],[82,77],[80,71],[79,63]];
const apron=[[73,86],[79,87],[83,91],[82,103],[86,115],[86,124],[81,131],[76,128],[73,120],[73,108],[70,97]];
const cloak=[[86,95],[94,94],[101,98],[105,107],[108,113],[110,124],[104,127],[100,123],
  [96,128],[92,122],[88,119],[82,112],[82,105]];
const scarf=[[90,88],[94,87],[102,89],[111,92],[117,98],[117,105],[112,104],[108,103],[111,108],
  [115,116],[112,119],[107,116],[102,110],[99,106],[98,100],[94,97],[89,95]];
const foreFoot=[[59,108],[64,111],[66,118],[65,124],[62,130],[65,136],[62,142],
  [56,144],[49,144],[47,140],[52,137],[55,131],[55,121],[56,115]];
const rearFoot=[[82,108],[87,110],[93,114],[95,122],[94,129],[92,136],[95,141],
  [90,144],[80,144],[77,142],[80,138],[85,135],[84,127],[81,119]];
const cage=[[45,73],[47,69],[49,65],[53,62],[57,64],[59,67],[62,68],[64,72],
  [64,79],[61,84],[59,89],[54,91],[49,88],[47,84],[45,81],[44,77]];

const poses={
  recoil:{body:[5,-1,0.16],head:[-1,0,0.12],feet:[0,4],g:[76,77],el:[88,83],free:[46,66],
    path:[[-10,0],[-22,6],[-33,8],[-43,4],[-51,0]],scarf:-0.08,hem:-0.10,cue:'the-empty-chain-bows-down-as-the-release-arm-lifts'},
  'reload-draw':{body:[-1,6,-0.17],head:[-2,1,-0.10],feet:[-2,2],g:[67,91],el:[79,87],free:[41,86],
    path:[[-7,7],[-11,15],[-22,17],[-25,9],[-25,-3]],scarf:0.20,hem:0.12,cue:'the-free-hand-drops-to-the-end-of-the-empty-chain'},
  'reload-latch':{body:[1,3,0.04],head:[0,1,-0.04],feet:[0,1],g:[62,82],el:[76,85],free:[61,70],basket:true,
    path:[[-6,9],[-11,14],[-17,11],[-18,0]],scarf:0.05,hem:0.12,cue:'the-basket-locks-back-into-the-end-link-before-it-hangs'},
  'retreat-cant':{body:[10,-3,0.16],head:[-2,0,-0.18],feet:[3,12],g:[68,76],el:[82,77],free:[98,72],basket:true,
    path:[[-5,6],[-11,8],[-19,3],[-21,-6]],scarf:0.34,hem:0.42,lift:true,cue:'the-front-foot-lifts-and-the-cage-pulls-in-close'},
  'retreat-set':{body:[10,3,-0.07],head:[-3,0,-0.03],feet:[5,10],g:[69,87],el:[81,91],free:[95,82],basket:true,
    path:[[-6,10],[-12,15],[-17,9],[-16,-3]],scarf:0.19,hem:0.20,cue:'the-leading-heel-settles-with-the-chain-below-the-hand'},
  'crown-recoil':{body:[4,1,0.16],head:[5,-3,0.21],feet:[0,3],g:[58,85],el:[80,91],free:[100,73],basket:true,
    path:[[-4,9],[-9,14],[-15,11],[-17,2]],scarf:-0.18,hem:-0.12,hit:[86,44],cue:'the-hood-tips-away-with-the-hanging-basket-still-held'},
  'frame-recoil':{body:[-4,7,-0.24],head:[-3,2,-0.08],feet:[-2,4],g:[58,95],el:[73,99],free:[61,82],basket:true,
    path:[[-7,7],[-14,9],[-20,4],[-22,-5]],scarf:0.21,hem:0.24,hit:[68,79],cue:'the-midline-compresses-over-the-short-loop'},
  'axle-recoil':{body:[0,5,0.10],head:[-1,0,-0.09],feet:[-8,7],g:[63,85],el:[77,92],free:[91,92],basket:true,
    path:[[-7,8],[-15,12],[-21,8],[-21,-1]],scarf:-0.06,hem:0.10,hit:[48,121],cue:'the-front-knee-buckles-and-the-chain-dips-only-slightly'},
  'stagger-rock':{body:[-4,8,-0.28],head:[-3,4,-0.15],feet:[-4,8],g:[51,101],el:[70,101],free:[100,84],basket:true,
    path:[[-3,8],[-11,16],[-22,13],[-26,7]],scarf:0.27,hem:0.20,hit:[59,84],cue:'the-basket-and-free-hand-counterbalance-the-deep-step'},
  'latch-break':{body:[3,5,0.12],head:[-1,2,0.04],feet:[-2,5],g:[60,93],el:[75,94],free:[90,82],basket:true,broken:true,
    path:[[-6,8],[-13,12],[-22,8],[-24,-2]],scarf:-0.18,hem:-0.08,hit:[43,90],cue:'the-front-basket-rib-bends-while-a-complete-link-holds'},
  'broken-rest':{body:[2,3,-0.02],head:[-1,1,-0.08],feet:[-1,3],g:[60,86],el:[74,88],free:[89,79],basket:true,broken:true,
    path:[[-4,9],[-10,17],[-18,15],[-21,6]],scarf:0.08,hem:0.07,cue:'the-dented-basket-settles-on-a-shorter-loop'},
};

function strap(image,a,b,width,base=coat,light=ash) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],light,1);
}

function follow(point,shift,angle) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0],y-point[1],angle]);
}

function leg(body,shift,dx,fore,lift) {
  const sole=fore?[57,141]:[87,141], knee=fore?[61,117]:[87,118];
  const move=pivot(sole,[dx,lift?-8:0,dx*0.012]);
  const kneeMove=pivot(sole,[Math.round(dx*0.65),lift?-8:-Math.round(Math.abs(dx)*0.20),dx*0.009]);
  const k=kneeMove.to(knee), upper=shift.to(fore?[68,104]:[87,104]), ankle=move.to([sole[0]+2,135]);
  sleeve(body,upper,k,12);
  sleeve(body,k,ankle,9);
  strap(body,ankle,move.to([sole[0],141]),7,hide,edge);
  transfer(body,sources.idle,fore?foreFoot:rearFoot,move);
  if(!lift) line(body,[sole[0]+dx-5,143],[sole[0]+dx+5,143],ink,2);
}

function loose(plane,shift,name,tilt) {
  const isScarf=name==='scarf', a=isScarf?tie:tail, tr=follow(a,shift,tilt);
  const omit=isScarf?null:[[100,97],[103,97],[103,101],[100,101]];
  transfer(plane,sources.idle,isScarf?scarf:cloak,tr,omit);
  const anchor=tr.to(a), join=tr.to(isScarf?[104,94]:[98,109]);
  strap(plane,anchor,join,6,isScarf?plum:coat,isScarf?ox:fold);
  if(!isScarf) {
    line(plane,join,tr.to([106,111]),coat,3);
    line(plane,tr.to([101,104]),tr.to([105,104]),fold,2);
    line(plane,join,tr.to([102,103]),fold,3);
  }
  return {anchor,tip:solidPoint(plane,tr.to(isScarf?[111,113]:[104,121]),9),layer:'back'};
}

function chain(weapon,path) {
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    line(weapon,a,b,ink,3);
    line(weapon,a,b,edge,1);
    for(let s=2;s<len;s+=4) {
      const step=s/len,x=Math.round(a[0]+dx*step),y=Math.round(a[1]+dy*step);
      const [u,v]=Math.abs(dx)>=Math.abs(dy)?[0,1]:[1,0];
      line(weapon,[x-u,y-v],[x+u,y+v],clay,2);
      weapon.put(x-u,y-v,brass);
    }
  }
}

function held(weapon,slack,pose) {
  const grip=pose.g,path=[grip,...pose.path.map(([x,y])=>[grip[0]+x,grip[1]+y])];
  chain(weapon,path.slice(0,2));
  chain(slack,path.slice(1));
  const root=path[1],tip=path.at(-1);
  if(pose.basket) {
    const tr=pivot([54,67],[tip[0]-54,tip[1]-67,pose.body[2]]);
    const broken=pose.broken?[[45,74],[49,74],[51,78],[50,82],[47,85],[44,82]]:null;
    transfer(slack,sources.idle,cage,tr,broken);
    strap(slack,tip,tr.to([55,72]),4,hide,brass);
    if(pose.broken) {
      line(slack,tr.to([50,73]),tr.to([48,80]),ink,3);
      line(slack,tr.to([48,80]),tr.to([53,81]),brass,1);
    }
  } else {
    slack.ellipse(...tip,2,2,hide);
    slack.put(...tip,ink);
  }
  return {grip,tip:solidPoint(weapon,root,4),
    loose:{anchor:root,tip:solidPoint(slack,tip,5),layer:'front'}};
}

function fist(body,[x,y],light) {
  body.ellipse(x,y,4,4,ink);
  line(body,[x-3,y-1],[x+1,y-2],light,2);
  line(body,[x-2,y+1],[x+2,y],edge,1);
}

function sleeve(body,a,b,width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const p=(t,n)=>[Math.round(a[0]+t*dx-n*dy/len),Math.round(a[1]+t*dy+n*dx/len)];
  strap(body,a,b,width,coat,ash);
  line(body,p(.15,-2),p(.56,-2),earth,2);
  line(body,p(.34,2),p(.87,2),dark,2);
  line(body,p(.72,-3),p(.92,2),edge,1);
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),slack=plane(),scarfLayer=plane(),hem=plane(),composed=plane();
  const shift=pivot(waist,pose.body),[x,y]=shift.to(collar);
  const face=pivot(collar,[x-collar[0]+pose.head[0],y-collar[1]+pose.head[1],pose.body[2]+pose.head[2]]);
  leg(body,shift,pose.feet[1],false,false);
  leg(body,shift,pose.feet[0],true,pose.lift);
  const silk=loose(scarfLayer,shift,'scarf',pose.scarf), train=loose(hem,shift,'hem',pose.hem);
  strap(body,shift.to([76,62]),shift.to([74,106]),19,coat,ash);
  strap(body,shift.to([83,85]),silk.anchor,8,plum,ox);
  strap(body,shift.to([76,92]),train.anchor,8,coat,fold);
  const freeElbow=shift.to([74,76]), nearShoulder=shift.to([88,64]);
  sleeve(body,shift.to([72,65]),freeElbow,10);
  sleeve(body,freeElbow,pose.free,8);
  fist(body,pose.free,brass);
  transfer(body,sources.idle,bodice,shift);
  transfer(body,sources.idle,apron,shift);
  sleeve(body,nearShoulder,pose.el,12);
  sleeve(body,pose.el,pose.g,9);
  transfer(body,sources.idle,shoulder,shift);
  fist(body,pose.g,linen);
  strap(body,shift.to([78,63]),face.to([79,54]),10,coat,ash);
  transfer(body,sources.idle,hood,face);
  const {loose:chainRig,...rig}=held(weapon,slack,pose);
  groundLayers([body,weapon,slack,scarfLayer,hem]);
  for(const image of [hem,scarfLayer,body,slack,weapon]) transfer(composed,image.albedo);
  return exportPose(name,{body,weapon,chain:slack,scarf:scarfLayer,hem,composed},{...rig,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{hem:train,scarf:silk,chain:chainRig}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
