import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {follow,kite as p,material,seam} from './kite-normal-motion.mjs';

const core=[81,90], headRoot=[73,72], wingRoot=[88,76], foreRoot=[68,79], looseRoot=[91,89];
const hood=[[59,69],[63,65],[69,61],[74,60],[79,62],[82,65],[84,70],[83,75],[79,79],[72,80],
  [67,77],[62,75],[59,73]];
const bodyShape=[[68,78],[73,75],[83,76],[90,80],[94,86],[95,91],[91,98],[86,101],
  [79,102],[75,100],[68,97],[65,91],[65,85]];
const canopy=[[84,72],[90,67],[96,63],[102,60],[111,56],[118,53],[117,61],[114,68],[111,73],[107,78],
  [101,83],[95,83],[91,81],[87,79],[84,77]];
const handWing=[[51,76],[56,73],[61,72],[66,72],[70,74],[72,78],[68,81],[63,81],
  [59,79],[55,80],[51,79]];
const tape=[[88,86],[94,84],[101,87],[106,90],[109,94],[107,98],[103,96],[99,95],[96,95],[94,97],
  [98,100],[101,103],[98,106],[94,103],[90,102],[86,98]];
const shin=[[75,93],[80,94],[83,99],[82,104],[84,109],[86,113],[85,117],[81,117],[78,113],
  [77,108],[75,104],[73,100]];
const spur=[[61,87],[65,85],[69,86],[70,89],[68,92],[64,93],[61,94],[60,91]];
const poses={
  recoil:{tr:[4,-2,.14],head:[2,-1,.13],wing:[-.14,.26],foot:[2,-1],g:[67,88],el:[73,91],free:[92,88],tape:.19,
    cue:'the-thread-snaps-back-under-the-wings-after-the-low-shot'},
  'reload-draw':{tr:[-1,4,-.16],head:[-2,2,-.12],wing:[.31,-.14],foot:[-1,2],g:[66,96],el:[73,91],free:[77,88],tape:-.21,
    cue:'the-two-hands-recatch-the-thread-as-the-wings-fold'},
  'reload-latch':{tr:[1,1,-.05],head:[-1,0,-.06],wing:[.09,-.04],foot:[0,1],g:[65,92],el:[72,90],free:[80,87],tape:.13,
    cue:'the-small-catch-closes-before-the-wings-open'},
  'retreat-cant':{tr:[10,-5,.17],head:[-3,-1,-.17],wing:[-.24,.29],foot:[4,6],g:[72,87],el:[80,87],free:[94,83],tape:.34,
    cue:'the-large-wing-opens-first-and-the-body-clears-the-low-line'},
  'retreat-set':{tr:[8,1,-.07],head:[-2,0,-.07],wing:[.30,.07],foot:[3,5],g:[73,93],el:[80,92],free:[96,89],tape:.12,
    cue:'the-wings-close-partway-as-the-legs-settle-in-the-air'},
  'crown-recoil':{tr:[4,0,.10],head:[4,-3,.24],wing:[-.13,.05],foot:[0,3],g:[67,94],el:[74,91],free:[92,91],tape:-.13,hit:[77,67],
    cue:'the-hood-tips-back-before-the-large-wing-follows'},
  'frame-recoil':{tr:[-3,6,-.20],head:[-3,3,-.15],wing:[.26,.22],foot:[-3,3],g:[58,101],el:[65,96],free:[77,94],tape:.24,hit:[73,90],
    cue:'the-midsection-folds-and-the-wing-closes-over-the-thread'},
  'axle-recoil':{tr:[1,5,.06],head:[-1,0,-.08],wing:[.14,-.18],foot:[-6,6],g:[64,96],el:[73,93],free:[88,92],tape:.30,hit:[76,108],
    cue:'the-lower-leg-kicks-back-as-the-wings-steady-the-hover'},
  'stagger-rock':{tr:[-3,7,-.24],head:[-2,3,-.12],wing:[.32,.28],foot:[-4,6],g:[55,104],el:[66,100],free:[87,90],tape:.29,hit:[66,96],
    cue:'the-front-wing-spills-down-as-the-cord-goes-slack'},
};

