import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const core=[84,112], headRoot=[49,108], bandRoot=[48,106], fur=0x5c4947, russet=0x703f38, copper=0xb76a46;
const head=[[24,108],[29,104],[32,98],[36,94],[42,92],[47,92],[52,89],[56,90],[59,94],[61,100],
  [61,108],[57,115],[49,119],[42,116],[37,114],[31,115],[25,113]];
const form=[[44,110],[50,105],[57,101],[68,102],[79,103],[90,104],[101,107],[112,111],[119,119],
  [119,128],[114,133],[105,134],[96,134],[88,132],[81,135],[71,134],[63,131],[56,129],[50,123]];
const barrel=[[52,90],[58,82],[64,74],[69,70],[76,68],[83,66],[92,66],[97,68],[103,70],[111,75],
  [116,81],[117,88],[118,95],[116,104],[112,108],[108,112],[106,120],[101,123],[96,121],
  [94,118],[91,113],[85,114],[78,114],[72,111],[64,107],[58,99],[54,94]];
const spent=[[51,89],[58,82],[65,76],[72,72],[81,69],[93,68],[98,69],[107,72],[113,78],[118,85],
  [119,92],[117,101],[111,108],[109,114],[105,122],[104,128],[98,133],[91,134],[86,132],[85,129],
  [89,126],[94,125],[97,121],[98,115],[92,111],[86,112],[79,114],[71,111],[63,107],[57,100]];
const wag=[[102,67],[109,65],[116,65],[123,68],[129,74],[132,79],[134,86],[132,93],[130,98],[130,104],[136,110],[139,116],[137,122],[133,124],[132,122],[134,116],[132,112],[128,108],[125,104],[123,97],[124,92],[126,86],[124,80],[120,75],[114,72],[109,72],[103,71]];
const mane=[[40,105],[46,101],[51,101],[56,104],[58,110],[57,116],[54,121],[52,125],[49,123],
  [49,119],[47,118],[46,121],[43,120],[42,117],[42,111]];
const feet=[
  {h:[49,118],k:[46,129],p:[39,141],patch:[[44,123],[49,121],[53,123],[53,129],[49,134],[48,139],[43,143],[36,143],[33,141],[35,138],[39,135]]},
  {h:[64,117],k:[62,129],p:[61,143],patch:[[60,117],[67,116],[72,119],[72,126],[69,132],[68,138],[64,142],
    [59,143],[56,143],[53,140],[56,137],[58,132],[59,126]]},
  {h:[99,120],k:[100,132],p:[96,141],patch:[[95,124],[100,122],[104,124],[105,131],[102,139],[98,141],[94,141],[93,138],[94,132]]},
  {h:[115,121],k:[121,132],p:[128,142],patch:[[114,119],[119,117],[124,120],[127,124],[128,130],[131,137],[134,141],
    [132,143],[125,143],[122,141],[122,138],[120,133],[116,130]]},
];
const poses={
  recoil:{body:[4,-1,.14],head:[0,-2,-.12],feet:[0,1,3,4],g:[98,109],barrel:.17,wick:.24,lace:.16,empty:true,
    cue:'the-back-spout-stays-open-as-the-front-feet-brace'},
  'reload-draw':{body:[-3,5,-.18],head:[-3,2,-.16],feet:[-3,-2,1,2],g:[93,116],barrel:-.17,wick:-.25,lace:-.21,empty:true,
    cue:'the-barrel-slumps-forward-and-the-wick-draws-back'},
  'reload-latch':{body:[0,1,-.03],head:[-1,0,-.065],feet:[0,0,1,1],g:[97,112],barrel:.08,wick:.13,lace:.13,
    cue:'the-spout-raises-under-the-cask-and-the-wick-comes-to-rest'},
  'retreat-cant':{body:[6,-3,.21],head:[0,-1,.14],feet:[4,4,7,9],g:[103,110],barrel:.24,wick:-.23,lace:-.22,lift:true,
    cue:'the-forepaw-lifts-as-the-barrel-banks-over-the-rear-feet'},
  'retreat-set':{body:[8,2,-.08],head:[-2,1,-.13],feet:[6,7,8,10],g:[104,116],barrel:-.11,wick:.23,lace:.19,
    cue:'the-paw-sets-under-the-leather-bands'},
  'crown-recoil':{body:[3,1,.11],head:[4,-5,.26],feet:[0,1,2,3],g:[100,113],barrel:.16,wick:.20,lace:.24,
    hit:[43,98],cue:'the-muzzle-rears-while-the-heavy-cask-stays-on-the-spine'},
  'frame-recoil':{body:[-3,6,-.22],head:[-3,3,-.17],feet:[-3,-2,1,3],g:[91,118],barrel:-.18,wick:-.22,lace:.26,
    hit:[78,117],cue:'weight-shifts-over-the-forward-shoulder-as-the-cask-dips'},
  'axle-recoil':{body:[1,5,.07],head:[-1,1,-.08],feet:[-6,-4,2,4],g:[98,116],barrel:.14,wick:.24,lace:-.15,
    hit:[56,130],cue:'the-front-legs-splay-under-the-loaded-cask'},
  'stagger-rock':{body:[-5,7,-.27],head:[-3,4,-.19],feet:[-5,-3,2,5],g:[90,122],barrel:-.25,wick:.23,lace:.27,empty:true,
    hit:[75,121],cue:'the-empty-spout-turns-down-as-the-splayed-paws-catch-the-fall'},
};

