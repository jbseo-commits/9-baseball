import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const center=[84,114], helm=[84,101], pouchRoot=[90,123], salt=0xc2ae96, kelp=0x45463a, soot=0x373932;
const carapace=[[63,109],[65,99],[72,92],[80,87],[90,86],[98,89],[106,94],[113,99],[117,105],
  [118,112],[116,120],[110,127],[101,128],[92,130],[82,130],[74,127],[68,123],[65,117]];
const crown=[[65,96],[67,89],[73,86],[78,83],[84,81],[89,77],[94,78],[99,82],[103,86],[107,88],
  [108,93],[105,99],[100,103],[95,104],[91,106],[84,104],[78,101],[73,102],[69,100]];
const claw=[[95,104],[99,98],[104,97],[110,100],[114,103],[115,107],[111,110],[106,111],
  [102,114],[99,114],[96,110]];
const fanArm=[[62,109],[64,105],[68,104],[72,103],[76,104],[78,107],
  [77,111],[73,115],[69,117],[65,119],[62,117],[61,114]];
const pouch=[[83,123],[87,120],[92,120],[96,123],[101,126],[102,130],[101,135],[97,138],[92,139],
  [87,137],[83,133],[82,129]];
const fan=[[33,104],[38,99],[41,94],[45,90],[48,86],[54,85],[58,86],[60,90],[59,96],[61,102],
  [64,107],[65,113],[62,118],[57,121],[52,122],[47,119],[42,117],[38,121],[35,119],[33,114],[32,107]];
const setDown=[[27,122],[31,116],[35,112],[40,109],[47,107],[53,105],[61,105],[64,109],[63,117],
  [64,124],[66,129],[68,136],[64,140],[59,143],[53,143],[45,143],[38,142],[33,139],[29,134],[27,129]];
const legs=[
  {h:[68,115],k:[52,120],p:[45,138],patch:[[47,123],[52,118],[57,118],[59,122],[56,128],[52,133],[49,139],[45,140],[42,138],[44,132]]},
  {h:[70,119],k:[64,129],p:[61,143],patch:[[59,126],[64,122],[70,123],[72,129],[68,134],[66,139],[63,143],[59,143],[57,141],[58,135]]},
  {h:[79,123],k:[78,133],p:[75,141],patch:[[75,128],[81,126],[83,130],[82,136],[79,140],[75,142],[72,139],[73,134]]},
  {h:[100,121],k:[106,130],p:[110,143],patch:[[99,122],[104,120],[108,122],[111,128],[112,134],[115,141],[113,143],[108,143],[104,141],[104,135],[100,130]]},
  {h:[104,117],k:[113,124],p:[119,138],patch:[[109,118],[114,117],[117,121],[119,127],[122,133],[122,138],[119,140],[116,138],[114,132],[111,128]]},
  {h:[113,117],k:[122,127],p:[126,142],patch:[[115,117],[120,116],[125,121],[128,126],[129,134],[129,140],[126,143],[122,141],[123,136],[119,130]]},
];
const plans={
  recoil:{body:[4,-1,.12],head:[0,-1,.14],feet:[0,1,1,2,3,4],g:[58,122],angle:-.13,pouch:.21,low:true,
    cue:'the-fan-stays-low-as-the-front-feet-absorb-the-stamp'},
  'reload-draw':{body:[-2,5,-.19],head:[-3,2,-.16],feet:[-3,-2,0,1,2,3],g:[61,116],angle:.31,pouch:-.23,
    cue:'the-fan-turns-under-the-body-as-the-sand-pouch-swings-in'},
  'reload-latch':{body:[0,1,-.035],head:[-1,0,-.05],feet:[0,0,0,1,1,2],g:[64,111],angle:.07,pouch:.12,
    cue:'the-lateral-claw-sets-the-fan-across-the-sand-pouch'},
  'retreat-cant':{body:[6,-3,.21],head:[1,-1,.13],feet:[4,4,5,8,7,9],g:[72,109],angle:.21,pouch:-.26,lift:true,
    cue:'the-front-set-lifts-and-the-fan-tilts-over-the-center'},
  'retreat-set':{body:[8,2,-.085],head:[-1,1,-.12],feet:[6,7,7,9,9,10],g:[71,115],angle:-.12,pouch:.24,
    cue:'the-near-front-foot-lands-and-the-fan-straightens-along-the-body'},
  'crown-recoil':{body:[3,1,.11],head:[4,-4,.27],feet:[0,1,1,2,2,3],g:[68,113],angle:.16,pouch:.26,
    hit:[86,87],cue:'the-upper-shell-lifts-while-the-claw-still-protects-the-sand-pouch'},
  'frame-recoil':{body:[-3,6,-.23],head:[-3,2,-.15],feet:[-3,-2,-1,1,2,3],g:[59,121],angle:.27,pouch:-.25,
    hit:[79,111],cue:'the-middle-legs-bend-and-the-fan-pitches-toward-the-floor'},
  'axle-recoil':{body:[1,5,.08],head:[0,1,-.09],feet:[-6,-4,1,2,3,4],g:[67,117],angle:.13,pouch:.26,
    hit:[63,131],cue:'one-front-leg-spreads-away-before-the-other-feet-move'},
  'stagger-rock':{body:[-5,7,-.26],head:[-2,3,-.22],feet:[-5,-3,-1,1,3,5],g:[58,125],angle:.20,pouch:.24,low:true,
    hit:[85,121],cue:'the-fan-drops-as-the-back-set-of-feet-takes-the-load'},
};

