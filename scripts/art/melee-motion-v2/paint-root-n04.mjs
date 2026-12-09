import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const center=[82,126], headRoot=[65,127], vineRoot=[98,118], bark=0x694d3a, moss=0x444829, green=0x68713e;
const torso=[[62,121],[68,115],[74,112],[83,111],[92,113],[100,116],[105,123],[104,132],[99,136],
  [92,137],[85,139],[78,137],[72,138],[67,134],[62,131]];
const head=[[51,124],[56,122],[61,119],[66,116],[73,116],[77,119],[79,123],[77,128],[73,132],
  [67,133],[62,132],[57,129],[53,129],[50,127]];
const sprig=[[96,115],[101,113],[105,114],[108,117],[110,121],[107,125],[103,124],
  [104,128],[101,130],[98,126],[96,123],[93,119]];
const ring=[[70,88],[75,81],[81,76],[88,72],[94,70],[101,73],[107,78],[110,85],[112,94],[112,103],
  [110,111],[105,118],[99,122],[90,123],[82,120],[76,115],[71,109],[68,102],[68,95]];
const emptyRing=[[64,111],[68,103],[73,98],[80,94],[87,92],[93,94],[101,99],[106,105],
  [110,113],[110,123],[108,132],[104,138],[97,141],[89,141],[81,139],[73,134],
  [67,127],[64,120]];
const feet=[
  {h:[68,128],k:[62,134],p:[58,142],patch:[[61,132],[66,130],[68,133],[66,137],[61,142],[57,143],[55,141],[57,137]]},
  {h:[77,129],k:[74,135],p:[70,143],patch:[[72,131],[76,130],[79,132],[78,138],[75,141],[71,143],[67,143],[67,139]]},
  {h:[91,129],k:[93,135],p:[94,142],patch:[[89,129],[94,128],[98,132],[98,137],[96,142],[92,143],[90,140],[90,135]]},
  {h:[100,128],k:[104,135],p:[110,143],patch:[[101,130],[107,131],[109,135],[111,138],[113,142],[110,143],[106,143],[103,140],[102,136]]},
];
const poses={
  recoil:{body:[4,-1,.12],head:[0,-2,-.16],legs:[0,1,2,4],g:[94,128],ring:-.22,twig:.22,open:true,
    cue:'the-empty-root-ring-tips-up-as-the-four-short-feet-steady-it'},
  'reload-draw':{body:[-2,4,-.18],head:[-2,2,-.15],legs:[-2,-2,1,2],g:[86,131],ring:.26,twig:-.22,open:true,
    cue:'the-empty-opening-lowers-to-the-returning-root-bulb'},
  'reload-latch':{body:[0,1,-.015],head:[-1,0,-.055],legs:[0,0,1,1],g:[90,120],ring:.08,twig:.13,
    cue:'the-bulb-lifts-into-the-ring-and-the-root-catch-closes-over-it'},
  'retreat-cant':{body:[7,-3,.21],head:[1,-1,.14],legs:[3,4,7,8],g:[99,118],ring:.19,twig:-.26,lift:true,
    cue:'the-leading-feet-lift-and-the-full-ring-banks-over-the-back-pair'},
  'retreat-set':{body:[8,2,-.085],head:[-1,1,-.13],legs:[5,6,8,9],g:[97,122],ring:-.12,twig:.20,
    cue:'the-forefeet-set-down-and-the-round-weight-rolls-back-to-center'},
  'crown-recoil':{body:[2,0,.10],head:[4,-4,.25],legs:[0,1,2,3],g:[92,122],ring:.22,twig:.24,
    hit:[71,118],cue:'the-low-head-flicks-up-before-the-tall-ring-cants'},
  'frame-recoil':{body:[-3,5,-.23],head:[-2,2,-.15],legs:[-2,-2,1,3],g:[86,126],ring:.23,twig:-.24,
    hit:[83,123],cue:'the-pinned-weight-sags-forward-as-the-root-body-folds'},
  'axle-recoil':{body:[1,4,.08],head:[0,1,-.07],legs:[-5,-4,2,4],g:[93,124],ring:-.17,twig:.26,
    hit:[67,137],cue:'the-front-root-splays-as-the-other-feet-hold-the-ring'},
  'stagger-rock':{body:[-5,6,-.26],head:[-3,4,-.20],legs:[-4,-3,3,5],g:[85,133],ring:.31,twig:.28,open:true,
    hit:[76,127],cue:'the-empty-ring-pitches-forward-whilst-the-back-feet-find-the-ground'},
};

function foot(body,shift,f,k,i) {
  const dx=k.legs[i],lift=k.lift&&i<2?-5:0,t=pivot(f.p,[dx,lift,dx*.014]),to=t.to(f.p),[x,y]=shift.to(f.k),
    pin=[x+Math.round(dx/3),y+lift];
  seam(body,shift.to(f.h),pin,8,p,bark,p.tan);
  seam(body,pin,to,6,p,bark,p.gold);
  transfer(body,sources.idle,f.patch,fit([f.k,f.p],[pin,to]));
  if(i===3||i===1&&!k.lift) line(body,[to[0]-2,143],[to[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),twig=plane(),composed=plane(),shift=pivot(center,k.body),face=attach(headRoot,shift,k.head);
  for(const i of [0,2,3,1]) foot(body,shift,feet[i],k,i);
  seam(body,shift.to([70,124]),shift.to([99,124]),15,p,bark,p.gold);
  transfer(body,sources.idle,torso,shift,ring);
  seam(body,shift.to([72,125]),face.to([65,124]),9,p,bark,p.tan);
  transfer(body,sources.idle,head,face);
  const d=attach(vineRoot,shift,[0,0,k.twig]),anchor=d.to(vineRoot);
  transfer(twig,sources.idle,sprig,d);
  seam(twig,anchor,d.to([104,122]),4,p,moss,green);
  seam(body,shift.to([94,120]),anchor,6,p,bark,p.tan);
  const g=k.g,at=k.open?[91,139]:[89,117],m=pivot(at,[g[0]-at[0],g[1]-at[1],k.ring]);
  seam(body,shift.to([86,124]),g,10,p,bark,p.gold);
  transfer(weapon,k.open?sources.release:sources.idle,k.open?emptyRing:ring,m);
  seam(weapon,g,m.to(k.open?[88,138]:[87,117]),5,p,bark,p.tan);
  groundLayers([body,weapon,twig]);
  for(const l of [twig,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,twig,composed},{grip:g,tip:solidPoint(weapon,m.to(k.open?[85,96]:[91,74]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',
    loose_layers:{twig:{anchor,tip:solidPoint(twig,d.to([106,123]),8),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,k])=>paint(name,k))));
