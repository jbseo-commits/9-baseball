import { exportPose, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, plate=0x47383b, pewter=0x645152;
const timber=0x554038, bronze=0x936a49, brass=0xba8c5e, glint=0xe0b47e;
const clothShade=0x373932, clothMid=0x57574a, clothLight=0x7d7c68;
const hip=[80,78], shoulder=[85,55], hood=[72,48], leftHub=[64,56], rightHub=[88,55], belt=[95,77];
const shell=[[66,54],[73,51],[81,52],[86,53],[94,51],[96,58],[94,67],[95,74],[89,79],
  [84,84],[74,83],[69,77],[68,69],[66,62]];
const head=[[67,49],[67,46],[72,43],[77,42],[81,47],[83,52],[81,56],[74,57],[68,54]];
const leftCloth=[[44,46],[61,36],[72,29],[77,30],[77,40],[74,46],[70,50],[66,48],
  [62,52],[61,58],[59,63],[55,58],[49,53],[45,53]];
const rightCloth=[[78,29],[97,29],[113,27],[126,22],[128,30],[123,36],[122,45],[117,51],
  [116,56],[109,60],[101,63],[97,64],[91,58],[87,58],[84,47],[83,42],[80,37]];
const waistCloth=[[92,72],[100,71],[104,72],[110,76],[108,79],[102,78],[101,80],[108,84],
  [112,91],[106,89],[101,92],[100,93],[96,90],[92,87],[89,80]];
const legDetail=[[76,82],[84,82],[89,84],[91,89],[88,95],[84,95],[79,91]];

const poses={
  recoil:{body:[2,2,0.11],hood:[0,-2,0.04],wings:[0.18,-0.13],tail:0.22,
    pull:[61,68],hand:[88,76],leg:[[71,88,76,100],[84,94,83,110]],rail:[59,59],cue:'rail-kicks-back-while-the-near-sail-checks-the-turn'},
  'reload-draw':{body:[0,4,-0.12],hood:[-1,0,-0.12],wings:[0.38,0.03],tail:-0.12,
    pull:[66,76],hand:[75,61],leg:[[70,91,77,104],[85,96,85,113]],rail:[65,65],cue:'the-free-hand-catches-the-returned-weight-at-the-rail'},
  'reload-latch':{body:[1,1,0.04],hood:[0,0,0],wings:[0.22,-0.06],tail:0.09,
    pull:[64,73],hand:[80,58],leg:[[72,86,75,102],[86,92,85,106]],rail:[60,57],cue:'the-thumb-seats-the-weight-and-the-hood-comes-back-up'},
  'retreat-cant':{body:[7,-3,0.22],hood:[1,-1,0.13],wings:[0.47,0.13],tail:-0.48,
    pull:[63,68],hand:[93,67],leg:[[78,79,87,90],[90,85,97,102]],rail:[67,62],cue:'one-knee-tucks-while-the-near-wing-folds-into-the-backward-bank'},
  'retreat-set':{body:[6,2,-0.09],hood:[-1,0,-0.075],wings:[0.11,-0.26],tail:-0.19,
    pull:[65,73],hand:[90,70],leg:[[75,92,76,107],[91,90,97,105]],rail:[66,57],cue:'the-outboard-wing-opens-and-the-boots-brake-the-glide'},
  'crown-recoil':{body:[3,2,0.18],hood:[6,1,0.36],wings:[0.47,0.01],tail:0.24,
    pull:[64,72],hand:[94,73],leg:[[76,90,81,102],[90,95,88,109]],rail:[64,57],hit:[79,48],cue:'the-hood-whips-back-and-the-near-linen-folds'},
  'frame-recoil':{body:[6,8,-0.22],hood:[-3,1,-0.12],wings:[-0.06,0.20],tail:-0.36,
    pull:[59,68],hand:[92,84],leg:[[77,88,80,103],[90,93,99,109]],rail:[66,75],hit:[86,74],cue:'the-belt-doubles-over-and-the-shoulder-rail-slants-down'},
  'axle-recoil':{body:[2,5,0.03],hood:[0,0,-0.04],wings:[0.12,-0.07],tail:0.28,
    pull:[63,70],hand:[91,70],leg:[[69,93,62,114],[91,85,99,98]],rail:[58,62],hit:[67,103],cue:'the-forward-boot-drops-while-the-other-leg-jumps-wide'},
  'stagger-rock':{body:[-2,9,-0.29],hood:[0,-2,0.07],wings:[-0.32,0.31],tail:-0.3,
    pull:[58,75],hand:[85,83],leg:[[66,98,62,117],[88,99,89,118]],rail:[52,77],hit:[77,81],cue:'opposing-wings-roll-as-the-harness-loses-level'},
  'latch-break':{body:[-2,10,-0.17],hood:[-1,0,0.08],wings:[0.10,0.52],tail:-0.11,broken:true,
    pull:[58,74],hand:[91,86],leg:[[68,97,65,115],[87,97,95,115]],rail:[54,72],hit:[100,66],cue:'the-outboard-stay-kinks-and-the-sail-sags-on-its-front-seam'},
  'broken-rest':{body:[0,6,0.04],hood:[-1,0,-0.03],wings:[0.06,0.40],tail:0.13,broken:true,
    pull:[63,74],hand:[87,79],leg:[[73,92,76,111],[87,97,88,116]],rail:[57,65],cue:'the-damaged-stay-hangs-down-from-the-shoulder-hinge'},
};

function bar(image,a,b,width,base=timber,edge=bronze) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function garment(image,a,b,width) {
  bar(image,a,b,width,plate,pewter);
}

function clasp(image,[x,y],r) {
  image.ellipse(x,y,r,r,ink);
  image.ellipse(x-1,y-1,r-1,r-1,timber);
  image.put(x-1,y-1,brass);
}

function attach(point,body,angle) {
  const [x,y]=body.to(point);
  return pivot(point,[x-point[0],y-point[1],angle]);
}

function boot(body,hips,pose,far) {
  const [kx,ky,tx,ty]=pose, knee=[kx,ky],toe=[tx,ty];
  garment(body,hips,knee,far?9:11);
  bar(body,knee,toe,8,leather,pewter);
  line(body,[kx-3,ky],[kx-1,ky-2],0x756160,2);
  const tread=[Math.round((kx+tx)/2),Math.round((ky+ty)/2)];
  line(body,[tread[0]-2,tread[1]],[tread[0]+2,tread[1]-1],timber,2);
  body.put(tread[0]-2,tread[1]-1,bronze);
  line(body,[kx-2,ky+3],[kx+2,ky+4],bronze,1);
  line(body,[tx-3,ty+1],[tx+2,ty-1],ink,4);
  line(body,[tx-2,ty],[tx+1,ty-1],timber,2);
  body.put(tx-2,ty-1,bronze);
}

function leftWing(body,wing,shift,angle,pull) {
  const motion=attach(leftHub,shift,angle), a=motion.to(leftHub),low=motion.to([58,59]);
  transfer(wing,sources.idle,leftCloth,motion);
  bar(body,shift.to(shoulder),a,4);
  bar(body,a,motion.to([67,49]),3);
  bar(body,a,low,2);
  const cord=[low[0]+2,low[1]+6];
  line(body,low,cord,ink,2);
  line(body,cord,pull,timber,2);
  line(wing,a,solidPoint(wing,motion.to([63,53]),6),clothShade,3);
  return {anchor:a,tip:solidPoint(wing,motion.to([48,48]),8),layer:'back'};
}

function rightWing(body,wing,shift,angle,broken) {
  const motion=attach(rightHub,shift,angle), a=motion.to(rightHub), p=motion.to([125,25]);
  transfer(wing,sources.idle,rightCloth,motion,broken?[[112,27],[130,20],[129,55],[114,58],[112,50],[116,42]]:null);
  const hinge=motion.to([108,39]);
  bar(body,shift.to(shoulder),a,5);
  bar(body,a,motion.to([96,46]),3);
  if (broken) {
    const [x,y]=hinge;
    const kink=[x+3,y+11], tip=[x+9,y+22];
    bar(wing,motion.to([95,50]),hinge,3);
    bar(wing,hinge,kink,3);
    bar(wing,kink,tip,3);
    wing.poly([hinge,[x-1,y+9],[x+3,y+13],[x+6,y+21],tip,[x+13,y+15],
      [x+8,y+9],[x+9,y+7],[x+3,y+5]],clothShade);
    wing.poly([[x+1,y+3],[x+4,y+6],[x+10,y+14],[x+9,y+19],[x+5,y+12],[x+1,y+10]],clothMid);
    line(wing,[x+3,y+7],[x+9,y+15],clothLight,1);
    line(wing,hinge,[x+1,y+6],ink,2);
  }
  line(wing,a,solidPoint(wing,motion.to([90,53]),7),clothShade,3);
  return {anchor:a,tip:solidPoint(wing,broken?motion.to([106,52]):p,7),layer:'back'};
}

function sailTail(body,tail,shift,angle) {
  const motion=attach(belt,shift,angle),a=motion.to(belt);
  transfer(tail,sources.idle,waistCloth,motion);
  line(tail,a,solidPoint(tail,motion.to([99,78]),5),clothShade,4);
  bar(body,shift.to([87,74]),a,5);
  return {anchor:a,tip:solidPoint(tail,motion.to([103,88]),5),layer:'back'};
}

function launcher(weapon,a,b) {
  const end=[b[0]+3,b[1]+1];
  bar(weapon,a,end,3,timber,bronze);
  line(weapon,[b[0],b[1]],[b[0]+5,b[1]+1],ink,2);
  line(weapon,[b[0]+1,b[1]-1],[b[0]+4,b[1]],pewter,1);
  clasp(weapon,a,3);
  return solidPoint(weapon,b,3);
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),sail_near=plane(),sail_far=plane(),tail=plane(),composed=plane();
  const shift=pivot(hip,pose.body);
  const arms=shift.to(shoulder), grip=shift.to([83,57]), face=attach(hood,shift,pose.hood[2]+pose.body[2]);
  const hoodPose={from(x,y){return face.from(x-pose.hood[0],y-pose.hood[1]);}};
  boot(body,shift.to([83,80]),pose.leg[1],true);
  boot(body,shift.to([76,80]),pose.leg[0],false);
  const thigh=pivot([82,85],[pose.leg[1][0]-83,pose.leg[1][1]-91,pose.body[2]]);
  transfer(body,sources.idle,legDetail,thigh);
  const near=leftWing(body,sail_near,shift,pose.wings[0],pose.pull);
  const far=rightWing(body,sail_far,shift,pose.wings[1],pose.broken);
  const jacket=sailTail(body,tail,shift,pose.tail);
  garment(body,shift.to([72,60]),pose.pull,7);
  garment(body,arms,pose.hand,8);
  clasp(body,pose.pull,3);
  clasp(body,pose.hand,3);
  transfer(body,sources.idle,shell,shift);
  const strapA=shift.to([75,60]), strapB=shift.to([88,73]);
  line(body,strapA,strapB,ink,3);
  line(body,[strapA[0]-1,strapA[1]],[strapB[0]-1,strapB[1]],bronze,1);
  body.put(...shift.to([84,68]),glint);
  garment(body,shift.to([76,57]),shift.to([77,52]),7);
  transfer(body,sources.idle,head,hoodPose);
  clasp(body,grip,4);
  const tip=launcher(weapon,grip,pose.rail);
  if (name.startsWith('reload')) {
    line(body,pose.hand,[pose.hand[0]-3,pose.hand[1]-1],brass,1);
    line(body,pose.hand,[pose.hand[0]+2,pose.hand[1]+1],timber,2);
  }
  for (const layer of [sail_near,sail_far,tail,body,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,sail_near,sail_far,tail,composed},{grip,tip,
    hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{sail_near:near,sail_far:far,tail:jacket}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
