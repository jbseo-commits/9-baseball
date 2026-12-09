import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, charcoal=0x47383b, wood=0x554038;
const dull=0x645152, warm=0x936a49, edge=0xba8c5e, cream=0xd9c5a6, amber=0xe0b47e;
const copper=0xa67c52, russet=0x694d3a, cloth=0x564447;
const hips=[79,98], face=[66,45], collar=[87,57], pot=[93,49], weaponSeat=[62,74];
const helm=[[57,43],[61,39],[66,36],[71,36],[75,40],[75,46],[72,50],[69,53],[63,54],[60,51],[57,47]];
const chest=[[56,56],[64,52],[72,50],[82,51],[89,56],[97,62],[102,71],[101,82],[99,91],
  [92,99],[84,102],[76,100],[69,96],[63,92],[58,84],[57,76]];
const apron=[[61,87],[72,85],[84,89],[93,91],[103,100],[106,107],[103,114],[96,116],
  [86,111],[81,119],[74,120],[70,110],[63,109],[58,107],[54,101]];
const shoulder=[[83,61],[91,59],[96,62],[100,65],[101,70],[99,74],[96,79],[91,83],[86,81],[83,78],[81,73]];
const arm=[[65,75],[73,72],[83,72],[89,69],[94,72],[93,78],[89,83],[83,85],[71,86],[65,82]];
const frontBoot=[[51,106],[58,103],[65,105],[70,111],[66,120],[64,127],[63,133],[62,141],
  [56,144],[40,144],[39,141],[45,137],[49,134],[50,125],[51,118],[48,114]];
const rearBoot=[[87,107],[95,105],[102,108],[105,115],[104,123],[104,131],[108,137],[110,142],
  [108,144],[94,144],[91,142],[92,139],[94,134],[92,127],[89,121],[86,116]];
const jug=[[74,38],[80,34],[83,30],[80,26],[81,23],[92,23],[96,27],[97,30],[101,30],[103,26],
  [108,24],[115,26],[118,31],[119,37],[116,42],[116,49],[115,57],[109,62],[102,60],[95,56],
  [88,54],[80,53],[76,48],[73,45]];
const mantel=[[96,59],[102,59],[107,64],[111,73],[113,79],[110,82],[106,78],[105,82],
  [101,80],[99,75],[97,69],[94,64]];
const closed=[[41,71],[45,69],[49,64],[54,61],[58,63],[60,67],[66,67],[70,67],[72,71],
  [71,76],[66,79],[59,78],[54,76],[46,76],[42,75]];
const open=[[34,41],[43,41],[53,44],[62,49],[70,54],[74,58],[74,63],[68,66],[63,69],
  [59,72],[51,72],[49,68],[44,69],[37,66],[33,65],[31,61],[36,62],[40,59],[42,55],[41,51],[38,46]];

const poses={
  recoil:{body:[3,1,0.10],head:[2,-2,0.12],feet:[0,2],fore:[63,77],lever:[60,67],jawAngle:-0.15,vessel:[1,0,0.12],mantle:0.18,open:true,cue:'the-open-glaze-jaws-recoil-into-the-gauntlets'},
  'reload-draw':{body:[-2,4,-0.16],head:[-3,3,-0.17],feet:[-2,0],fore:[66,82],lever:[59,81],jawAngle:-0.07,vessel:[2,2,0.12],mantle:-0.23,open:true,cue:'the-close-hand-reseats-the-ceramic-shard-at-the-open-guide'},
  'reload-latch':{body:[0,1,-0.055],head:[-1,1,-0.04],feet:[0,0],fore:[68,79],lever:[61,78],jawAngle:0.07,vessel:[1,0,-0.065],mantle:0.13,cue:'the-two-jaws-return-to-their-narrow-lock'},
  'retreat-cant':{body:[7,-3,0.16],head:[2,-1,0.11],feet:[4,11],fore:[75,76],lever:[67,75],jawAngle:0.10,vessel:[2,-2,0.16],mantle:-0.38,lift:true,cue:'the-heavy-vessel-draws-the-rear-heel-back-before-the-front-foot-rises'},
  'retreat-set':{body:[8,2,-0.08],head:[-1,0,-0.09],feet:[7,11],fore:[76,81],lever:[68,80],jawAngle:-0.10,vessel:[0,1,-0.16],mantle:-0.22,cue:'the-armored-heel-sets-and-the-collar-stops-the-vessel'},
  'crown-recoil':{body:[4,3,0.16],head:[4,-4,0.29],feet:[0,2],fore:[67,80],lever:[62,77],jawAngle:0.11,vessel:[2,2,0.18],mantle:0.23,hit:[66,43],cue:'the-visor-snaps-back-before-the-glazed-load-follows'},
  'frame-recoil':{body:[-3,6,-0.18],head:[-4,1,-0.13],feet:[-4,2],fore:[61,85],lever:[53,81],jawAngle:-0.21,vessel:[4,2,0.14],mantle:-0.18,hit:[77,77],cue:'the-torso-folds-over-the-guide-while-the-glaze-vessel-lags'},
  'axle-recoil':{body:[2,5,0.065],head:[0,1,-0.065],feet:[-9,4],fore:[66,80],lever:[59,78],jawAngle:0.09,vessel:[0,0,-0.04],mantle:0.26,hit:[56,115],cue:'the-front-greave-gives-and-the-back-leg-takes-the-weight'},
  'stagger-rock':{body:[-3,8,-0.27],head:[-2,2,-0.21],feet:[-5,8],fore:[61,89],lever:[53,85],jawAngle:-0.21,vessel:[4,3,0.25],mantle:0.28,hit:[76,93],cue:'the-jaws-and-vessel-shift-in-opposite-directions-around-the-collar'},
  'latch-break':{body:[1,7,0.11],head:[-1,1,0.095],feet:[-2,4],fore:[64,88],lever:[58,85],jawAngle:0.25,vessel:[2,3,0.32],mantle:-0.22,broken:true,hit:[105,54],cue:'a-glaze-section-breaks-from-the-outer-rim-and-the-inner-ring-stays'},
  'broken-rest':{body:[3,4,0.04],head:[-2,0,-0.05],feet:[-1,2],fore:[67,83],lever:[61,81],jawAngle:0.19,vessel:[3,2,0.26],mantle:0.18,broken:true,cue:'the-glaze-rim-remains-held-in-the-collar'},
};

