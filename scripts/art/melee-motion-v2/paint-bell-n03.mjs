import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {beam,brass as p,follow,texture} from './bell-motion.mjs';

const waist=[86,110], hoodRoot=[78,78], knot=[98,91], hinge=[77,99];
const hood=[[60,76],[63,70],[70,66],[79,64],[86,66],[91,72],[94,77],[90,83],[85,86],[76,86],
  [66,84],[59,82],[58,79]];
const chest=[[75,83],[85,80],[95,82],[102,87],[107,95],[107,104],[103,115],[97,123],[86,125],
  [79,123],[74,119],[68,113],[66,103],[70,93]];
const back=[[96,75],[103,74],[110,77],[115,82],[118,87],[117,92],[110,94],[103,93],[98,90],[95,84]];
const cape=[[97,87],[103,87],[110,92],[116,99],[119,107],[122,114],[127,124],[126,129],[122,126],
  [116,122],[114,129],[109,126],[106,121],[101,115],[99,107],[97,100]];
const face=[[57,90],[61,83],[69,79],[76,79],[83,83],[87,90],[88,97],[82,102],[72,106],[64,109],
  [60,112],[56,108],[56,101]];
const openFace=[[50,87],[52,83],[59,78],[68,77],[75,78],[83,82],[86,89],[86,98],[83,107],[79,113],
  [72,118],[64,120],[57,118],[53,114],[53,109],[57,105],[60,103],[66,99],[70,92],[66,90],[58,89]];
const leftBoot=[[67,112],[72,111],[77,115],[78,123],[75,129],[76,136],[74,142],[70,144],
  [61,144],[58,141],[61,138],[65,134],[66,128],[66,117]];
const rightBoot=[[90,113],[98,112],[103,117],[106,125],[105,130],[109,136],[112,141],[110,144],
  [99,144],[96,141],[99,136],[98,130],[95,124],[91,120]];
const poses={
  recoil:{body:[4,0,.12],head:[2,-2,.08],mask:[1,-4,.16],feet:[0,3],rag:-.12,fist:[92,112],open:true,
    cue:'the-empty-lower-plate-rises-with-the-head-still-forward'},
  'reload-draw':{body:[-2,5,-.18],head:[-2,2,-.12],mask:[-1,5,-.19],feet:[-2,2],rag:.22,fist:[87,118],open:true,
    cue:'the-jaw-dips-below-the-shoulder-and-returns-to-the-stud'},
  'reload-latch':{body:[2,3,-.03],head:[0,1,-.05],mask:[0,1,-.05],feet:[0,2],rag:.08,fist:[93,112],
    cue:'the-mouth-closes-as-the-fore-hand-steadying-it-releases'},
  'retreat-cant':{body:[10,-2,.17],head:[-3,0,-.13],mask:[0,-1,.13],feet:[5,10],rag:.38,fist:[103,107],lift:true,
    cue:'the-front-heel-lifts-and-the-round-visor-stays-closed'},
  'retreat-set':{body:[9,3,-.09],head:[-1,1,-.07],mask:[0,2,-.04],feet:[6,9],rag:.18,fist:[101,115],
    cue:'the-leading-heel-takes-the-load-with-the-short-cloak-folded'},
  'crown-recoil':{body:[4,0,.15],head:[4,-2,.24],mask:[-1,0,.02],feet:[0,3],rag:-.14,fist:[103,110],hit:[78,73],
    cue:'the-cloth-hood-tips-back-with-the-brass-mask-below-it'},
  'frame-recoil':{body:[-3,7,-.23],head:[-2,3,-.12],mask:[1,3,-.15],feet:[-3,3],rag:.23,fist:[86,116],hit:[83,97],
    cue:'the-shoulder-rounds-and-the-mask-drops-in-front-of-the-chest'},
  'axle-recoil':{body:[2,6,.07],head:[-1,1,-.09],mask:[0,1,.02],feet:[-8,4],rag:.12,fist:[96,117],hit:[65,128],
    cue:'the-front-knee-folds-under-the-level-visor'},
  'stagger-rock':{body:[-3,8,-.27],head:[-4,3,-.12],mask:[-2,3,-.10],feet:[-5,6],rag:.27,fist:[89,119],open:true,hit:[70,104],
    cue:'the-mouth-plate-falls-open-as-the-rear-leg-braces'},
};

