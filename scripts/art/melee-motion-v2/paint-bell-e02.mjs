import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, dark=0x322329, steel=0x47383b, plateShade=0x564447, facet=0x756160;
const wood=0x554038, leather=0x79583e, bronze=0x936a49, brass=0xba8c5e, paste=0xe0b47e;

const hips=[90,107], hood=[87,60], rightHip=[117,112], leftHip=[70,111];
const core=[[71,61],[80,53],[94,53],[112,58],[122,66],[124,81],[122,97],[131,111],[127,125],
  [109,133],[98,133],[92,125],[84,130],[67,131],[55,124],[60,112],[57,102],[61,91],[61,75]];
const helmet=[[78,59],[80,52],[86,48],[94,50],[99,57],[99,64],[95,72],[88,76],[81,72],[77,65]];
const upperArm=[[112,52],[121,52],[131,59],[140,65],[143,73],[140,81],[132,83],[124,80],[117,75],
  [109,70],[107,61]];
const forwardArm=[[65,73],[76,69],[82,76],[82,84],[76,93],[66,98],[60,94],[61,85]];
const boots=[[[64,112],[75,109],[83,114],[84,125],[79,134],[79,143],[70,144],[56,143],[55,137],
  [61,129],[62,121]],[[112,110],[121,109],[129,115],[132,127],[138,136],[141,143],[125,144],
  [118,140],[116,132],[114,126],[107,119]]];
const doors=[
  {base:[75,76],mouth:[58,73],outline:[[54,58],[58,54],[64,51],[69,49],[69,42],[72,38],[79,38],
    [82,42],[82,49],[79,55],[82,68],[84,81],[83,100],[79,109],[63,111],[57,109],[54,100],[53,84]]},
  {base:[110,82],mouth:[115,62],outline:[[91,66],[94,55],[100,51],[101,43],[105,40],[111,41],
    [115,49],[119,55],[120,68],[121,82],[121,95],[118,109],[111,115],[103,115],[95,112],[92,105],[90,92]]},
];

const poses={
  recoil:{body:[3,2,0.075],head:[0,0,0.09],feet:[0,0],arms:[[-3,-6,-0.18],[2,0,0.04]],
    panels:[[-4,-4,0.23],[3,2,-0.07]],cloth:-3,cue:'the-firing-leaf-kicks-open-above-the-catch'},
  'reload-draw':{body:[-2,1,-0.05],head:[-3,1,-0.07],feet:[0,0],arms:[[-7,-1,0.08],[0,2,-0.16]],
    panels:[[-6,-2,0.15],[4,0,-0.15]],cloth:3,cue:'one-leaf-opens-to-load-the-door-bolt'},
  'reload-latch':{body:[1,1,0.05],head:[-1,0,0.06],feet:[0,0],arms:[[-1,-4,-0.08],[0,0,0.09]],
    panels:[[2,0,-0.14],[-3,0,0.08]],cloth:1,cue:'the-two-leaves-lock-along-the-shoulder-slot'},
  'retreat-cant':{body:[7,-4,0.12],head:[2,-1,0.10],feet:[9,4],lift:true,arms:[[2,-3,0.14],[2,-1,0.11]],
    panels:[[5,-2,0.07],[6,-1,0.12]],cloth:-5,cue:'front-boot-raises-while-the-doors-shield-the-open-side'},
  'retreat-set':{body:[6,0,-0.065],head:[0,-1,-0.08],feet:[10,5],arms:[[4,1,-0.05],[0,-1,-0.12]],
    panels:[[6,0,0.02],[4,1,-0.12]],cloth:4,cue:'the-doors-settle-on-the-new-standing-line'},
  'crown-recoil':{body:[4,4,0.12],head:[6,-5,0.26],feet:[1,1],arms:[[1,-2,0.13],[4,0,0.1]],
    panels:[[1,-2,0.22],[5,1,0.10]],cloth:-5,hit:[87,54],cue:'the-helm-recoils-over-the-tilted-leaves'},
  'frame-recoil':{body:[2,9,-0.10],head:[-4,3,-0.12],feet:[-2,2],arms:[[-8,2,0.24],[3,1,-0.10]],
    panels:[[-4,2,0.19],[1,6,-0.22]],cloth:5,hit:[90,87],cue:'the-center-latch-folds-in-against-the-breastplate'},
  'axle-recoil':{body:[-3,8,0.09],head:[-1,2,-0.12],feet:[-8,3],arms:[[1,2,-0.05],[2,2,0.18]],
    panels:[[-2,5,-0.07],[2,4,0.17]],cloth:4,hit:[69,126],cue:'the-front-knee-collapses-while-the-leaf-stays-in-hand'},
  'stagger-rock':{body:[5,7,-0.15],head:[5,-1,-0.18],feet:[-4,4],arms:[[-6,5,0.20],[5,2,0.15]],
    panels:[[-4,-3,0.32],[6,4,-0.27]],cloth:-6,hit:[95,106],cue:'the-two-door-plates-open-to-opposite-angles'},
  'latch-break':{body:[3,8,0.10],head:[-3,3,-0.11],feet:[-3,3],arms:[[-3,5,0.14],[5,4,0.02]],
    panels:[[-4,4,0.32],[4,3,0.08]],cloth:6,broken:true,hit:[73,78],cue:'the-front-latch-fractures-and-the-leaf-stays-on-one-hinge'},
  'broken-rest':{body:[2,6,0.04],head:[-2,2,-0.05],feet:[-2,2],arms:[[-2,4,0.11],[3,2,0.05]],
    panels:[[-4,3,0.25],[3,3,0.02]],cloth:4,broken:true,cue:'the-broken-front-door-hangs-below-the-surviving-catch'},
};

