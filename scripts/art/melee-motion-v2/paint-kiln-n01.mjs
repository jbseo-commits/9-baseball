import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {clay as p, fit, follow, seam} from './kiln-normal-motion.mjs';

const core=[80,116], crown=[51,120], tailRoot=[104,111];
const shell=[[56,113],[57,107],[62,101],[66,97],[72,93],[74,89],[81,87],[89,87],[95,90],
  [100,93],[104,95],[107,103],[107,114],[104,122],[100,128],[92,132],[79,132],[70,131],
  [60,127],[57,123]];
const head=[[40,116],[42,111],[47,108],[51,109],[56,112],[59,118],[58,124],[53,127],
  [45,126],[41,123],[39,120]];
const idleJaw=[[43,122],[49,122],[54,122],[57,124],[56,128],[52,131],[46,131],[42,129],[41,126]];
const openJaw=[[39,129],[45,131],[51,131],[54,129],[58,127],[60,129],[57,132],[51,134],
  [43,134],[39,133],[36,131]];
const tail=[[101,109],[105,106],[110,102],[116,98],[121,95],[125,90],[127,87],[126,95],[123,102],
  [118,106],[112,109],[107,114],[104,118],[99,116]];
const legs=[
  {hip:[60,120],knee:[58,130],toe:[54,140],shade:true,shape:[[53,126],[58,124],[63,127],[60,132],[56,138],[53,140],[51,138],[52,133]]},
  {hip:[66,126],knee:[60,133],toe:[54,143],shape:[[61,126],[66,127],[65,132],[62,137],[59,141],[54,143],[50,143],[49,141],[54,137],[56,131]]},
  {hip:[91,126],knee:[91,133],toe:[89,141],shade:true,shape:[[86,128],[92,127],[97,130],[96,135],[94,141],[89,143],[85,142],[86,136]]},
  {hip:[100,124],knee:[106,133],toe:[110,143],shape:[[98,122],[104,122],[109,127],[112,134],[115,138],[117,142],
    [111,143],[105,143],[101,141],[102,137],[100,133],[97,128]]},
];
const keys={
  recoil:{body:[4,-2,.13],head:[-1,-4,-.18],steps:[0,1,1,2],tail:-.17,jaw:.14,open:true,
    cue:'the-jaw-hangs-open-as-the-tall-pot-rolls-back-after-the-low-bead'},
  'reload-draw':{body:[-2,2,-.17],head:[-3,4,-.14],steps:[-2,-2,1,1],tail:.30,jaw:.06,open:true,
    cue:'the-round-head-reaches-down-before-the-body-pulls-the-jaw-shut'},
  'reload-latch':{body:[0,1,.01],head:[-1,1,-.02],steps:[0,-1,0,0],tail:-.11,jaw:-.12,
    cue:'the-lower-jaw-seats-and-the-front-foot-braces-under-the-pot'},
  'retreat-cant':{body:[8,-2,.20],head:[3,-1,.18],steps:[3,4,8,9],tail:-.20,jaw:.09,lift:true,
    cue:'one-short-front-leg-lifts-while-the-pot-settles-toward-the-rear'},
  'retreat-set':{body:[8,1,-.05],head:[-2,1,-.14],steps:[6,7,9,10],tail:.16,jaw:-.04,
    cue:'the-raised-leg-lands-and-the-shell-settles-forward'},
  'crown-recoil':{body:[2,1,.07],head:[1,-5,-.28],steps:[0,0,1,2],tail:.25,jaw:-.12,hit:[51,111],
    cue:'the-head-flinches-up-and-out-as-the-ceramic-weight-lags'},
  'frame-recoil':{body:[-2,5,-.18],head:[-2,2,.16],steps:[-2,-1,1,2],tail:-.16,jaw:.10,hit:[69,110],
    cue:'the-pot-tilts-over-a-bent-front-shoulder'},
  'axle-recoil':{body:[0,4,.08],head:[-1,3,.10],steps:[-7,-5,2,4],tail:.25,jaw:-.06,hit:[56,132],
    cue:'the-front-legs-flatten-and-the-rear-legs-take-the-load'},
  'stagger-rock':{body:[-4,5,-.24],head:[-3,3,.22],steps:[-5,-6,0,5],tail:.27,jaw:.22,open:true,hit:[78,120],
    cue:'the-pot-and-the-head-dip-as-the-rear-legs-fan-out'},
};

