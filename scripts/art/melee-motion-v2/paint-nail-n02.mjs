import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const hips=[84,115], headBase=[80,77], ribbonRoot=[90,69];
const bronze=0x7c5a49;
const head=[[73,66],[78,61],[84,60],[89,63],[94,67],[94,73],[91,77],[90,80],[84,81],[79,80],[76,76]];
const ribbon=[[88,66],[93,66],[96,68],[98,67],[100,69],[99,72],[101,74],[98,76],[95,74],[91,73],[89,71]];
const trunk=[[74,83],[78,78],[84,78],[91,80],[95,86],[96,92],[94,98],[93,106],[93,112],
  [89,118],[84,123],[78,121],[73,118],[71,111],[73,103],[73,94]];
const bootNear=[[67,116],[74,112],[80,116],[81,122],[77,128],[73,132],[72,137],[72,141],
  [67,144],[59,144],[56,141],[59,138],[64,136],[65,130],[65,124]];
const bootRear=[[81,115],[87,111],[92,116],[93,122],[94,128],[96,136],[100,140],[99,144],
  [92,144],[88,142],[88,136],[87,131],[84,126],[81,122]];
const thighNear=[[62,116],[67,112],[75,111],[80,115],[81,120],[79,124],[74,127],
  [69,126],[64,124],[62,120]];
const sleeve=[[85,83],[90,82],[94,86],[97,91],[96,95],[92,99],[88,99],[84,95],[83,88]];
const cuff=[[79,97],[83,96],[87,99],[88,102],[85,105],[81,105],[78,102]];
const ring=[[43,68],[45,64],[49,63],[55,63],[60,65],[62,69],[62,73],[60,78],
  [57,79],[55,76],[51,76],[46,76],[43,73]];
const tipSeat=[59,75], butt=[110,142], primary=[81,103], support=[71,90];
const keys={
  recoil:{trunk:[2,11,.20],face:[3,3,.13],step:[0,4],g:[85,113],axis:-.30,flag:.23,knees:[[-8,-3],[3,-2]],
    cue:'the-rear-knee-absorbs-the-shot-and-the-empty-ring-dips'},
  'reload-draw':{trunk:[-2,8,-.20],face:[-3,3,-.19],step:[-2,2],g:[81,112],axis:.25,flag:-.24,knees:[[-5,0],[0,0]],
    cue:'the-hands-slide-the-ring-lower-to-seat-the-next-dart'},
  'reload-latch':{trunk:[0,2,-.035],face:[0,1,.04],step:[0,1],g:[82,102],axis:.025,flag:.10,
    cue:'both-hands-return-to-the-diagonal-guard'},
  'retreat-cant':{trunk:[6,-3,.19],face:[3,1,.10],step:[5,9],g:[90,103],axis:-.13,flag:-.23,lift:true,
    cue:'the-front-boot-lifts-and-the-ring-follows-the-retreat'},
  'retreat-set':{trunk:[8,2,-.085],face:[-1,2,-.12],step:[7,12],g:[88,104],axis:.03,flag:.18,
    cue:'both-feet-set-before-the-rod-straightens'},
  'crown-recoil':{trunk:[2,1,.12],face:[4,-4,.27],step:[0,3],g:[84,104],axis:-.12,flag:.28,
    hit:[88,66],cue:'the-head-tips-back-while-both-hands-hold-the-rod'},
  'frame-recoil':{trunk:[-4,8,-.24],face:[-2,3,-.20],step:[-2,3],g:[78,115],axis:.17,flag:-.24,knees:[[-4,-2],[0,1]],
    hit:[81,103],cue:'the-ribs-fold-over-the-diagonal-rod'},
  'axle-recoil':{trunk:[1,7,.08],face:[0,0,-.09],step:[-7,3],g:[82,110],axis:-.14,flag:.21,knees:[[-5,-1],[1,0]],
    hit:[56,134],cue:'the-forward-knee-folds-and-the-back-leg-takes-the-weight'},
  'stagger-rock':{trunk:[-5,11,-.27],face:[-1,5,-.24],step:[-5,5],g:[78,116],axis:.24,flag:.27,knees:[[-6,-3],[1,2]],
    hit:[82,117],cue:'the-empty-ring-drops-across-the-kneeling-body'},
};