function leg(body,shift,pose,front) {
  const hip=shift.to(front?[76,94]:[86,93]), offset=pose.foot[front?0:1],
    k=shift.to(front?[74+offset,105]:[86+offset,102]), toe=[k[0]+(front?0:2),Math.min(122,k[1]+8)];
  seam(body,hip,k,7,front?p.steel:p.bark,p.ridge);
  seam(body,k,toe,5,p.bark,p.ridge);
  const m=pivot([78,107],[toe[0]-82,toe[1]-113,front?pose.tr[2]:-pose.tr[2]]);
  transfer(body,sources.idle,shin,m);
}

function arm(body,from,el,c) {
  seam(body,from,el,8,p.steel,p.silver);
  material(body,sources.idle,from,el,[77,82],[70,87],2);
  seam(body,el,c,6,p.bark,p.ridge);
  body.ellipse(...c,3,3,p.ink);
  line(body,[c[0]-2,c[1]-1],[c[0]+1,c[1]-1],p.pale,1);
}

function loose(body,layer,shift,spec) {
  const t=follow(spec.joint,shift,[0,0,spec.angle]),a=t.to(spec.joint);
  transfer(layer,sources.idle,spec.shape,t);
  seam(layer,a,t.to(spec.fiber),4,p.olive,p.flax);
  if(spec.shape===canopy) {
    line(layer,t.to([106,70]),t.to([112,70]),p.olive,2);
    line(layer,t.to([103,74]),t.to([109,74]),p.light,2);
  }
  if(spec.shape===handWing) {
    line(layer,t.to([52,75]),t.to([57,76]),p.olive,2);
    line(layer,t.to([68,77]),t.to([71,77]),p.light,2);
  }
  seam(body,shift.to(spec.support),a,6,p.bark,p.ridge);
  return {anchor:a,tip:solidPoint(layer,t.to(spec.tip),8),layer:spec.side};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),wing=plane(),fore=plane(),ribbon=plane(),composed=plane();
  const shift=pivot(core,pose.tr),head=follow(headRoot,shift,pose.head);
  leg(body,shift,pose,false);
  leg(body,shift,pose,true);
  seam(body,shift.to([78,80]),shift.to([81,96]),14,p.steel,p.silver);
  transfer(body,sources.idle,bodyShape,shift);
  const waved=loose(body,wing,shift,{joint:wingRoot,angle:pose.wing[0],shape:canopy,fiber:[97,70],tip:[115,57],support:[83,84],side:'back'});
  const little=loose(body,fore,shift,{joint:foreRoot,angle:pose.wing[1],shape:handWing,fiber:[61,77],tip:[53,77],support:[73,81],side:'front'});
  const tail=loose(body,ribbon,shift,{joint:looseRoot,angle:pose.tape,shape:tape,fiber:[99,91],tip:[107,93],support:[87,92],side:'back'});
  arm(body,shift.to([72,83]),pose.el,pose.g);
  arm(body,shift.to([86,84]),shift.to([91,90]),pose.free);
  seam(body,shift.to([79,84]),head.to([74,77]),8,p.bark,p.ridge);
  transfer(body,sources.idle,hood,head);
  const g=pose.g,m=pivot([66,89],[g[0]-66,g[1]-89,pose.tr[2]]);
  transfer(weapon,sources.idle,spur,m);
  seam(weapon,g,m.to([62,90]),5,p.umber,p.tan);
  groundLayers([body,weapon,wing,fore,ribbon]);
  for(const l of [wing,ribbon,body,fore,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,wing,fore,ribbon,composed},{
    grip:g,tip:solidPoint(weapon,m.to([61,90]),6),hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{wing:waved,fore:little,ribbon:tail},
  });
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([id,pose])=>compose(id,pose))));
