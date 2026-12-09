import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const hips=[85,112], neck=[83,80], scarfRoot=[92,82], capeRoot=[96,109], green=0x45463a, wool=0x57574a;
const hood=[[71,68],[75,64],[82,61],[89,61],[94,65],[96,70],[97,75],[94,80],[89,85],
  [84,86],[79,84],[75,81],[72,76]];
const torso=[[73,88],[80,84],[88,82],[96,84],[102,89],[105,95],[106,101],[104,107],
  [101,112],[96,119],[89,120],[82,117],[77,113],[73,107],[72,99],[72,93]];
const front=[[62,118],[68,115],[76,116],[79,121],[77,126],[73,131],[69,137],[66,142],
  [61,143],[55,143],[53,141],[56,138],[60,135],[61,130],[60,124]];
const rear=[[89,117],[97,114],[103,117],[106,122],[105,129],[106,136],[110,140],[109,143],
  [102,143],[97,141],[96,137],[94,131],[92,126]];
const cloth=[[93,107],[97,105],[102,108],[106,112],[111,118],[114,125],[114,132],[111,133],
  [108,130],[105,127],[103,122],[99,119],[95,117]];
const wrap=[[90,80],[95,80],[99,82],[104,84],[106,88],[104,90],[101,89],[97,88],
  [94,86],[92,87],[89,85]];
const strapped=[[32,103],[36,100],[41,98],[46,94],[50,92],[55,94],[59,98],[63,100],[65,103],
  [64,108],[60,110],[55,112],[51,115],[46,116],[42,113],[38,109],[33,108]];
const hollow=[[36,64],[41,60],[46,58],[52,57],[57,59],[62,64],[67,67],[69,72],[67,76],
  [62,77],[57,75],[52,75],[46,77],[42,74],[38,71]];
const sleeve=[[94,90],[99,89],[103,91],[106,96],[106,101],[102,105],[98,105],[95,102],[93,96]];
const cuff=[[99,100],[104,100],[107,102],[107,106],[105,109],[101,109],[98,106],[98,102]];
const plans={
  recoil:{body:[4,-1,.16],face:[1,-2,.14],feet:[0,4],g:[103,102],spear:.24,flags:[.20,.22],spent:true,
    cue:'the-empty-shell-pitches-up-as-the-rear-hand-catches-the-shaft'},
  'reload-draw':{body:[-3,5,-.20],face:[-3,2,-.17],feet:[-3,2],g:[96,108],spear:-.21,flags:[-.23,-.22],spent:true,
    cue:'both-hands-draw-the-shaft-low-to-reset-the-shell'},
  'reload-latch':{body:[0,1,-.035],face:[-1,0,-.05],feet:[0,1],g:[101,104],spear:.06,flags:[.13,.11],
    cue:'both-grips-find-the-horizontal-line-and-the-shell-reseats'},
  'retreat-cant':{body:[7,-3,.21],face:[1,-1,.13],feet:[4,9],g:[108,102],spear:.21,flags:[-.25,-.27],lift:true,
    cue:'the-front-boot-lifts-and-the-spear-stays-behind-the-line'},
  'retreat-set':{body:[8,2,-.08],face:[-1,1,-.12],feet:[6,10],g:[108,111],spear:-.12,flags:[.19,.21],
    cue:'the-boot-plants-as-the-starting-grip-returns'},
  'crown-recoil':{body:[3,1,.10],face:[4,-5,.26],feet:[0,3],g:[104,105],spear:.14,flags:[.25,.13],
    hit:[90,75],cue:'hood-and-shoulders-pitch-back-while-both-hands-hold-the-spear'},
  'frame-recoil':{body:[-3,6,-.24],face:[-3,2,-.16],feet:[-3,3],g:[97,113],spear:-.25,flags:[-.22,.23],
    hit:[82,99],cue:'the-ribs-fold-over-the-shaft-and-the-shell-tilts-low'},
  'axle-recoil':{body:[1,5,.08],face:[0,1,-.08],feet:[-6,4],g:[101,110],spear:.09,flags:[.23,-.15],
    hit:[62,131],cue:'the-near-knee-sinks-under-the-spear-weight'},
  'stagger-rock':{body:[-5,7,-.25],face:[-2,3,-.21],feet:[-5,5],g:[94,116],spear:-.29,flags:[.28,.25],spent:true,
    hit:[80,110],cue:'the-shoulder-folds-and-the-empty-shell-drops-below-the-hands'},
};

