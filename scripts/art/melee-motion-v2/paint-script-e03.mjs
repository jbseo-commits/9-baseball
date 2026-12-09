import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x211a23, dark=0x3f3036, cloth=0x4b3a3e, gray=0x645055, red=0x66363a, leather=0x49352f;
const wood=0x584137, brass=0x926e59, ochre=0x956d55, pale=0xc5b4a8, gold=0xe5b98b;
const hip=[86,106], head=[83,42], knot=[98,43], sash=[100,85];
const cowl=[[74,40],[77,38],[82,35],[87,35],[90,31],[93,30],[97,32],[99,36],[99,41],
  [102,45],[99,48],[94,51],[89,53],[85,56],[80,52],[76,48]];
const chest=[[75,59],[82,54],[91,52],[100,56],[108,63],[108,72],[103,83],[104,93],
  [107,104],[103,112],[98,118],[90,121],[81,120],[72,116],[70,109],[72,97],[74,86],[71,77],[73,69]];
const nearBoot=[[70,109],[77,108],[85,114],[84,121],[82,129],[82,137],[81,142],[75,144],[62,144],
  [61,142],[66,139],[70,135],[70,128],[69,121],[68,115]];
const farBoot=[[88,109],[96,108],[102,114],[103,121],[100,129],[100,136],[103,142],[102,144],
  [92,144],[87,142],[90,137],[89,133],[87,126],[84,120],[85,115]];
const wrist=[[58,75],[64,72],[70,71],[76,71],[80,75],[80,79],[76,82],[68,81],[61,79],[57,77]];
const nearSleeve=[[83,68],[90,65],[94,66],[96,70],[95,76],[92,81],[88,83],[85,82],[80,78],[80,72]];
const raisedSleeve=[[56,56],[61,56],[66,58],[72,59],[77,61],[78,66],[75,70],[71,72],[66,69],
  [63,65],[59,63],[55,61]];
const openPalm=[[43,54],[46,49],[48,50],[48,54],[51,52],[52,48],[54,49],[54,54],[56,53],[58,54],
  [57,57],[54,61],[51,63],[46,61],[44,60],[44,57]];
const ribbon=[[97,40],[103,40],[106,42],[109,44],[107,47],[104,47],[106,50],[109,54],[106,57],
  [103,56],[100,51],[97,48],[96,44]];
const cape=[[101,73],[107,78],[112,85],[115,95],[115,103],[117,110],[118,118],[113,123],
  [109,122],[106,117],[104,110],[101,104],[98,95],[97,85]];
const apron=[[69,99],[75,96],[81,98],[88,99],[91,103],[93,110],[93,120],[87,122],[80,123],
  [75,121],[71,118],[67,114],[68,106]];
const square=[[44,129],[51,129],[55,131],[58,131],[63,135],[64,141],[62,143],[59,144],[46,144],
  [43,141],[42,136]];

