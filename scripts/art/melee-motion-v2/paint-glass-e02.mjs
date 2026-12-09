import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, steel=0x47383b, weather=0x645152;
const wood=0x554038, bronze=0x936a49, brass=0xba8c5e, skin=0xe0b47e, linen=0xd9c5a6;
const glassDark=0x578375, glassMid=0x87b8a2, glassTint=0xa6cdb9;
const hip=[87,99], head=[87,43], bag=[108,64], hemSeat=[98,91], bandSeat=[98,34];
const cap=[[76,38],[79,33],[83,30],[90,30],[97,32],[102,37],[104,42],[100,47],[95,51],
  [90,55],[84,54],[80,51],[77,45],[74,42]];
const torso=[[80,56],[85,52],[93,51],[99,53],[102,57],[107,61],[109,70],[105,81],[103,86],
  [104,93],[99,100],[95,108],[86,111],[80,108],[75,105],[73,99],[74,88],[77,77]];
const tank=[[104,52],[111,52],[116,54],[119,59],[121,64],[119,72],[116,77],[111,80],[106,76],
  [105,71],[104,64],[103,57]];
const fore=[[69,84],[74,78],[77,73],[81,69],[85,70],[88,74],[85,79],[80,85],[76,89],[71,88]];
const upper=[[96,59],[100,61],[104,64],[106,68],[105,72],[102,76],[97,79],[92,77],[91,73],
  [94,68],[95,64]];
const glazedSleeve=[[61,63],[67,62],[75,62],[83,63],[89,66],[87,70],[82,72],[77,72],[69,69],
  [63,67],[60,66]];
const ties=[[96,32],[100,31],[103,32],[108,34],[112,38],[111,41],[106,39],[103,39],[105,42],
  [109,46],[106,48],[102,45],[100,41],[97,39]];
const tails=[[98,89],[105,91],[112,94],[118,98],[121,103],[118,106],[113,103],[112,106],[117,112],
  [118,116],[115,120],[111,117],[109,113],[106,115],[104,112],[102,106],[98,102],[97,96]];
const frontLeg=[[77,99],[82,100],[87,107],[87,115],[84,120],[83,126],[84,133],[83,140],[80,144],
  [67,144],[65,142],[68,139],[74,136],[75,130],[74,125],[74,118],[73,112]];
const rearLeg=[[89,103],[95,100],[104,105],[107,111],[108,120],[113,130],[113,137],[117,141],
  [116,144],[101,144],[100,141],[103,137],[103,132],[99,124],[98,118],[92,115]];
const mirror=[[32,111],[34,108],[40,108],[44,111],[47,114],[45,118],[43,121],[41,127],[36,129],
  [33,126],[32,122],[35,119],[33,116],[32,114]];

