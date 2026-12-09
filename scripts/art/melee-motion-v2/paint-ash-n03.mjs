import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const center=[84,119], neck=[65,107], hornRoot=[60,91], tuftRoot=[99,109];
const hide=0x5c4947, grain=0x746366, ivory=0xe1d0b7;
const head=[[51,100],[52,95],[56,91],[61,88],[68,89],[74,92],[79,97],[78,105],[75,110],
  [70,115],[64,115],[59,112],[55,108],[51,106]];
const mane=[[57,91],[62,87],[69,86],[75,89],[83,93],[88,99],[89,107],[83,114],[78,119],
  [72,119],[67,114],[62,111],[58,106],[56,98]];
const torso=[[68,110],[75,102],[84,100],[91,103],[98,106],[105,110],[108,117],[108,125],
  [104,130],[98,133],[91,131],[85,133],[78,131],[72,126],[68,120]];
const tail=[[96,105],[100,104],[104,106],[108,109],[111,108],[114,108],[114,112],[110,117],
  [107,119],[104,117],[102,118],[99,114],[97,110]];
const upright=[[52,89],[53,84],[55,80],[59,76],[63,74],[70,73],[73,74],[70,77],[66,80],[64,85],
  [63,90],[60,94],[56,94],[53,92]];
const lowered=[[48,111],[49,106],[51,102],[55,98],[59,95],[64,93],[67,92],[68,93],[65,97],
  [62,102],[59,107],[58,112],[55,116],[51,116],[49,114]];
const chestFur=[[58,108],[62,107],[66,107],[70,111],[73,115],[76,117],[78,120],[78,125],
  [75,130],[72,133],[70,130],[68,126],[65,124],[65,120],[61,119],[59,115]];
const charm=[[58,114],[62,111],[67,111],[72,115],[73,120],[71,126],[67,128],[62,127],[59,124],[58,119]];
const legs=[
  {h:[66,114],k:[62,128],p:[62,142],patch:[[58,123],[63,122],[66,126],[66,131],[65,136],[64,141],[60,143],[58,141],[59,136]]},
  {h:[75,115],k:[73,129],p:[74,143],patch:[[70,122],[76,121],[80,126],[80,132],[78,137],[78,141],[75,143],[71,143],[69,141],[70,137]]},
  {h:[91,116],k:[88,129],p:[90,140],patch:[[87,122],[91,121],[95,125],[95,130],[93,137],[91,141],[88,141],[86,139],[87,134]]},
  {h:[103,114],k:[103,127],p:[109,142],patch:[[98,119],[103,118],[108,123],[108,129],[108,134],[111,139],
    [111,142],[107,143],[103,143],[102,140],[103,136],[101,130]]},
];
const poses={
  recoil:{body:[3,0,.15],head:[0,1,.12],feet:[0,1,2,3],horn:.13,tail:-.20,low:true,
    cue:'the-front-hoof-unloads-after-the-horn-lowers-to-the-floor'},
  'reload-draw':{body:[-3,4,-.19],head:[-2,3,-.20],feet:[-3,-2,1,2],horn:-.13,tail:.22,low:true,
    cue:'the-bent-front-knees-gather-under-the-throat'},
  'reload-latch':{body:[0,1,-.03],head:[-1,0,.04],feet:[0,0,0,1],horn:.08,tail:-.14,
    cue:'the-horn-lifts-and-the-front-hooves-set-square'},
  'retreat-cant':{body:[7,-3,.20],head:[1,-1,.16],feet:[4,4,7,9],horn:.15,tail:-.27,lift:true,
    cue:'one-forehoof-lifts-as-the-hindquarters-take-the-weight'},
  'retreat-set':{body:[8,2,-.075],head:[-2,1,-.13],feet:[6,7,8,10],horn:-.09,tail:.18,
    cue:'the-near-hoof-sets-before-the-neck-returns-low'},
  'crown-recoil':{body:[3,1,.10],head:[2,-5,.28],feet:[0,1,1,3],horn:.19,tail:.22,
    hit:[60,91],cue:'the-neck-rears-and-the-horn-tips-back-before-the-mane-follows'},
  'frame-recoil':{body:[-3,6,-.22],head:[-3,3,-.19],feet:[-3,-2,1,3],horn:-.17,tail:-.23,low:true,
    hit:[83,110],cue:'the-neck-and-ribs-fold-while-the-hind-hooves-stay-down'},
  'axle-recoil':{body:[1,5,.08],head:[0,1,-.07],feet:[-6,-4,2,4],horn:.10,tail:.25,
    hit:[66,131],cue:'the-front-hoof-splays-as-the-body-takes-the-load'},
  'stagger-rock':{body:[-5,7,-.26],head:[-3,4,-.23],feet:[-5,-3,3,5],horn:-.21,tail:.26,low:true,
    hit:[78,119],cue:'the-head-dips-and-the-other-three-legs-square-the-body'},
};

function paw(body,shift,f,k,i) {
  const dx=k.feet[i],lift=k.lift&&i===1?-6:0,t=pivot(f.p,[dx,lift,dx*.013]),to=t.to(f.p),[x,y]=shift.to(f.k),
    knee=[x+Math.round(dx/3)+(i===1?(k.low?-4:2):0),y+lift],near=i%2===1;
  seam(body,shift.to(f.h),knee,near?10:8,p,near?hide:p.shade,near?grain:p.raised);
  seam(body,knee,to,near?7:6,p,p.fold,p.tan);
  transfer(body,sources.idle,f.patch,fit([f.k,f.p],[knee,to]));
  if(i===3||i===1&&!k.lift) line(body,[to[0]-2,143],[to[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),tuft=plane(),composed=plane(),shift=pivot(center,k.body),
    face=attach(neck,shift,k.head);
  for(const i of [0,2,3,1]) paw(body,shift,legs[i],k,i);
  const tipPose=attach(tuftRoot,shift,[0,0,k.tail]),anchor=tipPose.to(tuftRoot);
  transfer(tuft,sources.idle,tail,tipPose);
  seam(tuft,anchor,tipPose.to([106,110]),5,p,hide,grain);
  seam(body,shift.to([94,111]),anchor,8,p,hide,grain);
  seam(body,shift.to([76,116]),shift.to([101,120]),16,p,hide,grain);
  transfer(body,sources.idle,torso,shift);
  seam(body,shift.to([73,115]),face.to([66,108]),13,p,hide,grain);
  const shoulderFur=attach([68,117],shift,[k.low?-2:0,k.low?1:0,k.body[2]*.32]);
  transfer(body,sources.idle,chestFur,shoulderFur,charm);
  transfer(body,sources.idle,mane,face,upright);
  transfer(body,sources.idle,head,face,upright);
  transfer(body,sources.idle,charm,attach([66,119],shift,[0,0,k.head[2]*.55]));
  const g=face.to(hornRoot),a=k.low?[55,113]:hornRoot,m=pivot(a,[g[0]-a[0],g[1]-a[1],k.horn]);
  seam(body,face.to([62,96]),g,7,p,hide,grain);
  transfer(weapon,k.low?sources.release:sources.idle,k.low?lowered:upright,m);
  seam(weapon,g,m.to(k.low?[54,111]:[58,87]),5,p,p.wood,ivory);
  groundLayers([body,weapon,tuft]);
  for(const l of [tuft,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,tuft,composed},{grip:g,tip:solidPoint(weapon,m.to(k.low?[65,94]:[69,74]),9),
    hit:k.hit,orientation:k.cue,weapon_order:'front',
    loose_layers:{tuft:{anchor,tip:solidPoint(tuft,tipPose.to([111,111]),7),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,k])=>paint(name,k))));
