import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const hips=[88,113], neck=[59,105], foliage=[102,108], stalk=[112,121], bark=0x694d3a, green=0x444829, leaf=0x68713e;
const jacket=[[52,100],[60,93],[66,87],[72,88],[79,93],[87,95],[97,97],[105,102],[111,107],
  [115,115],[111,122],[104,128],[95,128],[86,130],[76,128],[68,124],[61,119],[55,113],[52,106]];
const head=[[28,97],[34,92],[42,88],[46,83],[49,81],[53,79],[56,79],[56,84],[61,85],[64,87],
  [66,90],[62,94],[57,98],[51,104],[44,106],[39,106],[33,104],[29,103]];
const throat=[[48,99],[52,96],[57,94],[62,92],[66,93],[69,96],[70,101],[68,105],[66,110],
  [63,113],[58,112],[54,109],[52,106],[49,104]];
const bud=[[64,79],[69,73],[73,70],[81,68],[89,71],[96,75],[100,80],[102,88],[100,96],[95,104],
  [89,110],[83,111],[78,107],[73,102],[69,95],[65,90],[63,85]];
const bowl=[[62,78],[67,76],[73,73],[82,72],[87,74],[88,68],[86,63],[82,58],[77,55],[77,52],
  [84,51],[91,53],[99,57],[105,65],[108,73],[108,80],[105,88],[104,94],[99,98],[93,102],
  [86,103],[79,99],[73,93],[69,89],[64,85],[61,82]];
const trail=[[96,105],[101,102],[107,104],[112,108],[117,111],[120,116],[118,121],[115,120],[111,117],
  [108,118],[110,123],[107,125],[102,122],[99,118],[97,113]];
const tail=[[110,116],[115,116],[120,118],[124,122],[129,122],[134,124],[140,128],[141,133],
  [138,132],[134,129],[129,129],[124,128],[119,127],[115,125],[112,121]];
const limbs=[
 {h:[54,115],k:[52,127],p:[42,142],g:true,a:[[46,125],[50,119],[56,118],[58,121],[57,127],[53,132],[49,137],[47,140],[42,143],[37,143],[36,140],[39,137],[43,134]]},
 {h:[68,119],k:[63,128],p:[61,139],a:[[62,121],[67,119],[71,123],[69,129],[67,133],[66,137],[61,140],[58,138],[59,133],[60,129]]},
 {h:[91,116],k:[91,130],p:[87,143],g:true,a:[[87,115],[93,115],[98,120],[98,126],[96,133],[94,138],[91,143],[85,143],[82,141],[84,137],[86,131],[85,124]]},
 {h:[108,118],k:[114,130],p:[123,141],a:[[105,117],[112,118],[116,123],[119,129],[123,135],[127,139],[126,142],[121,142],[118,139],[116,135],[112,132],[108,128]]},
];
const plans={
  recoil:{body:[4,-2,.14],head:[1,-2,-.15],feet:[0,1,2,4],g:[93,100],bank:-.11,rag:[.22,.18],open:true,
    cue:'the-empty-husk-tips-up-as-the-four-feet-catch-the-weight'},
  'reload-draw':{body:[-3,5,-.19],head:[-4,2,-.16],feet:[-3,-2,1,2],g:[89,108],bank:.22,rag:[-.21,.23],open:true,
    cue:'the-low-shoulder-brings-the-open-husk-back-under-the-branch'},
  'reload-latch':{body:[0,1,.025],head:[-1,0,-.055],feet:[0,0,1,1],g:[89,100],bank:-.08,rag:[.12,-.13],
    cue:'the-lid-folds-down-and-the-near-forefoot-sets'},
  'retreat-cant':{body:[7,-3,.22],head:[0,-1,-.16],feet:[4,4,7,9],g:[97,97],bank:.18,rag:[-.23,-.28],lift:true,
    cue:'one-forefoot-lifts-as-the-husk-stays-locked-on-one-shoulder'},
  'retreat-set':{body:[8,2,-.085],head:[-2,1,.13],feet:[6,7,8,10],g:[96,105],bank:-.09,rag:[.19,.18],
    cue:'the-forefoot-lands-and-the-top-of-the-husk-returns-left'},
  'crown-recoil':{body:[3,1,.09],head:[5,-5,.29],feet:[0,1,1,3],g:[92,102],bank:.18,rag:[.26,.13],
    hit:[53,91],cue:'the-snout-lifts-with-the-husk-fixed-low-on-the-shoulder'},
  'frame-recoil':{body:[-3,6,-.23],head:[-3,2,-.18],feet:[-3,-2,1,3],g:[85,109],bank:.25,rag:[.24,-.24],
    hit:[76,112],cue:'the-front-shoulder-falls-and-the-husk-tilts-over-the-ribs'},
  'axle-recoil':{body:[1,5,.08],head:[0,1,-.07],feet:[-6,-4,1,4],g:[92,106],bank:.12,rag:[-.12,.28],
    hit:[48,132],cue:'the-front-paw-splays-as-the-hindquarters-take-the-weight'},
  'stagger-rock':{body:[-4,7,-.27],head:[-3,3,-.20],feet:[-5,-3,2,5],g:[84,111],bank:.31,rag:[.26,.26],open:true,
    hit:[75,117],cue:'the-loose-lid-pitches-forward-as-the-body-catches-itself'},
};

