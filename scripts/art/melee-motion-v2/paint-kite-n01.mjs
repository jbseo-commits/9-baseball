import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {follow,kite as p,material,seam} from './kite-normal-motion.mjs';

const core=[82,119], headRoot=[56,112], plateRoot=[47,124], wingJoint=[71,112], rearJoint=[100,105], tailJoint=[118,107];
const pelt=[[56,114],[66,113],[77,112],[91,113],[103,111],[116,112],[122,116],[123,123],
  [116,130],[105,132],[92,131],[82,134],[67,132],[60,128],[52,122],[51,114]];
const brow=[[30,125],[34,122],[39,121],[45,117],[50,115],[55,117],[60,121],[55,126],
  [49,130],[41,133],[36,133],[33,135],[30,132]];
const cape=[[27,123],[31,117],[38,105],[45,97],[52,92],[61,90],[67,90],[73,94],[77,100],
  [79,110],[80,116],[75,121],[68,126],[60,130],[54,128],[48,124],[41,123],[36,124],[29,125]];
const farWing=[[60,91],[67,88],[74,86],[80,83],[89,82],[96,84],[103,88],[109,94],[113,101],[115,108],
  [109,112],[104,112],[99,107],[94,104],[90,103],[84,104],[79,103],[72,98],[68,95]];
const tailShape=[[114,107],[117,103],[120,99],[124,97],[128,93],[134,91],[140,89],[142,90],
  [141,94],[138,97],[133,99],[127,102],[123,106],[118,110],[115,111]];
const nose=[[27,126],[31,124],[35,121],[39,119],[43,119],[47,121],[50,124],[48,126],[41,128],[34,129],[29,131],[28,130]];
const paws=[
  [[38,127],[44,126],[49,128],[49,133],[46,138],[45,142],[38,144],[33,143],[34,139],[37,136]],
  [[75,127],[81,125],[87,126],[90,129],[89,134],[85,137],[84,142],[79,144],[72,144],[70,141],[73,138]],
  [[113,125],[119,126],[123,128],[123,133],[121,136],[124,141],[122,144],[114,144],[109,143],[109,139],[112,135]],
];
const steps=[[40,142],[80,142],[117,142]], knees=[[43,130],[82,130],[117,130]], hips=[[55,122],[84,121],[114,120]];
const poses={
  recoil:{body:[3,-1,.09],head:[1,-2,.08],plate:[1,-3,-.03],feet:[0,2,4],wing:[.19,.07],tail:-.17,
    cue:'the-folded-front-wing-kicks-up-after-the-low-shot'},
  'reload-draw':{body:[0,4,-.15],head:[-3,2,-.17],plate:[1,1,-.14],feet:[-1,1,2],wing:[.19,-.14],tail:.12,
    cue:'the-closed-wing-folds-low-over-the-forepaw'},
  'reload-latch':{body:[1,1,-.06],head:[-1,0,-.07],plate:[0,0,.01],feet:[0,1,1],wing:[-.07,-.09],tail:.06,
    cue:'the-tent-roof-settles-before-the-tail-lowers'},
  'retreat-cant':{body:[9,-2,.15],head:[-2,0,-.17],plate:[1,-2,.08],feet:[5,7,9],wing:[-.15,.14],tail:.35,lift:true,
    cue:'the-forepaw-lifts-as-the-short-canopy-trails'},
  'retreat-set':{body:[8,3,-.07],head:[0,1,-.08],plate:[0,1,-.09],feet:[5,7,8],wing:[.20,.05],tail:.17,
    cue:'the-front-claw-replants-with-the-tail-still-counterweighted'},
  'crown-recoil':{body:[4,1,.10],head:[4,-3,.20],plate:[0,0,.05],feet:[0,1,4],wing:[-.08,.21],tail:-.13,hit:[55,112],
    cue:'the-crown-recoils-faster-than-the-wing-cords'},
  'frame-recoil':{body:[-2,5,-.18],head:[-1,3,-.14],plate:[-1,1,-.13],feet:[-3,0,4],wing:[.17,.12],tail:.11,hit:[84,107],
    cue:'the-two-wings-fold-in-opposite-arcs-as-the-body-compresses'},
  'axle-recoil':{body:[1,5,.03],head:[0,1,-.08],plate:[-2,0,-.14],feet:[-8,1,6],wing:[-.11,.03],tail:.23,hit:[36,136],
    cue:'the-foreclaw-slips-while-the-rear-paw-braces'},
  'stagger-rock':{body:[-3,6,-.21],head:[-2,3,-.13],plate:[2,2,-.13],feet:[-4,2,7],wing:[.22,.20],tail:.30,hit:[65,113],
    cue:'the-canopy-pitches-low-with-the-tail-still-raised'},
};

