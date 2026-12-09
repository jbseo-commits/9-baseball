import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x211a23, soot=0x2a2028, bronze=0x926e59, light=0xb89679, brown=0x584137;
const mid=0x6b4d40, railEdge=0x7c5a49, shade=0x3c2a2b, bright=0xe5b98b;

const raised={
  core:[88,99], head:[69,59], left:[59,79], right:[107,79], axle:[99,84],
  shell:[[62,65],[72,59],[84,61],[92,70],[107,75],[112,84],[116,96],[117,104],[108,116],[96,123],
    [82,122],[72,118],[62,113],[51,106],[49,93],[51,81],[55,73]],
  headShape:[[57,61],[59,54],[66,49],[73,49],[79,54],[82,60],[80,68],[72,73],[64,71],[58,68]],
  forward:[[39,78],[43,72],[52,67],[60,69],[69,70],[77,75],[77,81],[70,90],[60,94],[51,93],[43,88]],
  rightArm:[[95,70],[106,69],[116,63],[121,64],[123,71],[121,77],[115,83],[106,89],[99,91],[92,86]],
  rests:[[51,103],[73,101],[107,103],[116,111]],
  feet:[[49,142],[66,139],[111,143],[116,136]],
  legs:[[[43,109],[53,104],[64,109],[61,121],[62,130],[66,138],[62,144],[35,144],[32,140],[37,135],[40,126]],
    [[53,107],[62,106],[73,109],[76,115],[72,125],[69,136],[73,140],[57,140],[54,136],[57,124]],
    [[97,103],[108,102],[116,108],[119,118],[121,128],[123,136],[129,141],[126,144],[94,144],
     [93,139],[98,134],[97,128],[98,121],[93,113]],
    [[106,107],[117,105],[123,113],[123,125],[126,132],[125,138],[112,140],[109,134],[109,125]]],
  rails:[
    {center:[87,79],outline:[[77,86],[79,73],[80,58],[82,42],[83,28],[86,17],[87,12],[93,10],[100,11],
      [100,19],[97,28],[98,37],[94,46],[94,63],[92,75],[93,82],[89,87]]},
    {center:[105,84],outline:[[98,91],[98,79],[99,63],[101,49],[103,37],[103,25],[105,15],[108,11],
      [118,11],[121,14],[119,22],[116,32],[113,44],[112,57],[112,70],[111,78],[112,87],[106,94]]},
  ],
};

const folded={
  core:[85,117],head:[67,94],left:[54,107],right:[112,104],axle:[99,90],
  shell:[[53,91],[63,85],[76,86],[89,89],[102,94],[115,98],[121,108],[125,120],[119,128],
    [107,136],[96,139],[75,138],[63,133],[49,129],[40,122],[39,113],[43,104]],
  headShape:[[54,97],[57,90],[65,86],[75,88],[80,95],[78,101],[73,107],[64,106],[57,103]],
  forward:[[33,115],[36,107],[43,101],[53,98],[64,99],[70,105],[67,112],[57,121],[45,124],[36,120]],
  rightArm:[[100,102],[107,95],[113,92],[122,92],[127,99],[126,107],[121,115],[111,118],[104,115]],
  rests:[[49,116],[69,116],[110,112],[120,116]],
  feet:[[31,142],[58,138],[124,142],[136,138]],
  legs:[[[27,125],[37,117],[48,116],[54,121],[52,130],[48,135],[44,142],[37,144],[16,144],[14,140],[21,133]],
    [[47,120],[56,116],[67,117],[72,125],[66,131],[65,139],[50,142],[44,138],[47,132]],
    [[108,112],[121,113],[129,123],[134,133],[140,139],[146,143],[123,144],[114,141],[113,134],
     [108,128],[105,119]],
    [[122,115],[132,116],[138,123],[140,130],[146,134],[143,140],[128,141],[120,138],[122,130]]],
  rails:[
    {center:[103,79],outline:[[26,68],[30,66],[36,65],[50,66],[61,69],[72,69],[84,70],[101,72],
      [113,72],[119,74],[120,81],[116,84],[104,84],[85,82],[72,81],[54,80],[42,79],[30,78],[25,75]]},
    {center:[105,91],outline:[[25,79],[29,76],[39,77],[52,79],[62,81],[76,82],[90,82],[103,83],
      [114,83],[120,86],[119,92],[115,95],[102,94],[91,92],[79,92],[61,90],[46,89],[34,90],[26,88]]},
  ],
};