function boot(body,shift,pose,front) {
  const sole=front?[67,141]:[104,141], knee=front?[72,119]:[99,117], dx=pose.feet[front?0:1];
  const lift=front&&pose.lift, t=pivot(sole,[dx,lift?-7:0,dx*.011]), k=t.to(knee), hip=shift.to(front?[77,115]:[94,114]);
  beam(body,hip,k,14,p.slate,p.ridge);
  texture(body,sources.idle,hip,k,front?[75,114]:[95,114],knee,5);
  beam(body,k,t.to([sole[0]+1,135]),9,p.hide,p.ridge);
  transfer(body,sources.idle,front?leftBoot:rightBoot,t);
  if(!lift) line(body,[sole[0]+dx-6,143],[sole[0]+dx+5,143],p.ink,2);
}

function clamp(body,weapon,shift,pose) {
  const plate=follow(hinge,shift,pose.mask), grip=plate.to(hinge);
  const donor=pose.open?follow([78,97],shift,pose.mask):plate;
  transfer(weapon,pose.open?sources.release:sources.idle,pose.open?openFace:face,donor);
  beam(weapon,grip,donor.to([78,99]),8,p.hide,p.ridge);
  const stud=shift.to([86,89]);
  beam(body,stud,grip,12,p.hide,p.warm);
  texture(body,sources.idle,stud,grip,[84,90],[78,99],4);
  body.ellipse(...grip,4,4,p.ink);
  line(body,[grip[0]-2,grip[1]-2],[grip[0]+2,grip[1]-2],p.edge,1);
  return {grip,tip:solidPoint(weapon,donor.to(pose.open?[56,113]:[60,100]),6)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),tail=plane(),composed=plane();
  const shift=pivot(waist,pose.body),head=follow(hoodRoot,shift,pose.head),wrap=follow(knot,shift,[0,0,pose.rag]);
  boot(body,shift,pose,false);
  boot(body,shift,pose,true);
  beam(body,shift.to([86,89]),shift.to([86,115]),23,p.slate,p.gray);
  transfer(body,sources.idle,chest,shift);
  transfer(body,sources.idle,back,shift);
  const a=wrap.to(knot);
  transfer(tail,sources.idle,cape,wrap,[[126,122],[128,122],[128,125],[126,125]]);
  beam(tail,a,wrap.to([110,99]),5,p.ox,p.red);
  beam(body,shift.to([94,89]),a,7,p.hide,p.bright);
  const elbow=shift.to([99,103]);
  beam(body,shift.to([97,92]),elbow,12,p.slate,p.ridge);
  beam(body,elbow,pose.fist,9,p.hide,p.ridge);
  texture(body,sources.idle,elbow,pose.fist,[97,104],[94,113],3);
  body.ellipse(...pose.fist,4,4,p.ink);
  line(body,[pose.fist[0]-2,pose.fist[1]-1],[pose.fist[0]+2,pose.fist[1]-2],p.edge,2);
  const rig=clamp(body,weapon,shift,pose);
  beam(body,shift.to([83,90]),head.to([79,82]),12,p.hide,p.ridge);
  transfer(body,sources.idle,hood,head);
  groundLayers([body,weapon,tail]);
  for(const layer of [tail,body,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,tail,composed},{
    ...rig,hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{tail:{anchor:a,tip:solidPoint(tail,wrap.to([123,122]),8),layer:'back'}},
  });
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([id,pose])=>compose(id,pose))));