function hand(body,shoulder,g,angle) {
  const m=pivot([82,101],[g[0]-82,g[1]-101,angle]);
  seam(body,shoulder,g,8,p,p.fold,bronze);
  transfer(body,sources.idle,sleeve,fit([[89,87],[89,98]],[shoulder,g]));
  transfer(body,sources.idle,cuff,m);
  seam(body,g,m.to([84,101]),5,p,p.wood,p.tan);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),flag=plane(),composed=plane(),shift=pivot(hips,k.trunk),cap=attach(headBase,shift,k.face);
  const [l,r]=k.step,f=pivot([63,142],[l,k.lift?-8:0,l*.012]),b=pivot([94,142],[r,0,-r*.014]);
  const knees=k.knees??[[0,0],[0,0]];
  const kneeNear=[f.to([69,123])[0]+knees[0][0],f.to([69,123])[1]+knees[0][1]];
  const kneeRear=[b.to([90,123])[0]+knees[1][0],b.to([90,123])[1]+knees[1][1]];
  seam(body,shift.to([88,114]),kneeRear,13,p,p.wood,p.tan);
  transfer(body,sources.idle,bootRear,b);
  const nearHip=shift.to([78,112]),toeNear=f.to([65,142]);
  seam(body,nearHip,kneeNear,12,p,p.fold,p.raised);
  transfer(body,sources.idle,thighNear,fit([[76,113],[70,122]],[nearHip,kneeNear]));
  seam(body,kneeNear,toeNear,8,p,p.wood,p.tan);
  transfer(body,sources.idle,bootNear,fit([[70,122],[65,142]],[kneeNear,toeNear]));
  line(body,b.to([90,143]),b.to([99,143]),p.ink,1);
  if(!k.lift) line(body,f.to([57,143]),f.to([68,143]),p.ink,1);
  const d=attach(ribbonRoot,cap,[0,0,k.flag]),anchor=d.to(ribbonRoot);
  transfer(flag,sources.idle,ribbon,d);
  seam(flag,anchor,d.to([96,71]),4,p,p.wood,p.tan);
  seam(body,cap.to([87,69]),anchor,6,p,p.fold);
  seam(body,shift.to([82,89]),shift.to([85,115]),12,p);
  transfer(body,sources.idle,trunk,shift);
  const g=k.g;
  const maxAngle=Math.asin(Math.min(1,(142-g[1])/Math.hypot(29,39)))-Math.atan2(39,29);
  const m=pivot(primary,[g[0]-primary[0],g[1]-primary[1],Math.min(k.axis,maxAngle)]);
  const a=m.to(support),s=m.to(tipSeat),end=m.to(butt);
  seam(weapon,s,end,4,p,p.wood,p.tan);
  transfer(weapon,sources.idle,[[103,132],[108,134],[111,139],[112,143],[107,143],[102,137]],m);
  line(weapon,m.to([62,79]),m.to([69,88]),p.tan,1);
  transfer(weapon,sources.idle,ring,m);
  seam(weapon,s,m.to([61,78]),4,p,p.wood,p.tan);
  hand(body,shift.to([91,88]),g,k.trunk[2]);
  hand(body,shift.to([77,86]),a,k.trunk[2]);
  seam(body,shift.to([83,84]),cap.to([83,76]),8,p,p.fold,p.raised);
  transfer(body,sources.idle,head,cap);
  groundLayers([body,weapon,flag]);
  for(const l of [flag,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,ribbon:flag,composed},{grip:g,tip:solidPoint(weapon,m.to([48,64]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',support:a,
    loose_layers:{ribbon:{anchor,tip:solidPoint(flag,d.to([98,73]),7),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([id,k])=>paint(id,k))));