const poses={
  recoil:{body:[2,1,0.10],head:[1,-2,0.13],feet:[0,1],hands:[[72,79],[52,56]],block:[53,136,-0.075],free:true,ban:0.14,tail:-0.08,hem:0.09,cue:'the-open-palm-hangs-above-the-square-footprint-as-the-handle-settles'},
  'reload-draw':{body:[-2,3,-0.13],head:[-3,2,-0.15],feet:[-2,0],hands:[[67,84],[58,74]],block:[44,132,-0.22],free:false,ban:-0.16,tail:-0.19,hem:0.15,cue:'the-lower-hand-lifts-the-heavy-stamp-from-the-mark'},
  'reload-latch':{body:[0,1,-0.04],head:[-1,1,-0.055],feet:[0,0],hands:[[70,80],[62,77]],block:[50,136,-0.08],free:false,ban:0.12,tail:0.12,hem:-0.13,cue:'the-shaft-comes-vertical-and-the-square-face-finds-the-floor'},
  'retreat-cant':{body:[6,-3,0.17],head:[2,-1,0.095],feet:[5,10],hands:[[75,77],[65,74]],block:[52,127,-0.22],free:false,ban:-0.34,tail:-0.36,hem:-0.25,lift:true,cue:'the-front-boot-lifts-as-the-back-leg-bears-the-stamp'},
  'retreat-set':{body:[7,1,-0.076],head:[-1,1,-0.05],feet:[6,10],hands:[[76,82],[67,79]],block:[55,135,-0.15],free:false,ban:-0.17,tail:-0.24,hem:-0.16,cue:'the-heel-and-the-wooden-base-set-down-in-sequence'},
  'crown-recoil':{body:[4,3,0.125],head:[6,-4,0.29],feet:[0,2],hands:[[73,81],[57,68]],block:[51,137,0.02],free:true,ban:0.25,tail:0.14,hem:0.12,hit:[89,42],cue:'the-banded-cap-whips-back-while-the-seal-remains-planted'},
  'frame-recoil':{body:[-2,6,-0.19],head:[-4,2,-0.15],feet:[-4,2],hands:[[65,87],[56,83]],block:[42,136,-0.18],free:false,ban:-0.17,tail:-0.17,hem:-0.20,hit:[80,79],cue:'the-coat-folds-over-the-stamp-and-both-hands-follow-it-down'},
  'axle-recoil':{body:[1,5,0.065],head:[0,1,-0.06],feet:[-8,4],hands:[[71,84],[63,77]],block:[47,136,-0.065],free:false,ban:0.18,tail:0.23,hem:0.25,hit:[62,128],cue:'the-front-greave-gives-and-the-seal-loads-the-other-knee'},
  'stagger-rock':{body:[-4,8,-0.25],head:[-3,3,-0.2],feet:[-5,8],hands:[[65,91],[52,86]],block:[40,136,-0.27],free:true,ban:-0.29,tail:-0.23,hem:0.22,hit:[74,97],cue:'the-counterweighted-seal-slants-out-as-the-free-hand-catches-balance'},
  'latch-break':{body:[1,6,0.095],head:[-2,1,0.07],feet:[-3,4],hands:[[70,86],[61,81]],block:[49,136,0.21],free:false,ban:0.24,tail:0.15,hem:-0.23,broken:true,hit:[51,132],cue:'the-far-corner-of-the-stamp-breaks-but-the-shaft-stays-in-the-hand'},
  'broken-rest':{body:[2,3,0.045],head:[-1,0,-0.055],feet:[-2,3],hands:[[72,82],[62,80]],block:[52,136,0.19],free:false,ban:-0.15,tail:-0.14,hem:0.15,broken:true,cue:'the-chipped-seal-remains-on-the-floor-below-the-regripped-shaft'},
};

function strap(image,a,b,width,base=leather,light=brass) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],light,1);
}

