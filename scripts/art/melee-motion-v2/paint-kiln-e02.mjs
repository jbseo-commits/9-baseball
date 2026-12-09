import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, ash=0x47383b, wood=0x554038;
const dull=0x645152, brass=0xba8c5e, bronze=0x936a49, stone=0x9b827a, chalk=0xc2ae96;
const waist=[87,101], neck=[89,52], knot=[97,47], apronPin=[84,92];
const cowl=[[83,49],[84,45],[88,43],[92,42],[96,44],[99,47],[99,52],[96,54],[93,55],
  [89,58],[85,56],[82,54],[82,50]];
const chest=[[84,58],[91,55],[96,57],[101,62],[102,68],[101,77],[100,86],[102,94],[99,102],
  [92,107],[86,102],[82,98],[77,96],[78,85],[79,75],[82,66]];
const handLeather=[[83,76],[89,75],[94,78],[94,82],[91,86],[87,88],[83,86],[82,82]];
const apronShape=[[78,90],[83,89],[89,90],[90,97],[89,103],[90,111],[89,118],[92,125],[89,128],
  [84,128],[80,125],[74,128],[73,124],[74,119],[76,112],[73,109],[75,103]];
const tassel=[[96,44],[100,44],[104,46],[108,48],[110,53],[108,56],[105,53],[101,53],[98,51],[96,47]];
const nearLeg=[[73,107],[78,107],[83,110],[80,117],[76,122],[75,128],[75,137],[74,142],
  [67,144],[58,144],[57,142],[62,139],[65,136],[66,129],[67,122],[69,116]];
const farLeg=[[90,106],[97,105],[101,111],[101,119],[103,126],[105,132],[108,138],[108,143],
  [101,144],[96,144],[94,140],[97,137],[98,132],[94,126],[93,120],[90,115]];
const handleHead=[[52,37],[55,35],[61,36],[65,34],[69,31],[75,30],[80,30],[83,32],[85,37],[85,42],
  [82,46],[77,49],[73,49],[72,53],[68,52],[67,48],[63,46],[60,43],[54,42],[51,40]];
const openHead=[[28,52],[33,50],[40,50],[43,46],[49,44],[54,44],[61,45],[66,47],[68,50],[71,50],
  [72,54],[69,57],[65,57],[62,62],[58,63],[51,63],[46,61],[42,58],[35,57],[30,56]];

const poses={
  recoil:{body:[2,0,0.115],head:[2,-2,0.11],feet:[0,3],hands:[[82,87],[67,72]],hammer:[53,64,-0.1],ribbon:0.26,apron:-0.12,empty:true,cue:'the-empty-peen-kicks-up-as-the-front-hand-absorbs-the-recoil'},
  'reload-draw':{body:[-2,3,-0.13],head:[-2,2,-0.13],feet:[-1,0],hands:[[80,94],[67,86]],hammer:[55,71,0.16],ribbon:-0.17,apron:0.15,empty:true,cue:'the-peen-drops-below-head-height-while-the-nail-is-reseated'},
  'reload-latch':{body:[0,1,-0.055],head:[0,1,-0.04],feet:[0,0],hands:[[83,90],[72,72]],hammer:[65,58,-0.08],ribbon:0.13,apron:-0.09,cue:'the-handed-grip-returns-to-the-upright-loaded-peen'},
  'retreat-cant':{body:[8,-2,0.18],head:[2,-1,0.10],feet:[5,11],hands:[[92,86],[82,64]],hammer:[69,52,-0.12],ribbon:-0.38,apron:-0.30,lift:true,cue:'the-rear-leg-pulls-back-and-the-peen-rises-to-clear-the-floor'},
  'retreat-set':{body:[7,2,-0.075],head:[-1,1,-0.04],feet:[7,10],hands:[[91,91],[71,75]],hammer:[56,64,0.06],ribbon:-0.20,apron:-0.18,cue:'the-front-boot-sets-while-the-peen-settles-forward'},
  'crown-recoil':{body:[3,3,0.13],head:[6,-4,0.33],feet:[0,2],hands:[[87,90],[72,69]],hammer:[60,54,-0.15],ribbon:0.23,apron:0.09,hit:[93,47],cue:'the-hood-whips-to-the-right-while-the-hammer-stays-left'},
  'frame-recoil':{body:[-2,6,-0.20],head:[-4,2,-0.16],feet:[-4,3],hands:[[79,98],[66,89]],hammer:[47,76,0.08],ribbon:0.20,apron:-0.25,hit:[85,75],cue:'the-waist-folds-and-both-hands-pull-the-shaft-across-the-apron'},
  'axle-recoil':{body:[2,5,0.06],head:[0,1,-0.07],feet:[-10,3],hands:[[86,94],[75,74]],hammer:[63,60,0.06],ribbon:0.15,apron:0.25,hit:[63,122],cue:'the-front-knee-drops-while-the-upper-hand-keeps-the-peen-above-it'},
  'stagger-rock':{body:[-4,8,-0.25],head:[-4,3,-0.22],feet:[-5,8],hands:[[79,99],[64,87]],hammer:[48,74,0.27],ribbon:-0.27,apron:0.26,hit:[80,91],cue:'the-peen-rolls-sideways-as-the-apron-slips-across-the-knee'},
  'latch-break':{body:[1,6,0.08],head:[1,0,0.09],feet:[-2,5],hands:[[86,93],[70,78]],hammer:[55,65,0.16],ribbon:0.25,apron:-0.13,broken:true,hit:[57,55],cue:'the-nail-socket-chips-and-leaves-a-split-in-the-solid-peen'},
  'broken-rest':{body:[3,4,0.035],head:[0,0,-0.07],feet:[-1,4],hands:[[87,94],[74,79]],hammer:[61,62,0.21],ribbon:-0.19,apron:0.16,broken:true,cue:'the-chipped-peen-is-held-low-with-both-hands-on-the-shaft'},
};