const poses={
  recoil:{body:[4,3,0.065],head:[1,-2,0.09],arms:[[0,0,-0.06],[2,-1,0.08]],rail:[0.04,-0.15],feet:[0,0],cue:'the-lower-lock-jaw-kicks-against-the-cross-brace'},
  'reload-draw':{body:[-2,2,-0.07],head:[-3,1,-0.09],arms:[[-5,-4,-0.19],[-1,1,0.08]],rail:[-0.18,0.04],feet:[0,0],cue:'the-forward-jaw-opens-while-the-rear-slot-holds'},
  'reload-latch':{body:[0,1,0.05],head:[-1,1,0.045],arms:[[-3,1,0.16],[3,0,-0.12]],rail:[0.04,-0.06],feet:[0,0],cue:'the-two-rail-locks-return-to-the-same-notch'},
  'retreat-cant':{body:[7,-3,0.12],head:[2,-1,0.12],arms:[[3,-4,0.12],[4,-1,0.08]],rail:[0.10,0.15],feet:[10,4],lift:true,cue:'front-foot-raises-and-the-rear-cross-brace-bears-the-load'},
  'retreat-set':{body:[7,0,-0.065],head:[0,0,-0.03],arms:[[0,1,-0.08],[3,1,-0.12]],rail:[-0.04,-0.06],feet:[12,4],cue:'the-front-shoe-resets-and-the-rails-level'},
  'crown-recoil':{body:[5,4,0.13],head:[6,-5,0.25],arms:[[0,1,0.06],[4,-1,0.11]],rail:[0.24,0.08],feet:[0,1],hit:[74,54],cue:'impact-rocks-the-head-and-upper-lock'},
  'frame-recoil':{body:[3,10,-0.10],head:[-4,2,-0.14],arms:[[-7,3,0.23],[3,2,-0.16]],rail:[-0.12,-0.20],feet:[-1,2],hit:[86,90],cue:'the-chest-diagonal-and-lock-bracket-close-over-one-another'},
  'axle-recoil':{body:[-3,8,0.08],head:[-1,1,-0.12],arms:[[-1,1,-0.05],[2,2,0.16]],rail:[0.08,-0.05],feet:[-8,3],hit:[55,127],cue:'the-front-knee-goes-low-and-the-shoe-slides-outward'},
  'stagger-rock':{body:[5,8,-0.16],head:[5,-2,-0.20],arms:[[-4,5,0.3],[5,3,0.14]],rail:[-0.19,0.21],feet:[-4,4],hit:[87,109],cue:'the-rails-pitch-in-opposite-directions-over-a-braced-foot'},
  'latch-break':{body:[3,8,0.09],head:[-4,2,-0.09],arms:[[-6,3,0.19],[5,2,-0.10]],rail:[0.06,0.32],feet:[-3,3],broken:true,hit:[106,80],cue:'the-outer-rail-splits-at-the-lower-notch'},
  'broken-rest':{body:[2,6,0.05],head:[-2,1,-0.035],arms:[[-3,2,0.13],[2,0,-0.04]],rail:[0.05,0.23],feet:[-2,2],broken:true,cue:'the-fractured-rail-hangs-from-the-surviving-hinge'},
};

function strap(image,a,b,w) {
  line(image,a,b,ink,w);
  line(image,a,b,brown,w-2);
  line(image,[a[0]-1,a[1]-2],[b[0]-1,b[1]-2],bronze,2);
}

function bearing(image,[x,y],r=4) {
  image.ellipse(x,y,r,r,ink);
  image.ellipse(x-1,y-1,r-1,r-1,railEdge);
  image.put(x-2,y-2,light);
}

function feet(body,pixels,form,motion,pose) {
  for (const i of [1,3,0,2]) {
    const start=form.feet[i],dx=pose.feet[i<2?0:1];
    const joint=motion.to(form.rests[i]);
    const shift=pivot(start,[dx,i===0&&pose.lift?-6:0,i===0?dx*0.006:0]);
    const boot=shift.to(start);
    strap(body,motion.to(form.core),joint,9);
    strap(body,joint,[boot[0],boot[1]-9],i%2===0?12:8);
    transfer(body,pixels,form.legs[i],shift);
    if (i===2) line(body,[boot[0]-7,143],[boot[0]+6,143],ink,1);
  }
}

