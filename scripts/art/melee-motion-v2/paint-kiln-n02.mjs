import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {clay as p, fit, follow, seam} from './kiln-normal-motion.mjs';

const core=[87,126], neck=[59,118], tailRoot=[105,125];
const bodyShape=[[60,121],[68,117],[77,115],[87,115],[97,118],[104,122],[107,126],[106,130],
  [101,134],[93,132],[88,130],[81,133],[75,133],[69,130],[65,128],[61,126]];
const folded=[[40,106],[45,104],[52,102],[59,99],[64,98],[68,103],[76,103],[80,105],[80,109],
  [85,110],[85,114],[80,116],[83,121],[78,123],[74,123],[76,126],[70,128],[65,125],[63,130],
  [56,128],[50,124],[48,121],[44,118],[42,112]];
const spread=[[43,82],[48,79],[53,75],[58,76],[61,70],[67,67],[70,71],[71,77],[75,81],[82,77],
  [87,79],[86,85],[82,90],[93,92],[92,98],[88,102],[81,103],[90,108],[87,111],[82,111],[82,114],
  [75,114],[72,117],[66,116],[60,114],[55,113],[50,108],[46,105],[47,99],[51,96],[46,91]];
const muzzleFolded=[[33,108],[39,105],[45,106],[49,106],[53,109],[51,113],[47,116],[42,115],
  [38,114],[34,113],[33,111]];
const muzzleOpen=[[33,82],[38,80],[43,81],[48,83],[51,83],[56,86],[57,91],[53,93],[49,92],
  [44,89],[39,88],[35,87],[32,85]];
const tail=[[103,121],[107,120],[113,123],[119,128],[125,129],[131,130],[135,128],[137,125],
  [138,128],[136,130],[133,132],[127,134],[121,133],[114,131],[109,129],[104,129]];
const legs=[
  {hip:[61,125],knee:[54,131],toe:[42,140],shade:true,shape:[[48,132],[53,129],[58,130],[56,134],[52,138],[46,141],[41,141],[39,139],[42,137]]},
  {hip:[72,125],knee:[72,132],toe:[66,143],shape:[[69,127],[75,125],[79,128],[77,132],[74,136],[72,140],[73,142],[68,143],[65,141],[64,139],[67,135]]},
  {hip:[95,125],knee:[98,130],toe:[96,139],shade:true,shape:[[93,126],[99,126],[102,131],[101,135],[98,138],[95,139],[93,137],[95,133]]},
  {hip:[101,123],knee:[107,131],toe:[109,142],shape:[[100,122],[104,122],[109,125],[111,130],[112,135],[115,139],[115,141],[111,143],[106,142],[107,139],[104,135],[101,130]]},
];
const motions={
  recoil:{body:[3,-1,.10],head:[-1,-2,.08],leg:[0,1,2,3],tail:.20,open:true,
    cue:'the-open-rosette-tips-up-after-the-shard-releases'},
  'reload-draw':{body:[-2,3,-.13],head:[-3,4,-.13],leg:[-2,-1,0,1],tail:-.23,
    cue:'the-spent-lip-closes-as-the-front-shoulder-folds'},
  'reload-latch':{body:[0,0,.02],head:[0,0,-.10],leg:[0,0,0,0],tail:.12,
    cue:'the-plates-settle-low-and-the-neck-aligns-over-the-front-foot'},
  'retreat-cant':{body:[7,-3,.17],head:[-1,-1,-.14],leg:[2,5,7,8],tail:-.24,lift:true,
    cue:'the-tail-curves-up-as-the-front-foot-lifts-and-the-rosette-tucks'},
  'retreat-set':{body:[7,1,-.08],head:[-2,1,.13],leg:[5,6,8,9],tail:.18,
    cue:'the-front-foot-lands-while-the-tucked-rosette-stays-left'},
  'crown-recoil':{body:[3,0,.08],head:[3,-5,.23],leg:[0,0,1,2],tail:-.16,open:true,hit:[53,105],
    cue:'the-rosette-yaws-back-ahead-of-the-ribs'},
  'frame-recoil':{body:[-2,4,-.14],head:[-3,2,-.16],leg:[-1,-2,0,2],tail:.25,hit:[81,122],
    cue:'the-spine-folds-and-the-petals-lower-over-the-neck'},
  'axle-recoil':{body:[1,4,.06],head:[1,1,-.05],leg:[-5,-6,2,4],tail:-.17,hit:[69,132],
    cue:'the-front-toes-splay-and-the-rest-of-the-pair-remains-loaded'},
  'stagger-rock':{body:[-4,4,-.24],head:[-2,3,.14],leg:[-5,-2,2,4],tail:.24,hit:[82,126],
    cue:'the-neck-dips-while-the-other-legs-widen-before-recovery'},
};

function paw(art,shift,f,k,i) {
  const dx=k.leg[i], lift=k.lift&&i===1?-5:0;
  const form=pivot(f.toe,[dx,lift,dx*.014]),toe=form.to(f.toe),[x,y]=shift.to(f.knee);
  const knee=[x+Math.round(dx/3),y+lift];
  seam(art,shift.to(f.hip),knee,9,f.shade?p.shadow:p.outer,f.shade?p.outer:p.ochre);
  seam(art,knee,toe,6,f.shade?p.shadow:p.outer,p.tan);
  transfer(art,sources.idle,f.shape,fit([f.knee,f.toe],[knee,toe]));
  if(i===3||i===1&&!k.lift) line(art,[toe[0]-2,143],[toe[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),tailLayer=plane(),composed=plane(), shift=pivot(core,k.body);
  const head=follow(neck,shift,k.head), curl=follow(tailRoot,shift,[0,0,k.tail]);
  for(const i of [0,2,3,1]) paw(body,shift,legs[i],k,i);
  const anchor=curl.to(tailRoot);
  seam(body,shift.to([101,124]),anchor,7,p.outer,p.tan);
  transfer(tailLayer,sources.idle,tail,curl);
  seam(tailLayer,anchor,curl.to([109,125]),5,p.outer,p.ochre);
  seam(body,shift.to([73,124]),shift.to([101,125]),12,p.burnt,p.fired);
  transfer(body,sources.idle,bodyShape,shift);
  const h=k.open?follow([66,109],head,[-2,7,-.03]):head;
  const grip=h.to(k.open?[53,89]:[47,109]);
  seam(body,shift.to([70,124]),head.to([62,119]),12,p.burnt,p.ochre);
  transfer(body,k.open?sources.release:sources.idle,k.open?spread:folded,h);
  seam(body,h.to(k.open?[60,93]:[54,115]),grip,6,p.shadow,p.ochre);
  transfer(weapon,k.open?sources.release:sources.idle,k.open?muzzleOpen:muzzleFolded,h);
  seam(weapon,grip,h.to(k.open?[47,86]:[43,109]),5,p.outer,p.lip);
  groundLayers([tailLayer,body,weapon]);
  for(const part of [tailLayer,body,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,tail:tailLayer,composed},{grip,tip:solidPoint(weapon,h.to(k.open?[35,83]:[34,109]),7),
    hit:k.hit,orientation:k.cue,weapon_order:'front',
    loose_layers:{tail:{anchor,tip:solidPoint(tailLayer,curl.to([134,129]),8),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(motions).map(([name,k])=>paint(name,k))));
