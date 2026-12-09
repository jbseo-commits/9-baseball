import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, oak=0x554038, copper=0x936a49, ochre=0xa67c52, brass=0xba8c5e;
const bone=0xd9c5a6, light=0xefe1c2, deepSea=0x375653, green=0x578375, iron=0x57574a;

const catcher={
  core:[95,102], joints:[[65,79],[90,106]], hinges:[[85,64],[113,72]],
  rims:[[[48,56],[51,48],[59,43],[65,38],[77,33],[85,31],[93,35],[95,43],[89,53],[81,57],
    [81,61],[73,67],[59,67],[52,64]],[[76,63],[83,54],[91,48],[104,38],[119,34],[130,37],
    [133,42],[129,49],[125,61],[119,68],[112,73],[105,76],[93,73],[82,69]]],
  frame:[[72,61],[85,53],[99,57],[110,62],[124,66],[128,77],[126,90],[124,98],[133,110],[135,122],
    [125,132],[114,134],[101,132],[89,128],[79,128],[66,123],[62,114],[65,104],[65,96],[60,88],[63,77]],
  jaws:[[[14,76],[16,70],[24,66],[31,66],[39,70],[45,73],[51,71],[59,72],[69,76],[73,83],
    [67,90],[55,88],[47,86],[40,88],[33,93],[22,94],[16,91]],
  [[20,111],[29,104],[43,102],[50,105],[55,109],[64,107],[75,105],[87,104],[95,105],[99,110],[98,118],
   [90,123],[77,124],[64,125],[53,123],[45,128],[36,131],[25,129],[23,124],[31,122],[34,120],
   [32,117],[25,116],[20,116]]],
  feet:[[41,142],[118,142],[66,138],[138,139]],
  legs:[[[40,114],[48,112],[53,121],[48,130],[47,139],[45,144],[31,144],[29,139],[35,134],[34,126]],
    [[100,117],[110,116],[120,117],[126,123],[126,133],[131,143],[114,144],[108,141],[109,134],[104,129]],
    [[63,121],[74,121],[77,127],[76,136],[70,140],[58,140],[57,136],[62,130]],
    [[124,111],[132,110],[138,115],[143,126],[145,133],[144,141],[130,141],[128,135],[130,128]]],
};
const gate={
  core:[95,111],joints:[[43,113],[77,116]],hinges:[[65,86],[112,91]],
  rims:[[[25,83],[31,73],[48,62],[62,56],[78,53],[92,55],[98,62],[92,70],[82,77],[73,85],
    [58,90],[41,90],[30,88]],[[58,89],[69,77],[84,68],[97,60],[110,56],[124,58],[135,63],
    [140,70],[135,79],[126,88],[113,95],[90,96],[74,93],[62,94]]],
  frame:[[49,85],[65,78],[82,81],[95,83],[111,82],[129,86],[135,97],[136,106],[140,117],
    [138,126],[128,134],[111,134],[97,137],[83,135],[71,133],[53,135],[44,125],[43,113],[39,103]],
  jaws:[[[18,130],[18,122],[23,112],[30,106],[38,102],[46,105],[51,114],[46,122],[42,132],[34,140],
    [25,143],[19,139]],[[44,132],[48,123],[56,117],[65,115],[72,109],[82,108],[90,111],[92,118],
    [88,126],[77,129],[67,131],[62,140],[58,144],[47,143],[42,140]]],
  feet:[[27,141],[116,142],[75,140],[141,139]],
  legs:[[[20,120],[29,116],[36,121],[36,133],[32,140],[26,144],[18,141],[17,133]],
    [[102,115],[111,115],[122,118],[125,129],[124,138],[122,144],[106,144],[104,140],[106,131]],
    [[71,121],[82,121],[89,129],[87,137],[83,142],[70,142],[64,138],[67,129]],
    [[128,111],[139,110],[146,117],[148,127],[149,139],[137,142],[130,136],[131,129]]],
};

