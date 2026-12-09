import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const hips=[82,112], headRoot=[79,74], tagRoot=[91,109], coatRoot=[94,110], red=0x66363a, shade=0x89494b;
const head=[[72,65],[76,61],[80,60],[85,62],[89,66],[90,70],[87,75],[87,79],[83,83],
  [77,83],[73,80],[71,75],[71,69]];
const chest=[[74,81],[80,77],[86,76],[93,78],[99,82],[102,87],[101,95],[98,101],[99,107],
  [96,113],[89,116],[82,117],[76,114],[71,110],[70,103],[71,96],[71,90]];
const leftLeg=[[63,115],[69,112],[74,112],[78,117],[77,123],[73,130],[73,137],[72,142],[66,143],
  [58,143],[54,142],[56,138],[60,135],[61,131],[62,125],[60,120]];
const rightLeg=[[87,117],[93,113],[99,116],[101,121],[99,126],[99,131],[103,137],[105,140],[105,142],
  [99,143],[94,142],[91,139],[90,135],[88,130],[86,124]];
const tag=[[89,106],[94,106],[97,109],[96,113],[97,119],[96,123],[93,122],[92,119],[90,119],[89,116],[89,111]];
const tail=[[95,106],[100,107],[104,109],[107,113],[107,118],[105,121],[101,119],[98,117],[96,113]];
const disc=[[54,86],[56,82],[60,80],[65,80],[69,83],[72,87],[74,94],[73,100],[70,105],[67,107],
  [62,107],[59,104],[55,101],[53,95],[53,89]];
const guard=[[75,89],[79,89],[85,91],[91,92],[94,94],[92,99],[87,101],[82,99],[78,98],[75,96]];
const sleeve=[[89,81],[94,78],[99,80],[103,85],[104,88],[101,91],[96,92],[91,90],[89,86]];
const palm=[[41,85],[43,81],[46,80],[48,82],[51,83],[52,87],[49,90],[46,90],[43,89],[41,88]];
const plans={
  recoil:{body:[4,0,.15],face:[2,-2,.10],feet:[0,3],wrist:[71,94],elbow:[84,95],free:[56,88],
    wheel:-.22,cloth:[.29,.14],open:true,cue:'the-empty-throwing-hand-opens-as-the-wax-plate-angles-back'},
  'reload-draw':{body:[-2,5,-.18],face:[-2,2,-.16],feet:[-3,1],wrist:[66,106],elbow:[82,102],free:[71,105],
    wheel:.31,cloth:[-.16,.22],cue:'the-free-hand-presses-the-wax-face-in-under-the-chest'},
  'reload-latch':{body:[1,1,-.03],face:[-1,0,-.03],feet:[0,1],wrist:[74,99],elbow:[88,93],free:[79,100],
    wheel:.08,cloth:[.08,-.12],cue:'the-round-plate-sets-in-front-of-the-hip'},
  'retreat-cant':{body:[6,-2,.21],face:[1,-1,.09],feet:[4,9],wrist:[82,98],elbow:[92,92],free:[84,103],
    wheel:-.34,cloth:[-.25,-.32],lift:true,cue:'one-boot-lifts-behind-the-tucked-wax-plate'},
  'retreat-set':{body:[9,2,-.08],face:[-1,1,-.12],feet:[6,10],wrist:[80,104],elbow:[93,101],free:[85,107],
    wheel:.22,cloth:[.14,.19],cue:'the-far-boot-sets-and-the-plate-comes-forward-again'},
  'crown-recoil':{body:[3,0,.12],face:[5,-5,.30],feet:[0,2],wrist:[77,99],elbow:[89,94],free:[86,103],
    wheel:.09,cloth:[.24,-.13],hit:[85,65],cue:'the-visor-snaps-up-while-the-wax-plate-stays-near-the-chest'},
  'frame-recoil':{body:[-2,5,-.23],face:[-3,2,-.14],feet:[-3,3],wrist:[66,107],elbow:[83,101],free:[73,110],
    wheel:.31,cloth:[.21,-.25],hit:[81,97],cue:'the-breastplate-folds-and-both-hands-guard-the-wax'},
  'axle-recoil':{body:[1,5,.05],face:[0,1,-.10],feet:[-6,4],wrist:[75,103],elbow:[86,101],free:[80,108],
    wheel:.14,cloth:[-.17,.24],hit:[65,124],cue:'the-front-knee-sinks-as-the-plate-remains-upright'},
  'stagger-rock':{body:[-4,7,-.25],face:[-2,3,-.23],feet:[-5,5],wrist:[61,110],elbow:[80,105],free:[63,117],
    wheel:.41,cloth:[.30,.24],open:true,hit:[78,105],cue:'the-open-hand-reaches-below-the-plate-as-the-hilt-tilts-down'},
};