function hanging(layer,body,shift,root,shape,tip,angle) {
  const t=attach(root,shift,[0,0,angle]),anchor=t.to(root);
  transfer(layer,sources.idle,shape,t);
  seam(layer,anchor,t.to([root[0]+4,root[1]+2]),5,p,green,wool);
  seam(body,shift.to([root[0]-3,root[1]-2]),anchor,7,p,p.fold,wool);
  return {anchor,tip:solidPoint(layer,t.to(tip),8),layer:'back'};
}

function hand(body,shift,el,grip,angle) {
  const s=shift.to(el),m=pivot([103,104],[grip[0]-103,grip[1]-104,angle]);
  seam(body,s,grip,8,p,p.fold,p.tan);
  transfer(body,sources.idle,sleeve,fit([[100,92],[103,104]],[s,grip]));
  transfer(body,sources.idle,cuff,m);
  seam(body,grip,[grip[0]+1,grip[1]+1],5,p,p.wood,p.gold);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),cape=plane(),scarf=plane(),composed=plane(),shift=pivot(hips,k.body),face=attach(neck,shift,k.face);
  const [l,r]=k.feet,f=pivot([61,143],[l,k.lift?-6:0,l*.015]),b=pivot([104,143],[r,0,-r*.014]);
  seam(body,shift.to([78,113]),f.to([67,124]),13,p);
  seam(body,shift.to([92,114]),b.to([100,123]),13,p,p.wood,p.tan);
  transfer(body,sources.idle,rear,b);transfer(body,sources.idle,front,f);
  line(body,b.to([100,143]),b.to([109,143]),p.ink,1);
  if(!k.lift) line(body,f.to([54,143]),f.to([65,143]),p.ink,1);
  const ribbon=hanging(scarf,body,face,scarfRoot,wrap,[104,87],k.flags[0]);
  const hem=hanging(cape,body,shift,capeRoot,cloth,[112,129],k.flags[1]);
  seam(body,shift.to([87,90]),shift.to([88,112]),17,p);
  transfer(body,sources.idle,torso,shift);
  const g=k.g,m=pivot([102,104],[g[0]-102,g[1]-104,-k.spear]),support=m.to([74,104]);
  hand(body,shift,[100,92],g,k.body[2]);
  hand(body,shift,[81,88],support,k.body[2]);
  seam(body,shift.to([85,90]),face.to([85,83]),8,p);
  transfer(body,sources.idle,hood,face);
  const tipSeat=m.to([59,104]),bar=m.to([112,104]),a=k.spent?[62,73]:[60,104],
    cone=pivot(a,[tipSeat[0]-a[0],tipSeat[1]-a[1],-k.spear+(k.spent?.13:0)]);
  seam(weapon,tipSeat,bar,5,p,p.wood,p.gold);
  line(weapon,m.to([64,103]),m.to([69,103]),p.pale,1);
  transfer(weapon,k.spent?sources.release:sources.idle,k.spent?hollow:strapped,cone);
  seam(weapon,tipSeat,cone.to(k.spent?[59,73]:[58,104]),5,p,p.wood,p.tan);
  groundLayers([body,weapon,cape,scarf]);
  for(const l of [scarf,cape,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,scarf,cape,composed},{
    grip:g,tip:solidPoint(weapon,cone.to(k.spent?[37,67]:[34,105]),8),hit:k.hit,orientation:k.cue,
    weapon_order:'front',support,loose_layers:{scarf:ribbon,cape:hem},
  });
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,k])=>paint(id,k))));