function foot(body,shift,leg,key,i) {
  const dx=key.steps[i], dy=key.lift&&i===1?-5:0;
  const lower=pivot(leg.toe,[dx,dy,dx*.014]),toe=lower.to(leg.toe), h=shift.to(leg.hip),[x,y]=shift.to(leg.knee);
  const knee=[x+Math.round(dx/3),y+dy];
  seam(body,h,knee,11,leg.shade?p.shadow:p.outer,leg.shade?p.outer:p.ochre);
  seam(body,knee,toe,7,leg.shade?p.shadow:p.burnt,leg.shade?p.outer:p.tan);
  transfer(body,sources.idle,leg.shape,fit([leg.knee,leg.toe],[knee,toe]));
  if(i===3) line(body,lower.to([105,143]),lower.to([114,143]),p.ink,1);
  if(i===1&&!key.lift) line(body,lower.to([49,143]),lower.to([58,143]),p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),ribbon=plane(),composed=plane(),shift=pivot(core,k.body),
    jaw=follow(crown,shift,k.head), rear=follow(tailRoot,shift,[0,0,k.tail]);
  for(const i of [0,2,3,1]) foot(body,shift,legs[i],k,i);
  const soft=[[57,116],[66,111],[77,111],[89,113],[98,112],[103,115],[105,122],[103,129],
    [99,132],[87,133],[78,132],[70,133],[61,129],[58,123]];
  body.poly(soft.map(shift.to),p.ink);
  body.poly([[59,117],[72,113],[88,115],[99,114],[103,119],[103,126],[99,130],[87,131],
    [76,130],[65,130],[60,125]].map(shift.to),p.burnt);
  line(body,shift.to([66,127]),shift.to([78,129]),p.outer,2);
  transfer(body,sources.idle,shell,shift);
  const anchor=rear.to(tailRoot);
  seam(body,shift.to([98,116]),anchor,7,p.burnt,p.outer);
  transfer(ribbon,sources.idle,tail,rear);
  seam(ribbon,anchor,rear.to([112,105]),6,p.outer,p.ochre);
  const pads=[[54,117],[61,118],[64,121],[63,126],[58,128],[53,126],[51,123]].map(jaw.to);
  body.poly(pads,p.ink);
  seam(body,shift.to([61,119]),jaw.to([55,122]),8,p.outer,p.fired);
  line(body,jaw.to([55,121]),jaw.to([58,120]),p.ochre,1);
  transfer(body,sources.idle,head,jaw);
  const root=jaw.to([53,125]);
  seam(body,jaw.to([52,121]),root,6,p.shadow,p.tan);
  const mouth=follow([53,125],jaw,[0,0,k.jaw]);
  if (k.open) {
    const lower=follow([53,130],mouth,[0,-5,k.jaw]);
    transfer(weapon,sources.release,openJaw,lower);
    seam(weapon,root,lower.to([48,132]),5,p.burnt,p.ochre);
  } else {
    transfer(weapon,sources.idle,idleJaw,mouth);
    seam(weapon,root,mouth.to([48,128]),5,p.outer,p.ochre);
  }
  groundLayers([body,weapon,ribbon]);
  for(const layer of [ribbon,body,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,tail:ribbon,composed},{grip:root,tip:solidPoint(weapon,mouth.to([44,128]),12),
    hit:k.hit,orientation:k.cue,weapon_order:'front',
    loose_layers:{tail:{anchor,tip:solidPoint(ribbon,rear.to([124,92]),9),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([name,k])=>paint(name,k))));