const poses={
  recoil:{frame:[4,2,0.055],lids:[-0.06,0.10],jaws:[[3,3,0.04],[4,-3,-0.12]],foot:[0,0],cue:'lower-clamp-kicks-back-on-the-second-shot'},
  'reload-draw':{frame:[-2,1,-0.055],lids:[0.02,-0.10],jaws:[[-4,-6,-0.12],[1,1,0.07]],foot:[0,0],cue:'upper-intake-opens-before-the-lower-intake'},
  'reload-latch':{frame:[1,2,0.06],lids:[-0.11,0.05],jaws:[[0,1,0.13],[-4,3,-0.12]],foot:[-1,0],cue:'lower-clamp-seats-as-the-lid-seals'},
  'retreat-cant':{frame:[7,-4,0.13],lids:[0.13,0.08],jaws:[[6,0,0.15],[7,-4,0.13]],foot:[11,4],lift:true,cue:'front-feet-lift-and-the-rear-couplings-brace'},
  'retreat-set':{frame:[6,1,-0.07],lids:[0.06,-0.13],jaws:[[3,3,0.05],[7,0,-0.015]],foot:[12,2],cue:'the-intakes-set-behind-the-old-waterline'},
  'crown-recoil':{frame:[3,5,0.11],lids:[-0.20,0.19],jaws:[[2,-1,0.06],[2,1,-0.02]],foot:[0,1],hit:[82,47],cue:'the-two-shell-hinges-rock-in-opposite-directions'},
  'frame-recoil':{frame:[2,9,-0.11],lids:[0.04,-0.09],jaws:[[0,1,-0.20],[5,4,0.19]],foot:[-2,2],hit:[101,91],cue:'the-central-pump-and-catcher-couplings-fold-together'},
  'axle-recoil':{frame:[-4,8,0.07],lids:[0.02,0.10],jaws:[[-2,1,-0.04],[1,3,0.17]],foot:[-9,3],hit:[47,127],cue:'the-foreleg-buckles-before-the-shells-settle'},
  'stagger-rock':{frame:[3,8,-0.19],lids:[-0.17,0.18],jaws:[[2,-6,0.13],[0,5,-0.20]],foot:[-4,5],hit:[94,109],cue:'the-paired-intakes-shear-past-the-tilted-gearbox'},
  'latch-break':{frame:[4,8,0.10],lids:[0.04,0.22],jaws:[[3,-3,0.12],[4,3,0.24]],foot:[-4,4],broken:true,hit:[88,104],cue:'the-lower-catcher-ends-in-a-bent-broken-tooth'},
  'broken-rest':{frame:[2,5,0.035],lids:[0.04,0.15],jaws:[[2,1,0.02],[2,3,0.17]],foot:[-3,2],broken:true,cue:'the-fractured-catcher-stays-down-on-its-coupling'},
};

function brace(image,a,b,w) {
  line(image,a,b,ink,w);
  line(image,a,b,oak,w-2);
  line(image,[a[0]-1,a[1]-2],[b[0]-1,b[1]-2],copper,2);
}

function bearing(image,[x,y],s=5) {
  image.ellipse(x,y,s,s,ink);
  image.ellipse(x-1,y-1,s-1,s-1,oak);
  image.ellipse(x-1,y-2,Math.max(1,s-3),Math.max(1,s-3),copper);
  image.put(x-2,y-3,brass);
}