function foot(body,shift,f,k,i) {
  const dx=k.feet[i],lift=k.lift&&i===0?-6:0,t=pivot(f.p,[dx,lift,dx*.014]),to=t.to(f.p),[x,y]=shift.to(f.k),
    bend=[x+Math.round(dx/3),y+lift];
  seam(body,shift.to(f.h),bend,f.g?13:10,p,f.g?bark:p.shade,f.g?p.tan:p.raised);
  seam(body,bend,to,f.g?9:7,p,f.g?bark:p.wood,f.g?p.gold:p.tan);
  transfer(body,sources.idle,f.a,fit([f.k,f.p],[bend,to]));
  if(i===2||i===0&&!k.lift) line(body,[to[0]-3,143],[to[0]+2,143],p.ink,1);
}

function hanging(out,body,shift,root,shape,tip,angle) {
  const t=attach(root,shift,[0,0,angle]),anchor=t.to(root);
  transfer(out,sources.idle,shape,t);
  seam(out,anchor,t.to([root[0]+5,root[1]+3]),5,p,green,leaf);
  seam(body,shift.to([root[0]-3,root[1]-1]),anchor,7,p,p.wood,p.tan);
  return {anchor,tip:solidPoint(out,t.to(tip),8),layer:'back'};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),leaves=plane(),runner=plane(),composed=plane(),shift=pivot(hips,k.body),
    face=attach(neck,shift,k.head);
  for(const i of [1,3,2,0]) foot(body,shift,limbs[i],k,i);
  seam(body,shift.to([61,111]),shift.to([106,115]),19,p,bark,p.tan);
  transfer(body,sources.idle,jacket,shift,bud);
  const mantle=hanging(leaves,body,shift,foliage,trail,[116,115],k.rag[0]);
  const fringe=hanging(runner,body,shift,stalk,tail,[138,130],k.rag[1]);
  const chest=shift.to([67,109]),chin=face.to([55,101]);
  seam(body,chest,chin,12,p,bark,p.tan);
  transfer(body,sources.idle,throat,fit([[57,100],[67,107]],[chin,chest]));
  transfer(body,sources.idle,head,face);
  const a=k.open?[93,96]:[88,99],g=k.g,t=pivot(a,[g[0]-a[0],g[1]-a[1],k.bank]);
  seam(body,shift.to([87,113]),g,12,p,bark,p.gold);
  transfer(weapon,k.open?sources.release:sources.idle,k.open?bowl:bud,t);
  seam(weapon,g,t.to(k.open?[89,95]:[86,103]),6,p,bark,p.tan);
  groundLayers([body,weapon,leaves,runner]);
  for(const l of [runner,leaves,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,leaves,tail:runner,composed},{grip:g,tip:solidPoint(weapon,t.to(k.open?[82,53]:[82,70]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{leaves:mantle,tail:fringe}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([name,k])=>paint(name,k))));