const poses={
  recoil:{body:[4,0,0.105],head:[3,-2,0.15],feet:[0,4],sleeve:[0,0,0.11],hands:[[102,73],[64,70]],beam:[29,62,-0.1],headband:0.17,rag:-0.17,cue:'the-rod-tips-up-as-the-two-hands-catch-the-recoil'},
  'reload-draw':{body:[-3,3,-0.14],head:[-3,2,-0.15],feet:[-2,1],sleeve:[-2,3,-0.12],hands:[[91,83],[64,91]],beam:[30,113,0.12],headband:-0.17,rag:0.16,cue:'the-left-wrist-lowers-the-mirrors-to-reset-the-seat'},
  'reload-latch':{body:[1,1,0.045],head:[-1,1,-0.05],feet:[0,0],sleeve:[0,0,-0.08],hands:[[94,78],[72,87]],beam:[40,111,0.05],headband:0.13,rag:-0.11,cue:'the-bracket-seats-between-the-two-held-points'},
  'retreat-cant':{body:[8,-3,0.16],head:[2,-1,0.10],feet:[5,11],sleeve:[0,-1,0.16],hands:[[101,77],[70,87]],beam:[39,112,0.17],headband:-0.28,rag:-0.34,lift:true,cue:'the-low-mirror-clears-the-stone-as-the-front-boot-lifts'},
  'retreat-set':{body:[7,2,-0.065],head:[-1,0,-0.07],feet:[7,11],sleeve:[0,1,-0.05],hands:[[98,81],[72,90]],beam:[43,115,-0.10],headband:-0.17,rag:-0.20,cue:'the-mirrors-trail-the-set-of-the-rear-foot'},
  'crown-recoil':{body:[4,3,0.15],head:[6,-4,0.33],feet:[0,2],sleeve:[1,1,0.08],hands:[[96,78],[66,87]],beam:[34,112,0.12],headband:0.33,rag:0.21,hit:[94,40],cue:'the-goggles-whip-back-while-the-mirror-rod-stays-low'},
  'frame-recoil':{body:[-3,7,-0.23],head:[-4,3,-0.18],feet:[-4,3],sleeve:[-2,2,-0.18],hands:[[90,91],[60,96]],beam:[27,115,-0.15],headband:0.24,rag:-0.22,hit:[84,72],cue:'the-midsection-folds-around-the-rod-and-the-tank-lags-behind'},
  'axle-recoil':{body:[2,5,0.07],head:[0,1,-0.07],feet:[-10,4],sleeve:[-1,0,0.065],hands:[[96,81],[65,90]],beam:[31,113,0.09],headband:0.19,rag:0.25,hit:[67,121],cue:'the-lead-knee-collapses-and-the-rod-rises-to-compensate'},
  'stagger-rock':{body:[-4,8,-0.26],head:[-4,3,-0.20],feet:[-5,8],sleeve:[-3,2,-0.16],hands:[[89,93],[58,99]],beam:[26,118,-0.24],headband:-0.22,rag:0.25,hit:[83,91],cue:'the-tank-and-the-lead-mirror-swing-in-opposite-directions'},
  'latch-break':{body:[2,6,0.10],head:[-1,1,0.075],feet:[-2,4],sleeve:[0,1,0.14],hands:[[96,85],[65,92]],beam:[31,114,0.23],headband:0.23,rag:-0.13,broken:true,hit:[36,112],cue:'the-upper-reflector-chips-and-the-lower-reflector-stays-in-its-collar'},
  'broken-rest':{body:[2,3,0.045],head:[-1,0,-0.075],feet:[-1,4],sleeve:[0,0,-0.05],hands:[[95,80],[67,88]],beam:[35,111,0.18],headband:-0.18,rag:0.17,broken:true,cue:'the-chipped-reflector-keeps-its-lower-mirror-and-is-held-low'},
};

function bevel(image,a,b,width,base=wood,highlight=bronze) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function flex(body,layer,shape,root,tip,shift,lean) {
  const swing=follow(root,shift,[0,0,lean]), a=swing.to(root);
  transfer(layer,sources.idle,shape,swing);
  bevel(body,shift.to([root[0]-4,root[1]-2]),a,5,leather,bronze);
  line(layer,a,solidPoint(layer,a,6),wood,3);
  if (root===hemSeat) {
    line(layer,swing.to([111,102]),swing.to([116,114]),wood,3);
    line(layer,swing.to([107,107]),swing.to([111,116]),wood,2);
  }
  return {anchor:a,tip:solidPoint(layer,swing.to(tip),7),layer:'back'};
}

function step(body,shift,dx,front,lift) {
  const a=front?[77,143]:[108,143], knee=front?[79,117]:[102,116];
  const swing=pivot(a,[dx,lift?-4:0,dx*0.011]);
  bevel(body,shift.to(front?[84,101]:[95,103]),swing.to(knee),13,steel,weather);
  transfer(body,sources.idle,front?frontLeg:rearLeg,swing);
  if (!lift) line(body,swing.to([a[0]-5,143]),swing.to([a[0]+3,143]),ink,1);
}