function leg(body,shift,f,k,i) {
  const dx=k.feet[i],dy=k.lift&&i<2?-5:0,t=pivot(f.p,[dx,dy,dx*.014]),to=t.to(f.p),[x,y]=shift.to(f.k),
    knee=[x+Math.round(dx/3),y+dy],near=i%2===1;
  seam(body,shift.to(f.h),knee,near?10:8,p,near?p.wood:p.shade,near?p.tan:p.raised);
  seam(body,knee,to,near?7:6,p,near?kelp:soot,near?p.tan:p.fold);
  transfer(body,sources.idle,f.patch,fit([f.k,f.p],[knee,to]));
  if(i===3||i===1&&!k.lift) line(body,[to[0]-2,143],[to[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),bag=plane(),composed=plane(),shift=pivot(center,k.body),cap=attach(helm,shift,k.head);
  for(const i of [0,2,4,5,3,1]) leg(body,shift,legs[i],k,i);
  seam(body,shift.to([70,117]),shift.to([109,117]),16,p,p.fold,p.tan);
  transfer(body,sources.idle,carapace,shift,pouch);
  seam(body,shift.to([88,103]),cap.to([85,98]),11,p,p.wood,p.tan);
  transfer(body,sources.idle,crown,cap);
  transfer(body,sources.idle,claw,shift);
  const d=attach(pouchRoot,shift,[0,0,k.pouch]),anchor=d.to(pouchRoot);
  seam(body,shift.to([89,119]),anchor,8,p,p.wood,p.tan);
  transfer(bag,sources.idle,pouch,d);
  seam(bag,anchor,d.to([90,127]),4,p,p.wood,p.tan);
  const g=k.g,a=k.low?[61,121]:[60,111],m=pivot(a,[g[0]-a[0],g[1]-a[1],k.angle]);
  const wrist=shift.to([69,111]);
  seam(body,wrist,g,9,p,p.wood,p.tan);
  transfer(body,sources.idle,fanArm,fit([[75,107],[64,114]],[wrist,g]));
  transfer(weapon,k.low?sources.release:sources.idle,k.low?setDown:fan,m);
  seam(weapon,g,m.to(k.low?[58,120]:[58,110]),6,p,p.wood,p.tan);
  if(name==='crown-recoil') body.erase(75,88);
  if(name==='frame-recoil') body.erase(55,107);
  if(name==='stagger-rock') body.erase(54,110);
  groundLayers([body,weapon,bag]);
  for(const l of [body,bag,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,bag,composed},{grip:g,tip:solidPoint(weapon,m.to(k.low?[40,137]:[42,96]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{bag:{anchor,tip:solidPoint(bag,d.to([93,136]),8),layer:'front'}}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,k])=>paint(id,k))));
