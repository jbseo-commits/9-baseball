import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const center=[80,118], lamp=[99,101], skin=0x756160, stone=0x57574a, sheen=0x87716d, teal=0x486e65;
const rails=[[45,117],[50,110],[57,105],[58,101],[58,97],[61,97],[65,100],[71,102],[72,98],
  [70,92],[73,92],[79,95],[85,101],[89,102],[92,99],[96,101],[102,106],[107,111],[107,117],
  [103,123],[95,126],[86,130],[78,128],[71,129],[64,126],[57,125],[51,121]];
const side=[[89,106],[93,104],[99,105],[104,109],[108,114],[109,120],[105,123],[100,124],[93,123],[90,119],[88,114]];
const root=[85,119];
const fringe=[[78,117],[84,115],[89,117],[91,121],[91,126],[88,130],[86,135],[82,135],[79,130],[76,127],[76,122]];
const tooth=[[89,80],[93,78],[97,80],[101,83],[104,87],[107,90],[108,93],[104,95],[100,100],
  [95,103],[91,104],[87,102],[87,98],[89,94],[91,91],[91,87]];
const vacant=[[94,89],[98,86],[102,85],[105,87],[106,90],[105,95],[104,100],[100,103],[95,103],[93,101],[93,96]];
const feet=[
  {hip:[55,119],knee:[49,128],toe:[44,143],shape:[[43,123],[47,119],[52,118],[57,120],[58,125],[55,131],[51,136],[49,140],[46,143],[42,143],[41,140],[42,134]]},
  {hip:[74,125],knee:[66,133],toe:[65,140],shape:[[64,126],[68,126],[72,129],[70,135],[68,139],[65,140],[63,137],[62,133]]},
  {hip:[94,123],knee:[95,132],toe:[93,143],shape:[[90,123],[95,121],[100,123],[101,128],[99,134],[97,139],[94,143],[90,143],[89,139],[90,133]]},
  {hip:[103,120],knee:[110,130],toe:[115,139],shape:[[105,121],[109,122],[112,124],[115,129],[117,136],[117,140],[114,141],[112,136],[110,133],[107,130]]},
];
const keys={
  recoil:{body:[4,-2,.16],feet:[0,1,3,4],slot:[101,100],bank:.21,rag:-.26,empty:true,
    cue:'the-open-tooth-slot-lifts-over-the-rear-carapace-after-release'},
  'reload-draw':{body:[-2,5,-.19],feet:[-3,-2,1,2],slot:[89,111],bank:-.63,rag:.25,
    cue:'the-lowered-hinge-catches-a-tooth-back-at-the-side'},
  'reload-latch':{body:[0,1,-.04],feet:[0,-1,1,1],slot:[98,101],bank:-.10,rag:-.13,
    cue:'the-tooth-stands-upright-as-the-two-front-legs-brace'},
  'retreat-cant':{body:[7,-3,.22],feet:[5,5,8,10],slot:[109,101],bank:.27,rag:-.24,lift:true,
    cue:'the-near-front-leg-lifts-and-the-carapace-banks-back'},
  'retreat-set':{body:[8,2,-.10],feet:[6,7,9,10],slot:[106,105],bank:-.10,rag:.25,
    cue:'the-front-leg-sets-as-the-loaded-hinge-turns-forward'},
  'crown-recoil':{body:[3,0,.12],feet:[1,0,2,3],slot:[103,101],bank:.24,rag:.19,
    hit:[92,99],cue:'the-first-back-plate-rises-as-the-braced-legs-take-the-hit'},
  'frame-recoil':{body:[-3,5,-.25],feet:[-3,-1,1,3],slot:[93,106],bank:-.24,rag:-.26,
    hit:[84,113],cue:'the-arched-belly-drops-and-the-hinge-tips-left'},
  'axle-recoil':{body:[1,4,.09],feet:[-6,-4,2,5],slot:[101,103],bank:.16,rag:.26,
    hit:[48,131],cue:'the-foreleg-splays-under-the-shell-while-the-back-pair-holds'},
  'stagger-rock':{body:[-4,7,-.29],feet:[-5,-3,2,4],slot:[91,110],bank:-.46,rag:.26,empty:true,
    hit:[75,120],cue:'the-left-corner-drops-and-the-open-slot-slips-inboard'},
};

function foot(body,shift,f,k,i) {
  const dx=k.feet[i],lift=k.lift&&i===0?-6:0,to=pivot(f.toe,[dx,lift,dx*.016]),toe=to.to(f.toe),[x,y]=shift.to(f.knee),
    knee=[x+Math.round(dx/3),y+lift],near=i%2===0;
  seam(body,shift.to(f.hip),knee,near?12:9,p,near?p.fold:p.shade,near?skin:p.raised);
  seam(body,knee,toe,near?9:6,p,near?p.fold:p.shade,near?sheen:p.raised);
  transfer(body,sources.idle,f.shape,fit([f.knee,f.toe],[knee,toe]));
  if(i===2||i===0&&!k.lift) line(body,[toe[0]-2,143],[toe[0]+2,143],p.ink,1);
}
function launcher(weapon,k) {
  const [x,y]=k.slot, at=k.empty?[100,99]:lamp,t=pivot(at,[x-at[0],y-at[1],k.bank]);
  transfer(weapon,k.empty?sources.release:sources.idle,k.empty?vacant:tooth,t);
  seam(weapon,k.slot,t.to(k.empty?[100,94]:[96,98]),6,p,p.wood,k.empty?sheen:teal);
  return {grip:k.slot,tip:solidPoint(weapon,t.to(k.empty?[102,87]:[91,80]),8)};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),membrane=plane(),composed=plane(),shift=pivot(center,k.body);
  for(const i of [1,3,2,0]) foot(body,shift,feet[i],k,i);
  seam(body,shift.to([55,118]),shift.to([101,119]),18,p,p.fold,skin);
  transfer(body,sources.idle,rails,shift);
  transfer(body,sources.idle,side,shift);
  seam(body,shift.to([94,110]),k.slot,8,p,p.wood,sheen);
  const m=attach(root,shift,[0,0,k.rag]),anchor=m.to(root);
  seam(body,shift.to([83,116]),anchor,7,p,p.fold,skin);
  transfer(membrane,sources.idle,fringe,m);
  seam(membrane,anchor,m.to([85,125]),5,p,stone,skin);
  const rig=launcher(weapon,k);
  groundLayers([body,weapon,membrane]);
  for(const part of [body,membrane,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,membrane,composed},{...rig,hit:k.hit,orientation:k.cue,
    weapon_order:'front',loose_layers:{membrane:{anchor,tip:solidPoint(membrane,m.to([84,133]),7),layer:'front'}}});
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([name,k])=>paint(name,k))));
