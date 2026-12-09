import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, timber=0x554038;
const bronze=0x936a49, brass=0xba8c5e, light=0xe0b47e, linen=0xd9c5a6;
const red=0x66363c, darkRed=0x392229, russet=0x834644;

const hips=[82,108], cowl=[80,49], rightShoulder=[89,65], armRoot=[72,76], bracket=[96,29];
const details=[[68,57],[78,52],[86,54],[93,61],[95,71],[94,83],[97,94],[97,105],
  [88,118],[79,121],[69,114],[62,103],[60,91],[63,80],[62,69]];
const head=[[66,50],[69,40],[76,37],[84,39],[90,46],[89,54],[84,61],[78,64],[71,60],[67,56]];
const rack=[[79,45],[83,34],[86,26],[92,19],[102,19],[106,23],[107,27],[107,32],[105,35],
  [100,35],[97,28],[91,28],[88,34],[85,46]];
const freeArm=[[82,60],[90,61],[95,65],[94,74],[89,81],[84,85],[80,80],[83,72]];
const gripArm=[[66,67],[72,64],[77,71],[77,78],[74,84],[71,90],[65,88],[61,87],[61,80]];
const frontLeg=[[67,111],[75,107],[79,113],[76,123],[74,132],[74,139],[69,144],[56,144],[56,140],
  [62,137],[66,124]];
const rearLeg=[[80,107],[89,106],[93,114],[95,126],[97,135],[102,140],[102,144],[91,144],[89,140],
  [87,132],[83,124],[79,115]];
const waistClosed=[[59,94],[64,90],[71,91],[75,96],[77,102],[80,108],[79,113],[73,115],
  [65,114],[57,111],[54,107],[55,101]];
const waistOpen=[[49,53],[53,49],[60,49],[68,54],[74,54],[79,59],[80,66],[76,72],[73,77],
  [66,78],[58,76],[52,71],[49,66]];
const topBell=[[91,31],[93,28],[96,28],[99,31],[100,36],[99,39],[93,40],[90,38],[90,35]];
const robe=[[80,88],[86,89],[94,94],[97,102],[101,112],[106,122],[109,133],[105,136],
  [99,134],[91,132],[87,136],[82,130],[78,123],[74,115],[72,103],[75,95]];

const poses={
  recoil:{torso:[3,1,0.08],head:[1,-2,0.08],hand:[-3,-6,0.15],bell:[1,-7,0.25],
    step:[0,0],rag:-0.14,thread:-4,raised:true,clear:[65,90],cue:'the-mouth-rolls-down-after-the-outgoing-resonance'},
  'reload-draw':{torso:[-1,2,-0.06],head:[-2,0,-0.08],hand:[-4,-7,-0.15],bell:[-5,-4,-0.19],
    step:[0,0],rag:0.12,thread:3,raised:true,cue:'the-holder-catches-the-lip-to-set-the-bell-back-in-place'},
  'reload-latch':{torso:[1,1,0.045],head:[1,1,0.05],hand:[-2,-2,0.09],bell:[0,0,-0.07],
    step:[-1,0],rag:-0.055,thread:2,cue:'the-mouthed-bell-returns-to-the-waist-stop'},
  'retreat-cant':{torso:[6,-4,0.12],head:[3,-2,0.13],hand:[2,-4,0.18],bell:[4,-4,0.16],
    step:[10,4],lift:true,rag:0.18,thread:-6,cue:'a-light-front-foot-raises-under-the-lagging-fabric'},
  'retreat-set':{torso:[6,0,-0.055],head:[-1,0,-0.06],hand:[3,0,-0.115],bell:[3,1,-0.10],
    step:[12,4],rag:-0.21,thread:4,cue:'the-rear-foot-settles-before-the-held-bell-stops'},
  'crown-recoil':{torso:[4,3,0.1],head:[6,-5,0.25],hand:[1,-2,0.15],bell:[4,2,0.12],
    step:[0,1],rag:0.13,thread:-7,hit:[76,45],cue:'the-cowl-and-small-top-bell-pitch-back-together'},
  'frame-recoil':{torso:[2,8,-0.12],head:[-4,3,-0.13],hand:[-7,1,0.30],bell:[-6,-3,0.33],
    step:[-2,2],rag:-0.18,thread:5,hit:[78,83],raised:true,cue:'the-shoulder-folds-over-the-tilted-waist-bell'},
  'axle-recoil':{torso:[-3,7,0.08],head:[-2,0,-0.12],hand:[0,1,-0.09],bell:[0,4,-0.11],
    step:[-8,3],rag:0.14,thread:4,clear:[59,96],hit:[68,127],cue:'a-forward-knee-buckles-and-the-fabric-falls-across-it'},
  'stagger-rock':{torso:[4,8,-0.16],head:[4,-2,-0.17],hand:[-6,2,0.25],bell:[-3,-9,0.33],
    step:[-4,4],rag:-0.19,thread:-7,hit:[83,99],raised:true,cue:'the-bell-and-cowl-swing-to-opposite-sides-of-the-planted-foot'},
  'latch-break':{torso:[3,8,0.095],head:[-4,2,-0.10],hand:[-6,4,0.16],bell:[-3,5,0.26],
    step:[-3,3],rag:0.17,thread:6,hit:[69,96],broken:true,cue:'the-waist-bell-lip-cracks-and-hangs-lower-in-the-hand'},
  'broken-rest':{torso:[2,5,0.045],head:[-2,1,-0.04],hand:[-3,3,0.10],bell:[-2,4,0.20],
    step:[-2,2],rag:-0.10,thread:4,broken:true,cue:'the-cracked-lip-stays-under-the-original-mount'},
};

