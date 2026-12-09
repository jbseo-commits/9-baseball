import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x211a23, cloth=0x4b3a3e, leather=0x49352f, wood=0x584137, muted=0x645055;
const bronze=0x926e59, pale=0xb19f98, gold=0xe5b98b, light=0xe1d0b7;
const hip=[76,106], brow=[72,54], book=[79,91], capeRoot=[95,72], palm=[52,98], lap=[75,106];
const torso=[[62,68],[72,62],[82,61],[93,65],[102,71],[107,81],[106,91],[103,100],
  [98,109],[88,113],[79,114],[69,109],[61,105],[59,97],[60,88],[60,80]];
const head=[[59,50],[61,46],[68,42],[75,41],[80,42],[86,45],[89,50],[87,56],[85,61],
  [83,65],[77,65],[73,63],[68,60],[65,58],[61,56]];
const sleeve=[[94,69],[99,73],[103,77],[104,81],[100,86],[96,91],[89,94],[84,93],[84,88],
  [90,83],[95,79],[91,75]];
const nearLeg=[[61,97],[67,100],[68,107],[66,114],[65,122],[64,129],[66,135],[63,141],[57,144],
  [42,144],[41,142],[43,138],[48,136],[51,132],[51,126],[50,120],[52,112],[55,105]];
const farLeg=[[84,101],[91,102],[98,108],[101,115],[103,123],[105,130],[110,135],[113,141],[111,144],
  [98,144],[94,142],[95,138],[92,134],[91,129],[86,124],[83,117],[81,111]];
const board=[[64,79],[67,76],[86,75],[93,75],[95,78],[94,85],[88,93],[83,100],[72,102],
  [67,99],[64,94],[62,86]];
const wool=[[94,66],[100,65],[107,69],[112,76],[116,84],[119,92],[119,99],[117,106],[113,108],
  [112,100],[110,94],[108,90],[104,84],[100,81],[97,76]];
const paper=[[66,101],[72,100],[78,103],[80,108],[79,113],[80,120],[77,123],[72,120],[69,117],
  [66,117],[63,113],[64,108]];

const poses={
  recoil:{body:[3,2,0.08],face:[-1,-1,0.11],feet:[-2,2],arm:[-4,2,-0.1],board:[0,-3,0.14],rag:0.19,hem:-0.12,
    hands:[[46,103],[79,93]],rod:[26,120],cue:'the-rod-kicks-back-from-the-trace-while-the-slate-stays-supported'},
  'reload-draw':{body:[-2,5,-0.13],face:[-3,2,-0.13],feet:[-2,1],arm:[-2,4,0.11],board:[-1,3,0.2],rag:-0.14,hem:0.13,
    hands:[[49,108],[76,96]],rod:[30,118],cue:'the-measure-comes-back-from-the-floor-to-the-slate-lip'},
  'reload-latch':{body:[1,2,0.04],face:[-1,0,-0.055],feet:[0,0],arm:[0,0,-0.08],board:[1,0,-0.075],rag:0.15,hem:-0.12,
    hands:[[52,100],[80,92]],rod:[37,114],cue:'the-near-hand-reseats-the-measure-under-the-slate'},
  'retreat-cant':{body:[7,-3,0.17],face:[3,-1,0.11],feet:[5,10],arm:[0,-1,0.13],board:[1,-2,0.19],rag:-0.33,hem:-0.23,lift:true,
    hands:[[55,95],[86,85]],rod:[41,113],cue:'the-rear-foot-catches-the-board-before-the-front-foot-lifts'},
  'retreat-set':{body:[8,2,-0.08],face:[-1,0,-0.065],feet:[6,10],arm:[-1,0,-0.06],board:[0,1,-0.14],rag:-0.19,hem:-0.17,
    hands:[[54,101],[85,89]],rod:[39,114],cue:'the-front-heel-sets-as-the-measure-is-lowered'},
  'crown-recoil':{body:[4,3,0.12],face:[5,-4,0.29],feet:[0,2],arm:[1,0,0.075],board:[1,0,0.08],rag:0.25,hem:0.16,
    hands:[[53,100],[83,93]],rod:[34,117],hit:[74,53],cue:'the-sighted-cap-whips-back-above-the-level-slate'},
  'frame-recoil':{body:[-2,7,-0.19],face:[-4,2,-0.17],feet:[-3,2],arm:[-4,2,0.12],board:[-2,3,-0.24],rag:-0.25,hem:-0.21,
    hands:[[47,111],[72,101]],rod:[30,119],hit:[76,86],cue:'the-ribs-fold-over-the-slate-and-the-rod-lags-down'},
  'axle-recoil':{body:[1,5,0.065],face:[0,1,-0.07],feet:[-9,4],arm:[-2,-1,0.03],board:[0,-1,0.04],rag:0.22,hem:0.23,
    hands:[[49,102],[82,94]],rod:[31,114],hit:[54,122],cue:'the-front-knee-folds-before-the-slate-tilts'},
  'stagger-rock':{body:[-4,8,-0.25],face:[-4,3,-0.17],feet:[-4,9],arm:[-5,3,0.15],board:[-3,3,-0.31],rag:0.31,hem:0.24,
    hands:[[43,113],[71,105]],rod:[26,123],hit:[73,101],cue:'the-slate-and-weighted-cape-rock-in-opposite-directions'},
  'latch-break':{body:[2,6,0.095],face:[0,1,0.06],feet:[0,5],arm:[0,1,-0.13],board:[0,5,0.25],rag:-0.24,hem:-0.16,broken:true,
    hands:[[50,108],[80,99]],rod:[31,119],hit:[90,85],cue:'the-tablet-corner-splits-and-the-frame-stays-in-the-hand'},
  'broken-rest':{body:[3,3,0.045],face:[-1,0,-0.06],feet:[-1,3],arm:[0,1,-0.075],board:[0,3,0.2],rag:0.17,hem:0.18,broken:true,
    hands:[[51,102],[83,97]],rod:[35,116],cue:'the-damaged-wooden-frame-stays-hitched-to-the-bracer'},
};