function bar(image,a,b,width,color=wood,reflect=warm) {
  line(image,a,b,ink,width);
  line(image,a,b,color,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],reflect,1);
}

function socket(image,[x,y],radius=3) {
  image.ellipse(x,y,radius,radius,ink);
  image.ellipse(x-1,y-1,radius-1,radius-1,russet);
  image.put(x-1,y-2,edge);
}

function attach(base,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(base);
  return pivot(base,[x-base[0]+dx,y-base[1]+dy,angle]);
}

function pottery(body,vessel,shift,pose) {
  const swing=attach(pot,shift,pose.vessel), axle=swing.to([92,51]);
  const cut=pose.broken?[[107,41],[118,39],[121,46],[119,57],[112,63],[105,59],[110,54],[105,50]]:null;
  transfer(vessel,sources.closed,jug,swing,cut);
  bar(body,shift.to(collar),axle,9,leather,edge);
  socket(body,axle,4);
  socket(vessel,axle,4);
  if (pose.broken) {
    const [x,y]=swing.to([106,54]);
    vessel.poly([[x-9,y-8],[x+2,y-7],[x+3,y-3],[x,y],[x+2,y+5],[x-2,y+4],[x-6,y-1]],ink);
    vessel.poly([[x-7,y-7],[x+1,y-5],[x+2,y-3],[x-2,y],[x,y+3],[x-3,y+2],[x-5,y-2]],cloth);
    line(vessel,[x-8,y-7],[x+1,y-5],copper,2);
    line(vessel,[x+1,y-6],[x-1,y-3],cream,1);
  }
  return {grip:axle,tip:solidPoint(vessel,swing.to([109,36]),7),kind:'shoulder-vessel',layer:'back'};
}

function cape(body,capeLayer,shift,lean) {
  const swing=attach([99,65],shift,[0,0,lean]), a=swing.to([99,65]);
  transfer(capeLayer,sources.closed,mantel,swing);
  bar(body,shift.to([94,62]),a,6,leather,warm);
  line(capeLayer,a,solidPoint(capeLayer,swing.to([102,67]),5),leather,4);
  return {anchor:a,tip:solidPoint(capeLayer,swing.to([108,78]),5),layer:'back'};
}

function platedLeg(body,foot,angle,front,shift,lift) {
  const base=front?[56,142]:[98,142], k=front?[57,110]:[96,113];
  const swing=pivot(base,[foot,lift?-4:0,angle]), knee=swing.to(k);
  bar(body,shift.to(front?[70,98]:[88,98]),knee,15,charcoal,dull);
  transfer(body,sources.closed,front?frontBoot:rearBoot,swing);
  if (!lift) line(body,swing.to(front?[45,143]:[93,143]),swing.to(front?[58,143]:[106,143]),ink,2);
}

function jawDevice(weapon,pose) {
  const root=pose.open?[61,66]:weaponSeat;
  const turn=pivot(root,[pose.lever[0]-root[0],pose.lever[1]-root[1],pose.jawAngle]);
  transfer(weapon,pose.open?sources.open:sources.closed,pose.open?open:closed,turn);
  const stop=turn.to(root), grip=pose.fore;
  bar(weapon,stop,grip,7,wood,edge);
  socket(weapon,grip,3);
  return {grip,tip:solidPoint(weapon,turn.to(pose.open?[40,44]:[44,73]),8)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),mantle=plane(),composed=plane();
  const move=pivot(hips,pose.body), hood=attach(face,move,pose.head),[left,right]=pose.feet;
  platedLeg(body,right,-right*0.011,false,move,false);
  platedLeg(body,left,left*0.008,true,move,pose.lift);
  const loose=cape(body,mantle,move,pose.mantle), jar=pottery(body,offhand,move,pose);
  transfer(body,sources.closed,apron,move);
  transfer(body,sources.closed,chest,move);
  transfer(body,sources.closed,shoulder,move);
  const [x,y]=pose.fore, fore=pivot([70,78],[x-70,y-78,pose.body[2]+0.04]);
  const [u,v]=pose.lever;
  bar(body,move.to([89,75]),pose.fore,12,charcoal,dull);
  bar(body,move.to([64,64]),[u,v],11,charcoal,warm);
  transfer(body,sources.closed,arm,fore);
  socket(body,[u,v],4);
  socket(body,pose.fore,4);
  body.put(x-2,y-2,amber);
  bar(body,move.to([74,56]),hood.to([71,51]),8,charcoal,dull);
  transfer(body,sources.closed,helm,hood);
  const {grip,tip}=jawDevice(weapon,pose);
  groundLayers([body,weapon,offhand,mantle]);
  for (const part of [mantle,offhand,body,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,offhand,mantle,composed},{grip,tip,offhand:jar,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{mantle:loose}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