function strap(image,a,b,width) {
  line(image,a,b,ink,width);
  line(image,a,b,timber,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],bronze,1);
}

function clasp(image,[x,y],r=3) {
  image.ellipse(x,y,r,r,ink);
  image.ellipse(x-1,y-1,r-1,r-1,timber);
  image.put(x-1,y-2,brass);
}

function hem(image,body,motion,pose) {
  const knot=[84,96],a=motion.to(knot);
  const swing=pivot(knot,[a[0]-knot[0],a[1]-knot[1],pose.rag]);
  transfer(image,sources.idle,robe,swing);
  strap(image,a,swing.to([87,105]),5);
  strap(body,motion.to([85,88]),a,6);
  return {anchor:a,tip:solidPoint(image,swing.to([99,129]),7),layer:'back'};
}

function tail(image,body,motion,wind) {
  const a=motion.to([102,47]),[x,y]=a;
  const b=[x+2,y+11],c=[x+3+wind,y+29];
  image.poly([a,[x+3,y-1],[b[0]+2,b[1]],[c[0]+3,c[1]-6],c,[c[0]-3,c[1]-7],
    [b[0]-3,b[1]],[x-1,y+3]],darkRed);
  line(image,a,b,red,3);
  line(image,b,c,russet,2);
  line(image,[x-1,y+1],[b[0]-1,b[1]-2],0xa67c52,1);
  strap(body,motion.to([93,43]),a,5);
  return {anchor:a,tip:solidPoint(image,c),layer:'back'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),cape=plane(),ribbon=plane(),composed=plane();
  const shift=pivot(hips,pose.torso);
  const waist=shift.to(hips),neck=shift.to(cowl),shoulder=shift.to(rightShoulder);
  const front=pivot([67,141],[pose.step[0],pose.lift?-6:0,pose.step[0]*0.006]);
  const back=pivot([94,142],[pose.step[1],0,0]);
  strap(body,waist,front.to([70,124]),12);
  strap(body,waist,back.to([90,121]),13);
  transfer(body,sources.idle,frontLeg,front);
  transfer(body,sources.idle,rearLeg,back);
  line(body,back.to([91,143]),back.to([101,143]),ink,1);
  const fingers=shift.to(armRoot);
  const [ax,ay,armTurn]=pose.hand;
  const hand=pivot(armRoot,[fingers[0]-armRoot[0]+ax,fingers[1]-armRoot[1]+ay,armTurn+pose.torso[2]]);
  strap(body,shoulder,hand.to([69,83]),9);
  strap(body,shift.to([78,63]),neck,8);
  const hoop=[[104,27],[106,37],[103,47],[98,55],[91,62]].map(shift.to);
  for (let i=1;i<hoop.length;i++) strap(body,hoop[i-1],hoop[i],5);
  transfer(body,sources.idle,details,shift,waistClosed);
  transfer(body,sources.idle,rack,shift);
  transfer(body,sources.idle,freeArm,shift);
  transfer(body,sources.idle,gripArm,hand,waistClosed);
  transfer(body,sources.idle,head,pivot(cowl,[neck[0]-cowl[0]+pose.head[0],neck[1]-cowl[1]+pose.head[1],pose.head[2]+pose.torso[2]]));

  const key=pose.raised?[74,66]:[71,97];
  const handStop=hand.to(pose.raised?[71,81]:[69,92]);
  const [dx,dy,angle]=pose.bell;
  const grip=[handStop[0]+dx,handStop[1]+dy];
  const swing=pivot(key,[grip[0]-key[0],grip[1]-key[1],angle+pose.torso[2]]);
  const bite=pose.broken?[[53,105],[61,105],[62,109],[59,114],[51,115]]:null;
  transfer(weapon,pose.raised?sources.released:sources.idle,pose.raised?waistOpen:waistClosed,swing,bite);
  strap(body,handStop,grip,7);
  clasp(weapon,grip);
  if (pose.broken) {
    const p=swing.to([62,108]);
    line(weapon,p,[p[0]-2,p[1]+6],ink,4);
    line(weapon,p,[p[0]-1,p[1]+4],linen,2);
  }
  const tip=solidPoint(weapon,swing.to(pose.raised?[57,67]:[71,111]),6);

  const pin=shift.to(bracket);
  const bell=pivot(bracket,[pin[0]-bracket[0],pin[1]-bracket[1],pose.thread*0.03]);
  strap(offhand,pin,bell.to([96,35]),5);
  transfer(offhand,sources.idle,topBell,bell);
  clasp(body,pin);
  const lift={grip:pin,tip:solidPoint(offhand,bell.to([97,39]),3),kind:'hanging-bell',layer:'front'};
  const looseCape=hem(cape,body,shift,pose);
  const looseRibbon=tail(ribbon,body,shift,pose.thread);
  if (pose.clear) body.erase(...pose.clear);
  groundLayers([body,weapon,offhand,cape,ribbon]);
  for (const layer of [cape,ribbon,body,weapon,offhand]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,offhand,cape,ribbon,composed},{grip,tip,offhand:lift,
    hit:pose.hit?shift.to(pose.hit):undefined,orientation:pose.cue,weapon_order:'front',
    loose_layers:{cape:looseCape,ribbon:looseRibbon}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
