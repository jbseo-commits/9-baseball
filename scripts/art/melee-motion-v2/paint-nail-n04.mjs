import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const motor=[87,116], beak=[76,97], strapRoot=[108,109];
const edge=0xb28965, brass=0x7c5a49, iron=0x584137, lining=0x554448;
const armor=[[77,86],[85,78],[93,79],[102,83],[108,89],[112,94],[113,99],[115,105],
  [116,114],[111,122],[104,127],[95,128],[86,128],[79,123],[75,116],[73,106],[73,96]];
const crown=[[40,95],[45,90],[53,86],[60,80],[69,76],[77,74],[80,70],[88,70],[91,76],
  [87,81],[90,86],[89,91],[86,97],[80,101],[74,102],[66,101],[59,99],[52,99],[47,100],[40,99]];
const jaw=[[39,102],[43,99],[49,99],[56,99],[62,100],[68,99],[73,95],[76,95],[80,98],
  [79,103],[76,107],[71,111],[63,113],[57,114],[49,113],[43,111],[40,108]];
const strap=[[105,105],[109,106],[112,110],[115,111],[118,115],[119,120],[117,123],
  [114,125],[110,123],[108,119],[109,116],[108,112],[105,110]];
const plates=[
  {h:[67,117],k:[61,127],f:[56,142],image:[[52,136],[55,129],[57,124],[61,120],[65,119],[69,121],
    [68,126],[64,132],[63,139],[61,143],[48,144],[46,142],[48,138]]},
  {h:[79,120],k:[78,130],f:[77,140],image:[[75,126],[81,125],[83,130],[83,137],[85,140],
    [83,142],[73,142],[71,140],[73,136]]},
  {h:[96,117],k:[99,128],f:[111,142],image:[[88,118],[94,117],[99,119],[104,124],[107,131],
    [110,136],[115,139],[117,143],[104,144],[100,142],[101,138],[98,135],[95,132],[92,127]]},
];
const keys={
  recoil:{body:[3,6,.16],head:[1,2,-.23],jaw:-.12,feet:[0,2,4],strap:.20,
    cue:'the-empty-jaw-hangs-low-before-the-axles-return-the-beak'},
  'reload-draw':{body:[-2,7,-.17],head:[-2,3,.28],jaw:-.24,feet:[-2,1,3],strap:-.21,
    cue:'the-jaw-hinges-open-to-catch-the-next-plate'},
  'reload-latch':{body:[0,2,-.04],head:[-1,0,-.03],jaw:.04,feet:[0,1,2],strap:.12,
    cue:'the-jaw-closes-beneath-the-upper-beak'},
  'retreat-cant':{body:[7,-3,.17],head:[2,1,.13],jaw:.07,feet:[4,7,9],strap:-.23,lift:true,
    cue:'the-near-pad-lifts-and-the-hinge-tilts-back'},
  'retreat-set':{body:[8,3,-.08],head:[-1,1,-.11],jaw:-.14,feet:[6,8,11],strap:.20,
    cue:'the-foot-plants-and-the-heavy-beak-levels-out'},
  'crown-recoil':{body:[3,1,.10],head:[4,-4,.28],jaw:-.10,feet:[0,1,4],strap:.24,
    hit:[81,82],cue:'the-bird-shaped-cap-tilts-up-around-the-round-hinge'},
  'frame-recoil':{body:[-4,6,-.23],head:[-3,4,.18],jaw:-.18,feet:[-3,1,4],strap:-.22,
    hit:[93,111],cue:'the-barrel-casing-compresses-as-the-beak-pitches-down'},
  'axle-recoil':{body:[1,6,.09],head:[-1,2,.13],jaw:-.10,feet:[-8,2,4],strap:.26,
    hit:[57,134],cue:'the-front-drive-leg-slips-outward-and-the-jaw-stays-level'},
  'stagger-rock':{body:[-5,8,-.24],head:[-2,4,.28],jaw:-.27,feet:[-6,2,5],strap:.26,
    hit:[87,117],cue:'the-empty-jaw-drops-and-the-rear-pads-load-under-the-body'},
};

function attachPad(body,shift,k,i) {
  const d=plates[i],dx=k.feet[i],dy=k.lift&&i===0?-6:0,toe=[d.f[0]+dx,d.f[1]+dy];
  const [x,y]=shift.to(d.k),knee=[x+Math.round(dx/2),Math.min(toe[1]-4,y+dy)];
  seam(body,shift.to(d.h),knee,i===2?14:11,p,iron,edge);
  seam(body,knee,toe,8,p,p.fold,brass);
  transfer(body,sources.idle,d.image,fit([d.k,d.f],[knee,toe]));
  if(i===2||i===0&&!k.lift) line(body,[toe[0]-5,143],[toe[0]+5,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),strapLayer=plane(),composed=plane();
  const shift=pivot(motor,k.body),cap=attach(beak,shift,k.head);
  for(const i of [1,2,0]) attachPad(body,shift,k,i);
  const d=attach(strapRoot,shift,[0,0,k.strap]),anchor=d.to(strapRoot);
  transfer(strapLayer,sources.idle,strap,d);
  seam(strapLayer,anchor,d.to([112,116]),5,p,iron,brass);
  seam(body,shift.to([103,108]),anchor,8,p,p.fold,lining);
  seam(body,shift.to([76,107]),shift.to([108,114]),17,p,p.fold,iron);
  transfer(body,sources.idle,armor,shift,strap);
  const g=cap.to(beak);
  seam(body,shift.to([84,103]),g,11,p,iron,edge);
  transfer(body,sources.idle,crown,cap,jaw);
  const m=pivot(beak,[g[0]-beak[0],g[1]-beak[1],k.head[2]+k.jaw]);
  transfer(weapon,sources.idle,jaw,m);
  seam(weapon,g,m.to([68,104]),6,p,iron,edge);
  groundLayers([body,weapon,strapLayer]);
  for(const l of [strapLayer,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,strap:strapLayer,composed},{grip:g,tip:solidPoint(weapon,m.to([42,105]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{strap:{anchor,tip:solidPoint(strapLayer,d.to([116,121]),8),layer:'back'}}});
}
process.stdout.write(JSON.stringify(Object.entries(keys).map(([id,k])=>paint(id,k))));
