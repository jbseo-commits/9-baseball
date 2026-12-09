import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const core=[80,120], headRoot=[50,115], bark=0x694d3a, green=0x444829, grain=0x79583e;
const shell=[[42,107],[49,100],[55,96],[62,93],[70,91],[78,88],[86,86],[95,86],[104,89],[115,91],
  [123,95],[128,102],[132,110],[134,118],[131,123],[125,127],[117,129],[107,130],
  [98,132],[88,131],[80,131],[72,132],[64,128],[56,126],[49,120],[45,115]];
const helm=[[27,123],[33,117],[37,110],[42,103],[48,100],[54,99],[59,101],[62,106],[62,110],[58,114],
  [52,118],[47,123],[42,127],[36,130],[29,131],[26,128]];
const tooth=[[77,126],[80,121],[84,120],[87,123],[88,128],[86,133],[83,137],[79,138],[78,135]];
const bare=[[44,121],[47,118],[52,117],[57,119],[58,123],[54,125],[50,126],[46,126],[42,125]];
const feet=[
  {h:[48,123],k:[40,131],p:[34,141],a:[[38,128],[42,127],[45,129],[43,135],[40,139],[36,142],[33,142],[33,139]],far:true},
  {h:[69,125],k:[64,132],p:[59,141],a:[[60,129],[64,127],[68,128],[67,134],[64,137],[61,141],[57,141],[57,138]],far:false},
  {h:[80,124],k:[80,131],p:[77,138],a:[[78,127],[82,126],[85,129],[84,134],[81,137],[77,140],[74,138]],far:true},
  {h:[101,122],k:[103,130],p:[105,143],a:[[98,122],[103,121],[107,124],[108,130],[109,136],[110,140],[108,143],[104,143],[102,138],[100,134],[99,128]],far:false},
  {h:[109,120],k:[113,131],p:[117,140],a:[[110,126],[114,126],[118,130],[119,134],[119,139],[117,140],[115,137],[112,134]],far:true},
  {h:[120,119],k:[126,129],p:[132,141],a:[[121,122],[126,121],[129,124],[131,130],[133,136],[134,141],[131,143],[128,139],[127,134],[124,131]],far:false},
];
const poses={
  recoil:{body:[5,-1,.14],head:[1,-1,.13],toe:[0,0,1,2,3,4],g:[54,125],angle:-.16,spent:true,
    cue:'the-front-pair-catches-the-recoil-as-the-barb-seat-stays-empty'},
  'reload-draw':{body:[-3,3,-.19],head:[-3,2,-.16],toe:[-4,-2,1,1,1,3],g:[66,130],angle:.22,spent:true,
    cue:'the-middle-pair-bends-as-the-bare-seat-draws-back-under-the-shell'},
  'reload-latch':{body:[0,1,-.035],head:[-1,0,-.04],toe:[0,0,0,1,1,2],g:[82,128],angle:.06,
    cue:'the-hook-is-caught-between-the-middle-legs-and-the-front-pair-close'},
  'retreat-cant':{body:[6,-3,.20],head:[1,-1,.14],toe:[4,4,5,8,7,9],g:[87,124],angle:.18,lift:true,
    cue:'the-front-pair-lifts-and-the-back-four-hold-the-carapace'},
  'retreat-set':{body:[8,2,-.08],head:[-1,1,-.10],toe:[6,7,7,9,8,10],g:[89,131],angle:-.13,
    cue:'the-front-pair-sinks-to-the-ground-and-the-shell-comes-forward'},
  'crown-recoil':{body:[3,0,.10],head:[4,-4,.28],toe:[0,0,1,2,2,3],g:[86,128],angle:.14,
    hit:[47,111],cue:'the-armored-head-kicks-up-before-the-middle-set-of-feet-moves'},
  'frame-recoil':{body:[-3,5,-.24],head:[-3,2,-.19],toe:[-3,-3,0,1,2,4],g:[79,135],angle:.26,
    hit:[75,114],cue:'the-middle-segment-bends-and-the-front-feet-widen'},
  'axle-recoil':{body:[1,4,.08],head:[-1,1,-.10],toe:[-6,-5,1,2,4,5],g:[85,132],angle:.16,
    hit:[59,131],cue:'the-near-front-leg-splays-as-the-other-five-steady-the-shell'},
  'stagger-rock':{body:[-5,7,-.27],head:[-2,4,-.23],toe:[-5,-4,-2,2,4,6],g:[65,136],angle:.30,spent:true,
    hit:[72,126],cue:'the-shell-dips-and-the-last-pair-lengthens-to-stop-the-fall'},
};

function leg(body,shift,f,k,i) {
  const dx=k.toe[i],dy=k.lift&&i<2?-5:0,m=pivot(f.p,[dx,dy,dx*.012]),to=m.to(f.p),[x,y]=shift.to(f.k),
    joint=[x+Math.round(dx/3),y+dy];
  seam(body,shift.to(f.h),joint,f.far?7:9,p,f.far?p.shade:bark,f.far?p.raised:p.gold);
  seam(body,joint,to,f.far?5:7,p,f.far?p.shade:bark,f.far?p.raised:p.tan);
  transfer(body,sources.idle,f.a,fit([f.k,f.p],[joint,to]),tooth);
  if(i===3||i===1&&!k.lift) line(body,[to[0]-2,143],[to[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),composed=plane(),shift=pivot(core,k.body),head=attach(headRoot,shift,k.head);
  for(const i of [0,2,4,5,3,1]) leg(body,shift,feet[i],k,i);
  seam(body,shift.to([51,118]),shift.to([118,120]),18,p,green,grain);
  transfer(body,sources.idle,shell,shift,tooth);
  seam(body,shift.to([58,113]),head.to([48,116]),13,p,bark,grain);
  transfer(body,sources.idle,helm,head);
  const g=k.g,a=k.spent?[52,122]:[82,126],t=pivot(a,[g[0]-a[0],g[1]-a[1],k.angle]);
  seam(body,shift.to(k.spent?[58,121]:[80,122]),g,7,p,bark,grain);
  transfer(weapon,k.spent?sources.release:sources.idle,k.spent?bare:tooth,t);
  seam(weapon,g,t.to(k.spent?[48,123]:[82,129]),6,p,bark,k.spent?grain:p.gold);
  groundLayers([body,weapon]);
  for(const layer of [body,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,composed},{grip:g,tip:solidPoint(weapon,t.to(k.spent?[44,124]:[82,136]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,k])=>paint(name,k))));
