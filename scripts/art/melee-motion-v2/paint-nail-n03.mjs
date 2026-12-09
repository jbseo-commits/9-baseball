import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const frame=[95,113], joint=[73,113], curtainRoot=[111,104];
const iron=0x584137, rim=0xb28965, lining=0x554448;
const chassis=[[50,104],[57,93],[64,85],[73,80],[82,78],[94,78],[104,76],[114,79],
  [124,84],[132,90],[134,96],[130,101],[125,105],[118,108],[114,113],[104,119],
  [96,123],[84,124],[77,124],[67,122],[59,117],[53,112]];
const casingPanel=[[91,96],[98,96],[106,100],[111,105],[112,111],[108,117],
  [104,121],[99,123],[94,120],[91,114]];
const rail=[[67,80],[72,74],[82,73],[91,69],[101,69],[109,74],[114,77],[111,81],
  [101,78],[94,76],[84,78],[76,81]];
const reservoir=[[101,85],[104,78],[110,74],[118,73],[125,75],[131,80],[130,88],[125,93],
  [118,94],[110,92],[106,89]];
const hinge=[[63,101],[69,99],[75,100],[82,103],[84,108],[81,114],[75,119],[69,120],
  [63,116],[62,110]];
const piston=[[13,139],[20,135],[31,130],[43,126],[51,122],[60,118],[69,113],[75,110],
  [79,111],[77,117],[70,121],[64,125],[57,125],[51,130],[42,132],[36,136],[24,139],[16,142]];
const curtain=[[107,100],[112,97],[121,96],[127,97],[128,103],[132,108],[134,112],
  [137,117],[143,123],[142,126],[136,126],[131,121],[130,127],[128,133],[124,132],
  [120,128],[118,127],[115,133],[112,130],[108,125],[107,118],[105,112]];
const feet=[
  {root:[74,116],hinge:[72,128],foot:[72,139],image:[[63,129],[69,125],[75,126],[79,130],[80,136],[77,140],[65,141],[61,138],[62,133]]},
  {root:[97,118],hinge:[96,130],foot:[96,142],image:[[87,131],[94,126],[101,126],[106,132],[107,140],[103,144],[88,144],[84,141],[85,136]]},
  {root:[122,115],hinge:[127,127],foot:[130,139],image:[[122,130],[128,126],[135,127],[140,132],[141,137],[138,142],[126,143],[120,139],[120,135]]},
];
const poses={
  recoil:{body:[3,-2,.10],tip:.23,toes:[0,2,3],cloth:.17,
    cue:'the-low-stake-flexes-up-at-the-joint-after-the-floor-trap-fires'},
  'reload-draw':{body:[-2,5,-.17],tip:.42,toes:[-2,1,3],cloth:-.16,
    cue:'the-stake-swings-under-the-rim-while-the-casing-sinks'},
  'reload-latch':{body:[0,1,-.045],tip:.06,toes:[0,1,2],cloth:.10,
    cue:'the-front-piston-extends-and-settles-beside-the-seam'},
  'retreat-cant':{body:[7,-3,.18],tip:.32,toes:[4,7,8],cloth:-.20,lift:true,
    cue:'the-nearest-foot-lifts-and-the-stake-clears-the-ground'},
  'retreat-set':{body:[7,2,-.075],tip:.05,toes:[6,8,9],cloth:.18,
    cue:'the-near-foot-plants-and-the-front-piston-lowers'},
  'crown-recoil':{body:[3,0,.13],tip:.21,toes:[0,2,4],cloth:.18,
    hit:[93,77],cue:'the-front-rail-tips-back-over-the-planted-feet'},
  'frame-recoil':{body:[-3,5,-.22],tip:.20,toes:[-3,1,4],cloth:-.20,
    hit:[86,105],cue:'the-loaded-pinion-compresses-under-the-armored-rim'},
  'axle-recoil':{body:[1,5,.065],tip:.25,toes:[-8,2,3],cloth:.23,
    hit:[65,135],cue:'the-near-stone-pad-splays-as-the-piston-draws-back'},
  'stagger-rock':{body:[-4,7,-.25],tip:.28,toes:[-5,3,4],cloth:.21,
    hit:[83,115],cue:'the-stake-folds-as-the-half-arch-settles-over-the-rear-mount'},
};

function stoneFoot(body,shift,k,i) {
  const f=feet[i],dx=k.toes[i],dy=i===0&&k.lift?-6:0,m=pivot(f.foot,[dx,dy,dx*.012]);
  const toe=m.to(f.foot),q=shift.to(f.hinge),knuckle=[q[0]+Math.round(dx/2),Math.min(toe[1]-5,q[1]+dy)];
  seam(body,shift.to(f.root),knuckle,i===1?12:10,p,iron,rim);
  seam(body,knuckle,toe,8,p,p.fold,lining);
  transfer(body,sources.idle,f.image,fit([f.hinge,f.foot],[knuckle,toe]));
  if(i===1) line(body,[toe[0]-6,143],[toe[0]+7,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),cloth=plane(),composed=plane(),shift=pivot(frame,k.body);
  for(const i of [2,0,1]) stoneFoot(body,shift,k,i);
  const d=attach(curtainRoot,shift,[0,0,k.cloth]),anchor=d.to(curtainRoot);
  transfer(cloth,sources.idle,curtain,d);
  seam(cloth,anchor,d.to([119,106]),7,p,iron,lining);
  seam(body,shift.to([65,111]),shift.to([107,110]),12,p,p.fold,iron);
  seam(body,shift.to([108,101]),shift.to([117,119]),11,p,iron,lining);
  transfer(body,sources.idle,casingPanel,attach([102,109],shift,[12,1,-.10]));
  seam(body,shift.to([109,104]),anchor,7,p,p.wood,p.tan);
  transfer(body,sources.idle,chassis,shift,curtain);
  transfer(body,sources.idle,reservoir,shift);
  transfer(body,sources.idle,rail,shift);
  const g=shift.to(joint),m=pivot(joint,[g[0]-joint[0],g[1]-joint[1],k.tip]);
  seam(body,shift.to([86,109]),g,12,p,iron,rim);
  transfer(body,sources.idle,hinge,shift);
  transfer(weapon,sources.idle,piston,m);
  seam(weapon,g,m.to([62,119]),8,p,iron,rim);
  if(name==='crown-recoil') [135,136,137].forEach(y=>body.erase(87,y));
  if(name==='frame-recoil') [136,137].forEach(y=>body.erase(87,y));
  if(name==='axle-recoil') body.erase(87,140);
  if(name==='stagger-rock') [140,141].forEach(y=>body.erase(88,y));
  groundLayers([body,weapon,cloth]);
  for(const l of [cloth,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,curtain:cloth,composed},{grip:g,tip:solidPoint(weapon,m.to([17,139]),7),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{curtain:{anchor,tip:solidPoint(cloth,d.to([125,129]),8),layer:'back'}}});
}
process.stdout.write(JSON.stringify(Object.entries(poses).map(([id,k])=>paint(id,k))));