function motion(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function sleevePaint(body,source,region,[ax,ay],[bx,by],[sx,sy],[tx,ty]) {
  const dx=bx-ax,dy=by-ay,ux=tx-sx,uy=ty-sy;
  const fromLength=Math.hypot(dx,dy),toLength=Math.hypot(ux,uy);
  transfer(body,source,region,{
    from(x,y) {
      const t=((x-sx)*ux+(y-sy)*uy)/(toLength*toLength);
      const width=(-(x-sx)*uy+(y-sy)*ux)/toLength;
      return [Math.round(ax+t*dx-width*dy/fromLength),Math.round(ay+t*dy+width*dx/fromLength)];
    },
  });
}

function shoe(body,shift,dx,front,lift) {
  const foot=front?[73,143]:[97,143], knee=front?[75,123]:[93,123];
  const motion=pivot(foot,[dx,lift?-5:0,dx*0.011]);
  strap(body,shift.to(front?[79,108]:[88,111]),motion.to(knee),13,cloth,gray);
  transfer(body,sources.idle,front?nearBoot:farBoot,motion);
  if (!lift) line(body,motion.to([foot[0]-5,143]),motion.to([foot[0]+3,143]),ink,1);
}

function weave(body,layer,shape,base,tip,shift,angle,front) {
  const swing=motion(base,shift,[0,0,angle]), anchor=swing.to(base);
  transfer(layer,sources.idle,shape,swing);
  strap(body,shift.to([base[0]-3,base[1]-3]),anchor,6,cloth,gray);
  const end=solidPoint(layer,swing.to(tip),6);
  line(layer,anchor,solidPoint(layer,anchor,8),front||shape===ribbon?red:wood,3);
  return {anchor,tip:end,layer:front?'front':'back'};
}


function buildStamp(weapon,pose,grip) {
  const [x,y,angle]=pose.block, at=[53,137], swing=pivot(at,[x-at[0],y-at[1],angle]);
  const head=swing.to([54,132]), top=[grip[0]+2,grip[1]-6];
  const breakEdge=pose.broken?[[56,130],[65,132],[66,142],[59,145],[59,141],[55,139]]:null;
  strap(weapon,top,grip,6,wood,brass);
  strap(weapon,grip,head,6,wood,brass);
  for (const t of [0.28,0.65]) {
    const u=Math.round(grip[0]+(head[0]-grip[0])*t),v=Math.round(grip[1]+(head[1]-grip[1])*t);
    line(weapon,[u-2,v-1],[u+2,v+1],ochre,2);
    weapon.put(u-1,v-2,pale);
  }
  transfer(weapon,sources.idle,square,swing,breakEdge);
  if (pose.broken) {
    const [u,v]=swing.to([58,137]);
    line(weapon,[u-3,v-4],[u,v+1],ink,2);
    line(weapon,[u-1,v-3],[u+2,v+1],ochre,1);
  }
  const tip=solidPoint(weapon,swing.to([47,140]),6);
  return {grip,tip};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),tie=plane(),mantle=plane(),hem=plane(),composed=plane();
  const shift=pivot(hip,pose.body), gaze=motion(head,shift,pose.head), [f,r]=pose.feet;
  shoe(body,shift,r,false,false);
  shoe(body,shift,f,true,pose.lift);
  const ribbonRig=weave(body,tie,ribbon,knot,[106,54],gaze,pose.ban,false);
  const mantleRig=weave(body,mantle,cape,sash,[114,117],shift,pose.tail,false);
  const apronRig=weave(body,hem,apron,[77,101],[76,116],shift,pose.hem,true);
  transfer(body,sources.idle,chest,shift);
  const [grip,palm]=pose.hands;
  const nearShoulder=shift.to([92,65]), farShoulder=shift.to([78,64]);
  const nearElbow=[Math.round((nearShoulder[0]+grip[0])/2)+1,Math.round((nearShoulder[1]+grip[1])/2)+5];
  const farElbow=[Math.round((farShoulder[0]+palm[0])/2),Math.round((farShoulder[1]+palm[1])/2)+4];
  strap(body,nearShoulder,nearElbow,12,red,brass);
  strap(body,nearElbow,grip,9,red,ochre);
  strap(body,farShoulder,farElbow,10,cloth,gray);
  strap(body,farElbow,palm,7,leather,gray);
  sleevePaint(body,sources.idle,nearSleeve,[91,70],[83,78],nearShoulder,nearElbow);
  sleevePaint(body,sources.release,raisedSleeve,[72,64],[57,59],farShoulder,farElbow);
  const handPose=pivot([70,76],[grip[0]-70,grip[1]-76,pose.body[2]]);
  transfer(body,sources.idle,wrist,handPose);
  const root=pose.free?[51,57]:[70,76];
  transfer(body,pose.free?sources.release:sources.idle,pose.free?openPalm:wrist,
    pivot(root,[palm[0]-root[0],palm[1]-root[1],pose.body[2]+0.07]));
  body.ellipse(...grip,3,3,ink);
  body.ellipse(grip[0]-1,grip[1]-1,2,2,brass);
  body.put(grip[0]-2,grip[1]-2,gold);
  strap(body,shift.to([88,58]),gaze.to([87,51]),9,cloth,gray);
  transfer(body,sources.idle,cowl,gaze);
  const rig=buildStamp(weapon,pose,grip);
  groundLayers([body,weapon,tie,mantle,hem]);
  for (const pane of [mantle,tie,body,hem,weapon]) transfer(composed,pane.albedo);
  return exportPose(name,{body,weapon,tie,mantle,hem,composed},{...rig,hit:pose.hit,orientation:pose.cue,
    weapon_order:'front',loose_layers:{tie:ribbonRig,mantle:mantleRig,hem:apronRig}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