function fabric(layer,body,m,root,shape,tip,angle,side) {
  const t=attach(root,m,[0,0,angle]),anchor=t.to(root);
  transfer(layer,sources.idle,shape,t);
  seam(layer,anchor,t.to([root[0]+1,root[1]+4]),4,p,red,shade);
  seam(body,m.to([root[0]-3,root[1]-2]),anchor,6,p);
  return {anchor,tip:solidPoint(layer,t.to(tip),7),layer:side};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),seal=plane(),coat=plane(),composed=plane(),shift=pivot(hips,k.body),
    visor=attach(headRoot,shift,k.face);
  const [l,r]=k.feet, f=pivot([65,143],[l,k.lift?-6:0,l*.015]),b=pivot([99,143],[r,0,-r*.015]);
  seam(body,shift.to([77,111]),f.to([69,123]),14,p,p.shade,p.raised);
  seam(body,shift.to([89,112]),b.to([94,122]),14,p,p.fold,p.raised);
  transfer(body,sources.idle,rightLeg,b);transfer(body,sources.idle,leftLeg,f);
  line(body,b.to([94,143]),b.to([103,143]),p.ink,1);
  if(!k.lift) line(body,f.to([55,143]),f.to([68,143]),p.ink,1);
  const tagRig=fabric(seal,body,shift,tagRoot,tag,[95,121],k.cloth[0],'front');
  const tailRig=fabric(coat,body,shift,coatRoot,tail,[104,117],k.cloth[1],'back');
  seam(body,shift.to([82,86]),shift.to([84,112]),17,p,p.fold,p.tan);
  transfer(body,sources.idle,chest,shift);
  const s=shift.to([94,85]), other=shift.to([77,87]);
  seam(body,s,k.elbow,11,p,red,shade);
  seam(body,k.elbow,k.wrist,8,p,p.wood,p.tan);
  seam(body,other,k.free,8,p,p.fold,p.tan);
  transfer(body,sources.idle,sleeve,attach([94,85],shift,[0,0,k.body[2]*.55]));
  transfer(body,sources.idle,guard,fit([[92,96],[77,94]],[k.elbow,k.wrist]));
  if(k.open) transfer(body,sources.release,palm,pivot([48,87],[k.free[0]-48,k.free[1]-87,k.body[2]]));
  else seam(body,k.free,[k.free[0]-2,k.free[1]+1],6,p,p.wood,p.gold);
  seam(body,k.wrist,[k.wrist[0]-1,k.wrist[1]+1],6,p,p.wood,p.tan);
  seam(body,shift.to([81,88]),visor.to([82,79]),8,p);
  transfer(body,sources.idle,head,visor);
  const grip=k.wrist,m=pivot([72,94],[grip[0]-72,grip[1]-94,k.wheel]);
  transfer(weapon,sources.idle,disc,m);
  seam(weapon,grip,m.to([69,94]),5,p,red,shade);
  groundLayers([body,weapon,coat,seal]);
  for(const layer of [coat,body,seal,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,coat,seal,composed},{grip,tip:solidPoint(weapon,m.to([54,94]),7),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{seal:tagRig,coat:tailRig}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([name,k])=>paint(name,k))));