function foot(body,shift,pose,i) {
  const dx=pose.feet[i],lift=pose.lift&&i===0, tr=pivot(steps[i],[dx,lift?-7:0,dx*.015]),a=shift.to(hips[i]),k=tr.to(knees[i]);
  seam(body,a,k,12,p.moss,p.olive);
  material(body,sources.idle,a,k,hips[i],knees[i],4);
  seam(body,k,tr.to([steps[i][0]+1,137]),8,p.umber,p.ridge);
  transfer(body,sources.idle,paws[i],tr);
  if(!lift) line(body,[steps[i][0]+dx-4,143],[steps[i][0]+dx+4,143],p.ink,2);
}

function cloth(body,layer,shift,pose,which) {
  const [joint,shape,tip,bend]=which==='tent'?[wingJoint,cape,[30,122],pose.wing[0]]:
    which==='rear'?[rearJoint,farWing,[84,84],pose.wing[1]]:[tailJoint,tailShape,[139,93],pose.tail];
  const wing=follow(joint,shift,[0,0,bend]),a=wing.to(joint);
  transfer(layer,sources.idle,shape,wing);
  const seamTo=which==='tent'?[67,104]:which==='rear'?[95,99]:[126,101];
  seam(layer,a,wing.to(seamTo),5,p.olive,p.light);
  seam(body,shift.to(which==='tail'?[110,113]:[joint[0]-6,joint[1]+6]),a,7,p.moss,p.ridge);
  return {anchor:a,tip:solidPoint(layer,wing.to(tip),9),layer:which==='tent'?'front':'back'};
}

function launcher(body,weapon,shift,pose) {
  const tr=follow(plateRoot,shift,pose.plate),grip=tr.to(plateRoot);
  transfer(weapon,sources.idle,nose,tr);
  seam(weapon,grip,tr.to([28,128]),6,p.umber,p.ridge);
  seam(body,shift.to([57,122]),grip,8,p.moss,p.ridge);
  groundLayers([weapon]);
  const [u,v]=tr.to([25,128]);
  return {grip,tip:solidPoint(weapon,[u,Math.min(v,143)],7)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),tent=plane(),rear=plane(),tail=plane(),composed=plane();
  const shift=pivot(core,pose.body),head=follow(headRoot,shift,pose.head);
  for(const i of [2,1,0]) foot(body,shift,pose,i);
  seam(body,shift.to([63,116]),shift.to([112,117]),20,p.moss,p.ridge);
  for (const [a,b] of [[[58,114],[67,120]],[[65,110],[77,117]],[[74,110],[83,119]],
    [[84,111],[95,119]],[[96,110],[106,118]],[[106,112],[114,120]]]) {
    seam(body,shift.to(a),shift.to(b),7,p.umber,p.ridge);
  }
  transfer(body,sources.idle,pelt,shift);
  const tentRig=cloth(body,tent,shift,pose,'tent'), rearRig=cloth(body,rear,shift,pose,'rear'), tailRig=cloth(body,tail,shift,pose,'tail');
  seam(body,shift.to([67,118]),head.to(headRoot),11,p.hide,p.ridge);
  transfer(body,sources.idle,brow,head);
  const held=launcher(body,weapon,shift,pose);
  groundLayers([body,weapon,tent,rear,tail]);
  for(const layer of [rear,tail,body,tent,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,tent,rear,tail,composed},{...held,hit:pose.hit,orientation:pose.cue,
    weapon_order:'front',loose_layers:{tent:tentRig,rear:rearRig,tail:tailRig}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([id,pose])=>compose(id,pose))));