function clenched(body,hand) {
  body.ellipse(...hand,3,3,ink);
  body.ellipse(hand[0]-1,hand[1]-1,2,2,skin);
  body.put(hand[0]-1,hand[1]-2,linen);
}

function foldedSleeve(body,shoulder,elbow) {
  const [sx,sy]=shoulder,[ex,ey]=elbow,dx=ex-sx,dy=ey-sy;
  const size=Math.hypot(dx,dy);
  const reference=[83,67],length=21;
  transfer(body,sources.release,glazedSleeve,{
    from(x,y) {
      const u=x-sx,v=y-sy;
      const along=(u*dx+v*dy)/(size*size);
      const across=(-u*dy+v*dx)/size;
      return [Math.round(reference[0]-length*along),Math.round(reference[1]-across)];
    },
  });
}

function mirrorRod(weapon,pose) {
  const [x,y,angle]=pose.beam,[grip,front]=pose.hands;
  const base=[43,115],lens=pivot(base,[x-base[0],y-base[1],angle]), seat=lens.to(base);
  const stock=[grip[0]+6,grip[1]-1];
  bevel(weapon,stock,grip,4,wood,bronze);
  bevel(weapon,grip,front,4,wood,brass);
  bevel(weapon,front,seat,4,wood,bronze);
  const hole=pose.broken?[[31,105],[45,104],[46,112],[41,116],[36,115],[31,113]]:null;
  transfer(weapon,sources.idle,mirror,lens,hole);
  if (pose.broken) {
    const [u,v]=lens.to([39,113]);
    line(weapon,[u-4,v-3],[u+2,v+2],ink,3);
    line(weapon,[u-2,v-2],[u+1,v+1],glassDark,2);
    weapon.put(u-1,v-2,glassTint);
  }
  const lensTip=lens.to([36,123]);
  weapon.put(lensTip[0]+1,lensTip[1],glassMid);
  const tip=solidPoint(weapon,lensTip,6);
  return {grip,tip,shaft:[stock,grip,front,seat]};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),ribbon=plane(),rag=plane(),composed=plane();
  const shift=pivot(hip,pose.body), gaze=follow(head,shift,pose.head), [left,right]=pose.feet;
  step(body,shift,right,false,false);
  step(body,shift,left,true,pose.lift);
  const tie=flex(body,ribbon,ties,bandSeat,[107,42],gaze,pose.headband);
  const cloth=flex(body,rag,tails,hemSeat,[115,113],shift,pose.rag);
  transfer(body,sources.idle,tank,follow(bag,shift,[0,0,pose.body[2]*0.9]));
  transfer(body,sources.idle,torso,shift);
  const [grip,front]=pose.hands;
  const shoulder=shift.to([88,65]);
  const elbow=[Math.round((shoulder[0]+front[0])/2)+1,Math.round((shoulder[1]+front[1])/2)+4];
  bevel(body,shoulder,elbow,10,steel,weather);
  bevel(body,elbow,front,7,leather,bronze);
  foldedSleeve(body,shoulder,elbow);
  bevel(body,shift.to([102,66]),grip,11,steel,weather);
  transfer(body,sources.idle,upper,follow([100,68],shift,pose.sleeve));
  transfer(body,sources.idle,fore,pivot([73,85],[front[0]-73,front[1]-85,pose.body[2]*0.8]));
  clenched(body,front);
  clenched(body,grip);
  bevel(body,shift.to([89,58]),gaze.to([88,51]),8,steel,weather);
  transfer(body,sources.idle,cap,gaze);
  const rig=mirrorRod(weapon,pose);
  groundLayers([body,weapon,ribbon,rag]);
  for (const pane of [ribbon,rag,weapon,body]) transfer(composed,pane.albedo);
  return exportPose(name,{body,weapon,ribbon,rag,composed},{...rig,hands:pose.hands,hit:pose.hit,
    orientation:pose.cue,weapon_order:'back',loose_layers:{ribbon:tie,rag:cloth}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
