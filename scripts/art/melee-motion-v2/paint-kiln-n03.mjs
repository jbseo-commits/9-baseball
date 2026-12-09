import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {clay as p, fit, follow, seam} from './kiln-normal-motion.mjs';

const core=[83,115], neckRoot=[66,103], tasselRoot=[62,102];
const torso=[[69,101],[76,93],[84,88],[91,90],[97,97],[103,102],[106,110],[106,118],[103,123],[96,126],
  [90,125],[84,129],[76,126],[73,120],[69,116],[67,108]];
const helm=[[45,96],[50,91],[57,86],[63,83],[66,77],[69,79],[70,83],[68,88],[71,91],[72,96],[69,99],
  [64,103],[59,105],[54,108],[49,107],[46,105],[44,101]];
const collar=[[57,95],[63,93],[69,95],[74,101],[78,106],[76,112],[71,116],[66,114],[63,109],[59,105]];
const tail=[[101,107],[106,106],[111,109],[115,112],[116,117],[112,119],[108,116],[104,114]];
const fringe=[[60,101],[64,101],[64,104],[61,109],[62,113],[61,116],[58,115],[57,112],[58,109],[59,106]];
const shoe=[[59,128],[62,125],[66,126],[69,130],[68,134],[67,138],[62,142],
  [57,143],[54,141],[55,137],[56,134],[57,130]];
const claw=[[42,103],[46,99],[50,99],[54,98],[58,100],[60,103],[59,106],[54,109],[50,110],[46,110],[44,108]];
const loadedLimb=[[73,114],[75,117],[73,121],[70,125],[68,128],[65,130],[63,131],[60,129],
  [61,125],[64,121],[68,117],[71,115]];
const liftSleeve=[[56,103],[60,102],[63,106],[66,109],[70,108],[72,111],[71,115],[67,117],
  [61,116],[58,112],[56,109]];
const feet=[
  {hip:[75,118],knee:[75,128],toe:[81,138],base:[[72,122],[76,122],[80,126],[83,132],[83,137],[80,141],[77,141],[76,137],[76,133],[74,130]]},
  {hip:[87,116],knee:[90,127],toe:[93,141],base:[[86,121],[91,121],[94,126],[95,132],[96,136],[96,141],[92,143],[89,142],[88,140],[91,137],[90,132],[88,129]]},
  {hip:[100,117],knee:[103,129],toe:[109,143],base:[[98,118],[102,116],[106,121],[108,128],[108,133],[112,137],[115,141],[113,143],[107,143],[103,142],[104,138],[103,132],[101,128]]},
];
const plans={
  recoil:{body:[3,-2,.13],head:[1,-4,.23],steps:[-1,2,3],knee:[66,110],front:[55,108],tilt:-.12,tassel:.15,lifted:true,
    cue:'the-launched-clay-leaves-the-hoof-raised-as-the-torso-returns'},
  'reload-draw':{body:[-3,4,-.19],head:[-3,3,-.24],steps:[-6,0,2],knee:[61,119],front:[47,127],tilt:.14,tassel:-.20,
    cue:'the-foreleg-folds-back-to-the-ground-under-the-arched-neck'},
  'reload-latch':{body:[0,1,.03],head:[-1,0,-.08],steps:[-1,1,1],knee:[67,122],front:[64,138],tilt:-.03,tassel:.12,
    cue:'the-ceramic-shoe-plants-again-before-the-shoulders-level'},
  'retreat-cant':{body:[9,-3,.23],head:[-1,-1,.16],steps:[4,6,8],knee:[71,119],front:[70,126],tilt:.15,tassel:-.25,
    cue:'the-front-hoof-withdraws-and-the-back-leg-pushes'},
  'retreat-set':{body:[10,3,-.12],head:[-2,2,-.17],steps:[6,8,10],knee:[82,124],front:[76,138],tilt:-.12,tassel:.19,
    cue:'the-withdrawn-ceramic-shoe-sets-under-the-neck'},
  'crown-recoil':{body:[2,0,.10],head:[1,-5,.25],steps:[0,1,2],knee:[64,119],front:[61,137],tilt:.02,tassel:.32,
    hit:[57,90],cue:'the-muzzle-rears-as-the-neck-strap-follows-the-pull'},
  'frame-recoil':{body:[-2,5,-.21],head:[-3,2,-.15],steps:[-2,-1,3],knee:[60,118],front:[55,135],tilt:.16,tassel:-.20,
    hit:[79,111],cue:'the-saddle-dips-forward-and-the-shoe-controls-the-weight'},
  'axle-recoil':{body:[1,5,.08],head:[-1,2,-.08],steps:[-4,0,4],knee:[62,125],front:[56,138],tilt:.27,tassel:.22,
    hit:[62,128],cue:'the-fore-knee-folds-inside-the-splayed-boot'},
  'stagger-rock':{body:[-4,6,-.24],head:[-2,4,-.22],steps:[-4,-1,5],knee:[60,121],front:[51,138],tilt:.23,tassel:-.25,
    hit:[70,118],cue:'the-neck-and-saddle-pitch-over-the-front-shoe-before-recovery'},
};