function claw(pixels,body,asset,form,motion,pose,i,low) {
  const base=form.joints[i],center=motion.to(base);
  const [dx,dy,rotation]=pose.jaws[i];
  const joint=[center[0]+dx,Math.min(low?120:115,center[1]+dy)];
  const angle=rotation+pose.frame[2]*0.65;
  let align=pivot(base,[joint[0]-base[0],joint[1]-base[1],angle]);
  const overlap=Math.max(...form.jaws[i].map(point=>align.to(point)[1]))-143;
  if (overlap>0) {
    joint[1]-=overlap;
    align=pivot(base,[joint[0]-base[0],joint[1]-base[1],angle]);
  }
  const breakTooth=i===1&&pose.broken;
  const chipped=low?[[42,133],[53,129],[52,125],[58,122],[56,117]]:[[27,123],[36,120],[30,117],[31,111],[34,108],[22,108],[18,114],[19,125]];
  transfer(pixels,asset,form.jaws[i],align,breakTooth?chipped:undefined);
  const neck=align.to(low?(i?[62,122]:[30,116]):(i?[52,114]:[40,78]));
  brace(pixels,neck,joint,low?7:9);
  brace(body,motion.to([101,low?109:98]),joint,11);
  bearing(pixels,joint,5);
  bearing(body,joint,4);
  if (!low) {
    line(pixels,[neck[0]+2,neck[1]+2],[joint[0]-1,joint[1]+3],deepSea,2);
    line(pixels,[neck[0]+3,neck[1]+1],[joint[0]-2,joint[1]+2],green,1);
  }
  if (breakTooth) {
    const a=align.to(low?[55,129]:[39,123]);
    const b=[a[0]+4,a[1]-3],c=[a[0]+1,a[1]+5];
    if (low) brace(pixels,align.to([55,118]),align.to([67,121]),5);
    pixels.poly([a,b,c,[c[0]-4,c[1]-1]],ink);
    line(pixels,a,b,bone,2);
    pixels.put(a[0]+1,a[1]-1,light);
  }
  const tip=solidPoint(pixels,align.to(low?(i?[49,138]:[22,133]):(i?(breakTooth?[45,112]:[27,109]):[20,76])),6);
  return {grip:joint,tip,kind:'catcher',layer:'front'};
}

function drawFeet(body,asset,form,motion,pose,low) {
  for (const i of [2,3,0,1]) {
    const nominal=form.feet[i],dx=pose.foot[i%2],raised=i===0&&pose.lift;
    const groundMove=pivot(nominal,[dx,raised?-6:0,i===0?dx*0.007:0]);
    const joint=groundMove.to([nominal[0],nominal[1]-10]);
    const hip=motion.to([nominal[0]+(i%2?-9:10),low?119:112]);
    if (i===0) brace(body,motion.to([77,low?111:110]),hip,10);
    brace(body,hip,joint,i<2?11:7);
    transfer(body,asset,form.legs[i],groundMove);
    const toe=groundMove.to(nominal);
    if (i===1) line(body,[toe[0]-5,143],[toe[0]+4,143],ink,1);
    if (i<2) line(body,[joint[0]-4,joint[1]-1],[joint[0]+2,joint[1]+1],iron,2);
  }
}

function compose(name,pose,phase) {
  const low=phase===2,form=low?gate:catcher,pixels=low?sources.gate:sources.catcher;
  const body=plane(),weapon=plane(),offhand=plane(),composed=plane();
  const motion=pivot(form.core,pose.frame);
  const core=motion.to(form.core);
  body.ellipse(...core,25,19,ink);
  body.ellipse(core[0]-2,core[1]-1,22,16,oak);
  drawFeet(body,pixels,form,motion,pose,low);
  const upper=claw(weapon,body,pixels,form,motion,pose,0,low);
  const lower=claw(offhand,body,pixels,form,motion,pose,1,low);
  for (const [i,hinge] of form.hinges.entries()) {
    const rest=motion.to(hinge), tilt=pose.lids[i]+pose.frame[2]*0.45;
    brace(body,core,rest,9);
    bearing(body,rest,4);
    transfer(body,pixels,form.rims[i],pivot(hinge,[rest[0]-hinge[0],rest[1]-hinge[1],tilt]));
  }
  const oldClamp=low?[[47,114],[63,109],[89,107],[94,112],[92,128],[78,130],[67,131],[54,137],[43,135]]
    :[[61,104],[88,101],[100,105],[101,116],[91,122],[63,125]];
  transfer(body,pixels,form.frame,motion,oldClamp);
  groundLayers([body,weapon,offhand]);
  for (const layer of [body,weapon,offhand]) transfer(composed,layer.albedo);
  const hit=pose.hit?motion.to([pose.hit[0],pose.hit[1]+(low&&pose.hit[1]<70?23:0)]):undefined;
  return exportPose(name,{body,weapon,offhand,composed},{phase,hit,grip:upper.grip,tip:upper.tip,offhand:lower,
    orientation:pose.cue,weapon_order:'front',loose_layers:{}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,pose])=>
  [compose(name,pose,1),compose(`phase2-${name}`,pose,2)])));