function timber(image,a,b,width,material=wood,edge=bronze) {
  line(image,a,b,ink,width);
  line(image,a,b,material,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function anchored(point,shift,[u,v,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+u,y-point[1]+v,angle]);
}

function layered(body,image,points,base,tip,shift,angle) {
  const swing=anchored(base,shift,[0,0,angle]), grip=swing.to(base);
  transfer(image,sources.idle,points,swing);
  line(image,grip,solidPoint(image,grip,7),leather,3);
  const collar=shift.to(base===knot?[94,49]:[84,88]);
  timber(body,collar,grip,5,ash,dull);
  return {anchor:grip,tip:solidPoint(image,swing.to(tip),6),layer:base===knot?'back':'front'};
}

function planted(body,angle,dx,front,shift,lift) {
  const shoe=front?[68,142]:[103,142], knee=front?[74,117]:[97,116];
  const tr=pivot(shoe,[dx,lift?-4:0,angle]);
  timber(body,shift.to(front?[83,103]:[95,101]),tr.to(knee),13,ash,dull);
  transfer(body,sources.idle,front?nearLeg:farLeg,tr);
  if (!lift) line(body,tr.to([shoe[0]-5,143]),tr.to([shoe[0]+3,143]),ink,2);
}

function gripHand(body,shoulder,end) {
  const elbow=[Math.round((shoulder[0]+end[0])/2)-1,Math.round((shoulder[1]+end[1])/2)+3];
  timber(body,shoulder,elbow,10,ash,dull);
  timber(body,elbow,end,7,leather,bronze);
  transfer(body,sources.idle,handLeather,pivot([87,82],[end[0]-87,end[1]-82,0.08]));
  body.ellipse(...end,3,3,ink);
  body.ellipse(end[0]-1,end[1]-1,2,2,bronze);
  body.put(end[0]-1,end[1]-2,brass);
}

function armHammer(weapon,pose) {
  const [x,y,angle]=pose.hammer,[hold,support]=pose.hands, base=pose.empty?[58,58]:[74,47];
  const turn=pivot(base,[x-base[0],y-base[1],angle]), head=turn.to(base);
  const cut=pose.broken?[[49,31],[60,32],[67,36],[67,39],[64,40],[62,43],[49,46]]:null;
  const foot=[hold[0]+3,hold[1]+6];
  timber(weapon,foot,hold,5,leather,bronze);
  timber(weapon,hold,support,5,leather,bronze);
  timber(weapon,support,head,5,leather,bronze);
  transfer(weapon,pose.empty?sources.release:sources.idle,pose.empty?openHead:handleHead,turn,cut);
  if (pose.broken) {
    const [x,y]=turn.to([65,39]);
    line(weapon,[x,y-4],[x+3,y+3],ink,2);
    line(weapon,[x+2,y-4],[x+4,y+1],stone,1);
  }
  const tip=solidPoint(weapon,turn.to(pose.empty?[32,53]:pose.broken?[68,37]:[54,39]),7);
  return {grip:hold,tip,shaft:[foot,hold,support,head]};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),ribbon=plane(),apron=plane(),composed=plane();
  const shift=pivot(waist,pose.body), hood=anchored(neck,shift,pose.head);
  const [f,r]=pose.feet;
  planted(body,r*0.005,r,false,shift,false);
  planted(body,f*0.008,f,true,shift,pose.lift);
  const hair=layered(body,ribbon,tassel,knot,[108,52],hood,pose.ribbon);
  const apronRig=layered(body,apron,apronShape,apronPin,[85,122],shift,pose.apron);
  gripHand(body,shift.to([84,69]),pose.hands[1]);
  gripHand(body,shift.to([97,73]),pose.hands[0]);
  transfer(body,sources.idle,chest,shift);
  timber(body,shift.to([91,64]),hood.to([89,55]),8,ash,dull);
  transfer(body,sources.idle,cowl,hood);
  if (name==='stagger-rock') body.erase(91,86);
  if (name==='latch-break') body.erase(103,88);
  const {grip,tip,shaft}=armHammer(weapon,pose);
  const spans=pose.hands.flatMap(([x,y])=>[y-1,y,y+1].flatMap(row=>{
    const points=[x-1,x,x+1].filter(col=>weapon.has(col,row)&&body.has(col,row));
    return points.length?[[row,points[0],points.at(-1)+1]]:[];
  }));
  groundLayers([body,weapon,ribbon,apron]);
  for (const part of [ribbon,body,apron]) transfer(composed,part.albedo);
  const visible=plane();
  transfer(visible,weapon.albedo);
  for (const [row,start,end] of spans) for(let x=start;x<end;x++) visible.erase(x,row);
  transfer(composed,visible.albedo);
  return exportPose(name,{body,weapon,ribbon,apron,composed},{grip,tip,shaft,hands:pose.hands,
    weapon_occluded_spans:spans,hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{ribbon:hair,apron:apronRig}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