function brace(image,a,b,w=8) {
  line(image,a,b,ink,w);
  line(image,a,b,steel,w-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],facet,2);
}

function bolt(image,[x,y],s=4) {
  image.ellipse(x,y,s,s,ink);
  image.ellipse(x-1,y-1,s-1,s-1,leather);
  image.put(x-2,y-2,brass);
}

function cloak(pixels,body,motion,drag) {
  const knot=[123,88],[x,y]=motion.to(knot);
  const outline=[[117,81],[124,84],[133,91],[145,99],[155,107],[154,112],[144,110],
    [140,115],[148,125],[141,130],[135,125],[131,121],[127,112],[124,104],[117,95]];
  const angle=-drag*0.035;
  const swing=pivot(knot,[x-knot[0],y-knot[1],angle]);
  const overlap=Math.max(0,Math.max(...outline.map(point=>swing.to(point)[0]))-155);
  const cloth=pivot(knot,[x-knot[0]-overlap,y-knot[1],angle]);
  const a=cloth.to(knot);
  transfer(pixels,sources.open,outline,cloth);
  line(pixels,a,cloth.to([127,93]),steel,4);
  brace(body,motion.to([115,85]),a,8);
  return {anchor:solidPoint(pixels,a),tip:solidPoint(pixels,cloth.to([140,122]),7),layer:'back'};
}

function underplate(body,motion) {
  const plates=[
    [[67,77],[77,69],[88,65],[103,66],[113,75],[110,89],[101,95],[86,94],[74,90]],
    [[68,92],[82,86],[101,89],[110,98],[107,109],[95,114],[78,111],[70,105]],
    [[72,106],[84,101],[101,106],[108,117],[101,127],[89,129],[81,123],[72,123]],
  ];
  for (const [i,shape] of plates.entries()) {
    body.poly(shape.map(motion.to),ink);
    body.poly(shape.map(([x,y])=>motion.to([x+1,y-1])),i===0?steel:dark);
    body.poly(shape.slice(0,5).map(([x,y])=>motion.to([x+2,y+2])),plateShade);
    const [a,b,c]=shape.map(motion.to);
    line(body,[a[0]+3,a[1]-2],b,facet,2);
    line(body,b,c,facet,2);
    bolt(body,[b[0]+1,b[1]+4],3);
    bolt(body,[c[0]+1,c[1]+4],3);
  }
  line(body,motion.to([99,70]),motion.to([83,118]),wood,9);
  line(body,motion.to([97,71]),motion.to([81,117]),bronze,2);
  line(body,motion.to([100,77]),motion.to([89,112]),leather,2);
  const ribs=[[[70,80],[75,77],[81,76]],[[67,87],[74,83],[79,83]],[[70,94],[75,91],[81,89]],
    [[74,100],[83,96],[91,97]],[[77,109],[86,103],[95,105]],[[78,117],[87,111],[98,115]]];
  for (const [i,[a,b,c]] of ribs.entries()) {
    line(body,motion.to(a),motion.to(b),ink,2);
    line(body,motion.to(b),motion.to(c),ink,3);
    line(body,motion.to([b[0],b[1]-2]),motion.to([c[0]-1,c[1]-2]),i%2===0?facet:plateShade,2);
    line(body,motion.to([a[0]+1,a[1]-2]),motion.to([b[0]-2,b[1]-1]),bronze,1);
  }
}

