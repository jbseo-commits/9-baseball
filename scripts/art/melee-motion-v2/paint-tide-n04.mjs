import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const center=[77,116], neck=[58,109], tailRoot=[94,122];
const stone=0x57574a, salt=0xc2ae96, deep=0x375653, shellRim=0x486e65;
const mantle=[[38,109],[49,98],[58,99],[66,103],[76,107],[83,109],[91,113],
  [96,119],[101,125],[98,132],[91,135],[84,133],[75,133],[65,132],[55,132],[46,130],[41,125]];
const head=[[16,108],[19,101],[23,96],[28,92],[36,89],[43,87],[49,85],[53,87],[61,90],
  [67,98],[72,101],[69,106],[66,110],[62,115],[57,120],[48,121],[41,120],[34,118],[24,118],[16,115]];
const openHead=[[31,86],[38,81],[45,77],[54,74],[62,75],[68,79],[71,85],[80,89],[83,94],
  [81,100],[75,105],[67,111],[61,111],[54,107],[48,103],[47,96],[41,91],[33,91]];
const jaw=[[18,116],[23,111],[29,109],[35,109],[41,111],[48,115],[50,118],[45,121],
  [38,123],[33,125],[26,125],[20,122]];
const openJaw=[[31,105],[36,100],[43,99],[50,97],[56,99],[64,105],[68,109],
  [62,113],[55,115],[46,115],[39,113],[32,112]];
const tail=[[92,119],[100,119],[108,122],[117,123],[124,122],[132,121],[140,121],[149,126],
  [150,132],[144,135],[136,137],[126,138],[119,137],[110,135],[101,133],[94,130]];
const legs=[
  {hip:[44,124],knee:[39,132],toe:[34,143],patch:[[31,132],[39,126],[44,127],[45,133],[41,138],[37,143],[32,143],[30,141]]},
  {hip:[57,124],knee:[51,134],toe:[51,143],patch:[[45,127],[50,124],[56,126],[56,132],[55,138],[57,142],[52,143],[47,143],[45,140]]},
  {hip:[76,124],knee:[74,133],toe:[75,143],patch:[[68,127],[74,124],[79,126],[81,131],[80,136],[82,142],[79,143],[73,143],[69,140]]},
  {hip:[87,123],knee:[86,134],toe:[90,141],patch:[[81,127],[86,124],[91,126],[94,130],[94,140],[91,143],[87,141],[85,138],[83,133]]},
];

const plans={
  recoil:{trunk:[7,-1,.14],head:[3,-2,.16],yaw:.19,tail:-.23,toes:[0,2,3,5],open:true,
    cue:'the-empty-mouth-lifts-and-the-tail-uncoils-after-the-seed-leaves'},
  'reload-draw':{trunk:[-1,4,-.17],head:[-2,4,-.11],yaw:.28,tail:.16,toes:[-4,-2,0,3],open:true,
    cue:'the-larva-lowers-the-shell-and-draws-the-tail-toward-its-feet'},
  'reload-latch':{trunk:[1,2,-.065],head:[0,1,.035],yaw:.035,tail:-.18,toes:[0,1,1,2],
    cue:'the-lower-shell-nests-under-the-head-and-the-tail-relaxes'},
  'retreat-cant':{trunk:[8,-3,.13],head:[1,-1,.13],yaw:.09,tail:-.25,toes:[4,4,7,8],lift:true,
    cue:'the-rear-pair-takes-weight-as-the-front-legs-withdraw'},
  'retreat-set':{trunk:[7,2,-.08],head:[1,0,-.12],yaw:-.08,tail:.05,toes:[8,8,10,11],
    cue:'the-front-pair-sets-and-the-tail-lies-along-the-shore'},
  'crown-recoil':{trunk:[2,1,.12],head:[5,0,.28],yaw:.18,tail:-.12,toes:[0,1,2,2],
    hit:[51,94],cue:'the-upper-shell-tips-back-while-four-toes-keep-the-weight-low'},
  'frame-recoil':{trunk:[-3,5,-.19],head:[-3,2,-.17],yaw:-.06,tail:.19,toes:[-2,-1,1,2],
    hit:[67,118],cue:'the-middle-plates-compress-between-the-head-and-tail'},
  'axle-recoil':{trunk:[1,4,.10],head:[-1,1,-.09],yaw:.16,tail:-.26,toes:[-7,-5,1,3],
    hit:[48,134],cue:'the-front-legs-splay-before-the-head-lowers'},
  'stagger-rock':{trunk:[-4,7,-.26],head:[0,3,-.21],yaw:.28,tail:-.16,toes:[-6,-3,1,4],open:true,
    hit:[74,122],cue:'the-overlapping-plates-fold-low-as-the-jaw-drops'},
};

function paintLeg(body,trunk,k,i) {
  const l=legs[i],dx=k.toes[i],dy=k.lift&&i<2?-6:0,[kx,ky]=trunk.to(l.knee);
  const knee=[kx+Math.round(dx/2),Math.min(138,ky+dy)],toe=[l.toe[0]+dx,l.toe[1]+dy];
  const near=i===1||i===2;
  seam(body,trunk.to(l.hip),knee,near?10:7,p,near?p.wood:p.shade,near?salt:stone);
  seam(body,knee,toe,near?7:5,p,near?p.wood:p.shade,near?p.tan:stone);
  transfer(body,sources.idle,l.patch,fit([l.knee,l.toe],[knee,toe]));
  if(near&&dy===0) line(body,[toe[0]-2,143],[toe[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),fin=plane(),composed=plane(),trunk=pivot(center,k.trunk),cap=attach(neck,trunk,k.head);
  for(const i of [3,0,2,1]) paintLeg(body,trunk,k,i);
  seam(body,trunk.to([54,122]),trunk.to([90,123]),17,p,p.fold,p.raised);
  transfer(body,sources.idle,mantle,trunk,tail);
  const a=trunk.to(tailRoot),d=pivot(tailRoot,[a[0]-tailRoot[0],a[1]-tailRoot[1],k.tail]);
  seam(body,trunk.to([87,118]),a,10,p,deep,shellRim);
  transfer(fin,sources.idle,tail,d);
  seam(fin,a,d.to([104,126]),8,p,deep,shellRim);
  const temple=k.open?[61,105]:[46,114],g=cap.to(temple);
  seam(body,trunk.to([63,117]),g,11,p,p.wood,stone);
  transfer(body,k.open?sources.release:sources.idle,k.open?openHead:head,cap,k.open?openJaw:jaw);
  const m=pivot(temple,[g[0]-temple[0],g[1]-temple[1],k.head[2]+k.yaw]);
  transfer(weapon,k.open?sources.release:sources.idle,k.open?openJaw:jaw,m);
  seam(weapon,g,m.to(k.open?[54,107]:[37,118]),6,p,p.wood,p.tan);
  groundLayers([body,weapon,fin]);
  for(const l of [fin,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,tail:fin,composed},{grip:g,tip:solidPoint(weapon,m.to(k.open?[32,109]:[21,120]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{tail:{anchor:a,tip:solidPoint(fin,d.to([143,129]),8),layer:'back'}}});
}
process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,k])=>paint(id,k))));