function paw(body,shift,f,k,i) {
  const dx=k.feet[i],dy=k.lift&&i===1?-5:0,t=pivot(f.p,[dx,dy,dx*.014]),to=t.to(f.p),[x,y]=shift.to(f.k),
    joint=[x+Math.round(dx/3),y+dy], near=i%2===1;
  seam(body,shift.to(f.h),joint,near?14:11,p,near?fur:p.shade,near?p.tan:p.raised);
  seam(body,joint,to,near?10:8,p,near?p.wood:p.fold,near?p.tan:p.raised);
  transfer(body,sources.idle,f.patch,fit([f.k,f.p],[joint,to]));
  if(i===3||i===1&&!k.lift) line(body,[to[0]-3,143],[to[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),wick=plane(),fringe=plane(),composed=plane(),shift=pivot(core,k.body),
    face=attach(headRoot,shift,k.head);
  for(const i of [0,2,3,1]) paw(body,shift,feet[i],k,i);
  seam(body,shift.to([54,117]),shift.to([110,121]),19,p,fur,p.tan);
  transfer(body,sources.idle,form,shift,barrel);
  seam(body,shift.to([58,113]),face.to([45,108]),13,p,fur,p.tan);
  transfer(body,sources.idle,head,face);
  const strip=attach(bandRoot,face,[0,0,k.lace]),lace=strip.to(bandRoot);
  transfer(fringe,sources.idle,mane,strip);
  seam(fringe,lace,strip.to([48,115]),5,p,russet,p.raised);
  seam(body,face.to([48,103]),lace,6,p,fur,p.tan);
  const a=k.empty?[97,110]:[97,106],g=k.g,t=pivot(a,[g[0]-a[0],g[1]-a[1],k.barrel]);
  seam(body,shift.to([89,117]),g,10,p,p.wood,p.tan);
  transfer(weapon,k.empty?sources.release:sources.idle,k.empty?spent:barrel,t);
  seam(weapon,g,t.to([96,109]),5,p,p.wood,copper);
  const attachment=k.empty?[111,78]:[110,69], at=t.to(attachment), w=pivot([110,69],[at[0]-110,at[1]-69,k.barrel+k.wick]);
  transfer(wick,sources.idle,wag,w);
  seam(wick,at,w.to([117,69]),4,p,p.wood,p.tan);
  groundLayers([body,weapon,wick,fringe]);
  for(const l of [wick,body,fringe,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,wick,mane:fringe,composed},{grip:g,tip:solidPoint(weapon,t.to(k.empty?[88,130]:[101,121]),9),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{
      wick:{anchor:at,tip:solidPoint(wick,w.to([136,118]),8),layer:'back'},
      mane:{anchor:lace,tip:solidPoint(fringe,strip.to([52,122]),8),layer:'front'},
    }});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,k])=>paint(name,k))));