function panel(image,body,motion,arm,pose,i) {
  const part=doors[i], origin=motion.to(part.base),[dx,dy,spin]=pose.panels[i];
  const turn=pivot(part.base,[origin[0]-part.base[0]+dx,origin[1]-part.base[1]+dy,spin+pose.body[2]*0.55]);
  const grip=turn.to(part.base);
  const isBroken=i===0&&pose.broken;
  const chip=isBroken?[[52,95],[63,94],[65,100],[61,102],[63,113],[52,114]]:null;
  transfer(image,sources.closed,part.outline,turn,chip);
  brace(body,arm,grip,12);
  bolt(body,grip);
  bolt(image,grip);
  if (isBroken) {
    const edge=turn.to([61,98]),end=turn.to([66,106]);
    line(image,edge,end,ink,4);
    line(image,edge,end,paste,2);
    line(image,turn.to([63,94]),turn.to([65,99]),wood,3);
  }
  return {grip,tip:solidPoint(image,turn.to(part.mouth),5),kind:'door-leaf',layer:'front'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),fabric=plane(),composed=plane();
  const motion=pivot(hips,pose.body),corePoint=motion.to(hips);
  body.ellipse(...corePoint,33,28,ink);
  body.ellipse(corePoint[0]-1,corePoint[1]-2,30,24,dark);
  [leftHip,rightHip].forEach((joint,i)=>{
    const anchor=[i===0?67:127,141],boot=pivot(anchor,[pose.feet[i],i===0&&pose.lift?-7:0,i===0?pose.feet[i]*0.006:0]);
    brace(body,corePoint,motion.to(joint),15);
    brace(body,motion.to(joint),boot.to([anchor[0],129]),13);
    transfer(body,sources.closed,boots[i],boot);
    if (i===1) line(body,boot.to([122,143]),boot.to([133,143]),ink,1);
  });
  const armMotions=[forwardArm,upperArm].map((outline,i)=>{
    const base=i===0?[73,81]:[121,69],a=motion.to(base),[dx,dy,tilt]=pose.arms[i];
    return {outline,base,turn:pivot(base,[a[0]-base[0]+dx,a[1]-base[1]+dy,tilt+pose.body[2]])};
  });
  const left=panel(weapon,body,motion,armMotions[0].turn.to(armMotions[0].base),pose,0);
  const right=panel(offhand,body,motion,armMotions[1].turn.to(armMotions[1].base),pose,1);
  const guard=[[61,77],[75,63],[95,54],[116,65],[125,92],[117,121],[103,129],[69,126],[61,109]];
  body.poly(guard.map(motion.to),ink);
  body.poly(guard.map(([x,y])=>motion.to([x+2,y+2])),steel);
  underplate(body,motion);
  const oldLeaf=[[54,44],[81,43],[79,61],[85,84],[88,80],[93,54],[116,52],[122,101],[115,110],
    [97,109],[86,103],[80,106],[55,111]];
  transfer(body,sources.open,core,motion,oldLeaf);
  const nativeChest=[[73,61],[77,53],[90,52],[94,59],[93,69],[92,78],[89,86],[87,94],
    [83,102],[75,104],[70,100],[75,92],[77,87],[73,82],[74,74]];
  transfer(body,sources.open,nativeChest,motion);
  const mail=[[73,73],[77,68],[86,68],[88,73],[86,79],[81,82],[76,80],[72,77]];
  const inset=motion.to([72,85]);
  transfer(body,sources.open,mail,pivot([79,75],[inset[0]-79,inset[1]-75,pose.body[2]-0.17]));
  for (const [i,arm] of armMotions.entries()) {
    transfer(body,sources.open,arm.outline,arm.turn,oldLeaf);
    bolt(body,(i===0?left:right).grip);
  }
  const chin=motion.to(hood),[dx,dy,angle]=pose.head;
  transfer(body,sources.open,helmet,pivot(hood,[chin[0]-hood[0]+dx,chin[1]-hood[1]+dy,angle+pose.body[2]]));
  const cape=cloak(fabric,body,motion,pose.cloth);
  groundLayers([body,weapon,offhand,fabric]);
  for (const layer of [fabric,body,weapon,offhand]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,offhand,cape:fabric,composed},{grip:left.grip,tip:left.tip,
    hit:pose.hit?motion.to(pose.hit):undefined,offhand:right,orientation:pose.cue,weapon_order:'front',loose_layers:{cape}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