function strip(image,a,b,size,base=leather,edge=bronze) {
  line(image,a,b,ink,size);
  line(image,a,b,base,size-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function stud(image,[x,y],r=3) {
  image.ellipse(x,y,r,r,ink);
  image.ellipse(x-1,y-1,r-1,r-1,wood);
  image.put(x-1,y-2,light);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function clothPart(body,layer,shape,anchor,tip,shift,angle) {
  const motion=follow(anchor,shift,[0,0,angle]), a=motion.to(anchor);
  transfer(layer,sources.idle,shape,motion);
  const supported=solidPoint(layer,a,7);
  line(layer,a,supported,cloth,3);
  const under=shift.to(anchor===capeRoot?[90,70]:[74,102]);
  strip(body,under,a,5,cloth,muted);
  return {anchor:a,tip:solidPoint(layer,motion.to(tip),8),layer:anchor===capeRoot?'back':'front'};
}

function boot(body,shift,dx,front,lift) {
  const a=front?[55,142]:[103,142], relative=front?[59,111]:[94,117];
  const n=pivot(a,[dx,lift?-4:0,dx*0.011]);
  strip(body,shift.to(front?[70,105]:[85,105]),n.to(relative),16,cloth,muted);
  transfer(body,sources.idle,front?nearLeg:farLeg,n);
  if (!lift) line(body,n.to([a[0]-6,143]),n.to([a[0]+3,143]),ink,2);
}

function slate(offhand,pose) {
  const hand=pose.hands[1], [dx,dy,angle]=pose.board;
  const motion=pivot(book,[hand[0]-book[0]+dx,hand[1]-book[1]+dy,angle]);
  const cut=pose.broken?[[83,73],[95,73],[97,85],[90,84],[88,82],[83,81]]:null;
  transfer(offhand,sources.idle,board,motion,cut);
  if (pose.broken) {
    const [x,y]=motion.to([86,80]);
    line(offhand,[x,y-4],[x-3,y+2],ink,2);
    line(offhand,[x-2,y],[x-3,y+6],pale,1);
  }
  line(offhand,hand,solidPoint(offhand,motion.to(book),6),wood,5);
  const tip=solidPoint(offhand,motion.to([67,83]),9);
  return {grip:hand,tip,kind:'survey-board',layer:'front'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),cape=plane(),hem=plane(),composed=plane();
  const shift=pivot(hip,pose.body);
  boot(body,shift,pose.feet[1],false,false);
  boot(body,shift,pose.feet[0],true,pose.lift);
  const looseCape=clothPart(body,cape,wool,capeRoot,[115,98],shift,pose.rag);
  const looseHem=clothPart(body,hem,paper,lap,[74,118],shift,pose.hem);
  transfer(body,sources.idle,torso,shift);
  const [grip,hold]=pose.hands;
  strip(body,shift.to([92,78]),hold,13,cloth,muted);
  transfer(body,sources.idle,sleeve,follow([94,79],shift,pose.arm));
  strip(body,shift.to([62,79]),grip,10,cloth,muted);
  transfer(body,sources.idle,[[48,95],[53,92],[57,92],[58,98],[56,102],[51,105],[47,101]],
    pivot(palm,[grip[0]-palm[0],grip[1]-palm[1],pose.body[2]]));
  stud(body,hold,4);
  stud(body,grip,4);
  strip(body,shift.to([78,66]),shift.to([75,57]),8,cloth,muted);
  transfer(body,sources.idle,head,follow(brow,shift,pose.face));
  const off=slate(offhand,pose);
  strip(weapon,grip,pose.rod,5,wood,bronze);
  const tip=solidPoint(weapon,pose.rod);
  const tick=[Math.round((3*grip[0]+tip[0])/4),Math.round((3*grip[1]+tip[1])/4)];
  weapon.put(tick[0]-1,tick[1]-1,gold);
  groundLayers([body,weapon,offhand,cape,hem]);
  for (const layer of [cape,body,hem,weapon,offhand]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,offhand,cape,hem,composed},{grip,tip,offhand:off,
    hit:pose.hit,orientation:pose.cue,weapon_order:'front',loose_layers:{cape:looseCape,hem:looseHem}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