function foot(body,shift,f,dx,i) {
  const form=pivot(f.toe,[dx,0,dx*.015]),toe=form.to(f.toe),[x,y]=shift.to(f.knee);
  const kn=[x+Math.round(dx/3),y];
  seam(body,shift.to(f.hip),kn,9,i===0?p.shadow:p.outer,i===0?p.outer:p.ochre);
  seam(body,kn,toe,7,p.burnt,p.tan);
  transfer(body,sources.idle,f.base,fit([f.knee,f.toe],[kn,toe]));
  if(i===2) line(body,form.to([106,143]),form.to([113,143]),p.ink,1);
  if(i===0) {
    seam(body,[toe[0]-1,toe[1]-4],[toe[0]-2,toe[1]+1],6,p.shadow,p.outer);
    line(body,[toe[0]-4,toe[1]+2],[toe[0]+1,toe[1]+2],p.ink,1);
  }
}

function fore(body,weapon,shift,k) {
  const {knee,front}=k, shoulder=shift.to([70,113]), to=k.lifted?[53,104]:[62,133];
  seam(body,shoulder,knee,10,p.outer,p.ochre);
  seam(body,knee,front,8,p.burnt,p.fired);
  if(k.lifted) transfer(body,sources.release,liftSleeve,fit([[67,114],[59,106]],[knee,front]));
  else transfer(body,sources.idle,loadedLimb,fit([[71,117],[63,129]],[shoulder,front]));
  const shoePose=pivot(to,[front[0]-to[0],front[1]-to[1],k.tilt]);
  transfer(weapon,k.lifted?sources.release:sources.idle,k.lifted?claw:shoe,shoePose);
  seam(weapon,front,shoePose.to(k.lifted?[48,105]:[60,136]),5,p.outer,p.ochre);
  return {grip:front,tip:solidPoint(weapon,shoePose.to(k.lifted?[43,105]:[58,140]),6)};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),strap=plane(),composed=plane(),shift=pivot(core,k.body);
  const head=follow(neckRoot,shift,k.head),swing=follow(tasselRoot,head,[0,0,k.tassel]);
  for(const i of [0,2,1]) foot(body,shift,feet[i],k.steps[i],i);
  seam(body,shift.to([76,109]),shift.to([98,115]),16,p.burnt,p.tan);
  transfer(body,sources.idle,torso,shift);
  transfer(body,sources.idle,tail,shift);
  seam(body,shift.to([77,109]),head.to([65,105]),13,p.burnt,p.ochre);
  transfer(body,sources.idle,collar,head);
  transfer(body,sources.idle,helm,head);
  const anchor=swing.to(tasselRoot);
  seam(body,head.to([63,100]),anchor,6,p.shadow,p.tan);
  transfer(strap,sources.idle,fringe,swing);
  seam(strap,anchor,swing.to([60,110]),4,p.leather,p.ochre);
  const weaponRig=fore(body,weapon,shift,k);
  groundLayers([strap,body,weapon]);
  for(const part of [strap,body,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,strap,composed},{...weaponRig,hit:k.hit,orientation:k.cue,
    weapon_order:'front',loose_layers:{strap:{anchor,tip:solidPoint(strap,swing.to([59,114]),6),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([name,k])=>paint(name,k))));