function foldDeck(weapon,body,pixels,form,motion,pose,low) {
  const grip=motion.to(form.axle);
  let tip;
  for (const [i,beam] of form.rails.entries()) {
    const hinge=motion.to(beam.center);
    if (i===1&&pose.broken) {hinge[0]+=3;hinge[1]+=4;}
    const yaw=pivot(beam.center,[hinge[0]-beam.center[0],hinge[1]-beam.center[1],pose.rail[i]+pose.body[2]*0.55]);
    const mouth=low?(i===0?[31,74]:[33,84]):(i===0?[92,18]:[113,17]);
    strap(weapon,hinge,grip,8);
    strap(body,motion.to(form.core),hinge,10);
    const fracture=pose.broken&&i===1?(low?[[24,74],[36,75],[34,81],[31,81],[30,86],[24,86]]
      :[[105,7],[124,7],[124,21],[114,21],[113,17],[109,16],[108,21],[104,20]]):undefined;
    transfer(weapon,pixels,beam.outline,yaw,fracture);
    bearing(weapon,hinge,4);
    if (pose.broken&&i===1) {
      const splinter=yaw.to(low?[37,81]:[112,22]);
      const end=[splinter[0]-(low?6:2),splinter[1]+(low?5:-7)];
      line(weapon,splinter,end,ink,4);
      line(weapon,splinter,end,bronze,2);
      weapon.put(splinter[0]-1,splinter[1]-1,bright);
    }
    if (i===0) tip=solidPoint(weapon,yaw.to(mouth),5);
  }
  bearing(body,grip,5);
  bearing(weapon,grip,4);
  return {grip,tip};
}

function compose(name,pose,phase) {
  const low=phase===2,form=low?folded:raised,pixels=low?sources.folded:sources.raised;
  const body=plane(),weapon=plane(),composed=plane();
  const motion=pivot(form.core,pose.body);
  const center=motion.to(form.core);
  body.ellipse(...center,26,22,ink);
  body.ellipse(center[0]-2,center[1]-2,23,19,shade);
  feet(body,pixels,form,motion,pose);
  const gear=foldDeck(weapon,body,pixels,form,motion,pose,low);
  const arms=[];
  for (const [i,outline] of [form.forward,form.rightArm].entries()) {
    const base=i===0?form.left:form.right;
    const anchor=motion.to(base);
    const [dx,dy,angle]=pose.arms[i];
    const arm=pivot(base,[anchor[0]-base[0]+dx,anchor[1]-base[1]+dy,angle+pose.body[2]]);
    strap(body,center,arm.to(base),10);
    arms.push([outline,arm]);
  }
  const neck=motion.to(form.head);
  const [dx,dy,angle]=pose.head;
  const chin=pivot(form.head,[neck[0]-form.head[0]+dx,neck[1]-form.head[1]+dy,angle+pose.body[2]]);
  strap(body,motion.to([form.head[0]+12,form.head[1]+15]),chin.to(form.head),8);
  const staleRail=low?[[44,83],[108,83],[117,86],[116,91],[103,94],[63,93],[50,88]]
    :[[79,57],[94,59],[93,88],[84,94],[78,88]];
  transfer(body,pixels,form.shell,motion,staleRail);
  for (const [outline,arm] of arms) transfer(body,pixels,outline,arm);
  transfer(body,pixels,form.headShape,chin);
  groundLayers([body,weapon]);
  for (const layer of [weapon,body]) transfer(composed,layer.albedo);
  const hit=pose.hit?motion.to([pose.hit[0],pose.hit[1]+(low&&pose.hit[1]<75?29:0)]):undefined;
  return exportPose(name,{body,weapon,composed},{phase,hit,grip:gear.grip,tip:gear.tip,
    orientation:pose.cue,weapon_order:'back',loose_layers:{}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,pose])=>
  [compose(name,pose,1),compose(`phase2-${name}`,pose,2)])));
