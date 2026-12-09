import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, dark=0x432d2d, wood=0x554038, steel=0x47383b, bronze=0x936a49;
const brass=0xba8c5e, shine=0xe0b47e, burgundy=0x392229, wine=0x66363c, rust=0x834644, rose=0xa25d58;

const frame=[[56,103],[55,94],[53,83],[53,70],[58,61],[59,52],[61,44],[64,37],[68,35],[70,27],
  [74,27],[77,35],[88,36],[96,32],[102,32],[106,36],[106,43],[102,47],[97,49],[93,59],[85,67],
  [80,76],[78,84],[81,96],[81,104],[73,111],[64,112],[59,110]];
const wheel=[[60,119],[60,108],[66,105],[73,104],[81,106],[87,110],[92,118],[94,126],[91,134],
  [86,140],[79,142],[70,141],[64,136],[60,129]];
const frontFoot=[[54,110],[62,108],[65,115],[60,121],[55,128],[52,137],[48,144],[37,144],[35,141],
  [44,135],[46,128],[49,119]];
const backFoot=[[79,111],[87,110],[93,114],[94,122],[97,132],[103,138],[103,144],[91,144],[89,139],
  [87,133],[84,127],[78,121]];
const bell=[[88,45],[93,42],[101,42],[104,44],[104,49],[107,54],[110,58],[112,63],[113,68],
  [111,72],[102,74],[93,71],[84,69],[81,66],[84,61],[86,56],[87,51]];
const closed=[[30,91],[31,87],[38,85],[43,84],[48,85],[55,87],[58,93],[57,98],[49,102],[42,100],
  [38,97],[32,96]];
const open=[[29,89],[33,85],[39,84],[42,86],[45,88],[52,88],[56,91],[58,95],[55,101],[49,103],
  [41,102],[33,100],[29,97],[29,94],[33,94],[38,95],[41,93],[37,90],[32,90]];

const poses={
  recoil:{tower:[2,1,0.08],hook:[4,1,0.07],bell:[0,-1,0.16],front:[0,0,0],back:[0,0,0],cloth:-5,
    mouth:'open',cue:'the-latch-kicks-as-the-returning-cable-goes-slack'},
  'reload-draw':{tower:[-2,2,-0.055],hook:[-4,-1,-0.13],bell:[0,1,-0.16],front:[0,0,0],back:[0,0,0],cloth:2,
    mouth:'open',cue:'the-lock-opens-to-catch-the-returning-weight'},
  'reload-latch':{tower:[1,3,0.045],hook:[0,3,0.07],bell:[0,2,0.06],front:[-1,0,0],back:[0,0,0],cloth:1,
    mouth:'closed',cue:'the-return-stop-seats-the-gate-over-the-chain'},
  'retreat-cant':{tower:[6,-4,0.10],hook:[4,-1,0.18],bell:[2,0,-0.20],front:[9,-7,-0.09],back:[2,0,0],cloth:-6,
    mouth:'closed',cue:'the-front-brace-lifts-as-the-wheel-rolls-back'},
  'retreat-set':{tower:[5,0,-0.06],hook:[2,0,-0.1],bell:[1,-1,0.10],front:[10,0,0.10],back:[3,0,0],cloth:4,
    mouth:'closed',cue:'the-brace-resets-as-the-bell-centers'},
  'crown-recoil':{tower:[4,3,0.12],hook:[2,2,0.1],bell:[3,-3,0.30],front:[0,0,0],back:[1,0,0],cloth:-7,
    mouth:'closed',hit:[72,50],cue:'upper-support-and-bell-roll-away-from-the-hit'},
  'frame-recoil':{tower:[2,8,-0.13],hook:[-5,3,0.20],bell:[1,2,-0.15],front:[-2,0,0],back:[1,0,0],cloth:6,
    mouth:'open',hit:[64,86],cue:'the-frame-folds-while-the-gate-spreads'},
  'axle-recoil':{tower:[-4,7,0.05],hook:[-1,3,-0.06],bell:[-1,1,0.08],front:[-8,0,-0.13],back:[1,0,0],cloth:4,
    mouth:'closed',hit:[51,123],cue:'the-front-brace-folds-and-the-wheel-pivots'},
  'stagger-rock':{tower:[5,8,-0.16],hook:[-2,4,0.20],bell:[3,2,0.27],front:[-3,0,0.08],back:[4,0,0],cloth:-6,
    mouth:'open',hit:[67,106],cue:'bell-and-lock-swing-in-opposite-directions'},
  'latch-break':{tower:[3,8,0.09],hook:[-3,5,0.20],bell:[2,3,0.15],front:[-3,0,-0.05],back:[2,0,0],cloth:6,
    mouth:'open',broken:true,hit:[51,96],cue:'the-lower-lock-jaw-cracks-and-hangs-from-the-pin'},
  'broken-rest':{tower:[2,5,0.04],hook:[-2,3,0.15],bell:[1,4,0.11],front:[-1,0,0],back:[2,0,0],cloth:3,
    mouth:'open',broken:true,cue:'the-cracked-jaw-stays-dropped-below-the-upper-guide'},
};

function brace(image,a,b,w) {
  line(image,a,b,ink,w);
  line(image,a,b,wood,w-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],bronze,1);
}

function pin(image,[x,y],s=4) {
  image.ellipse(x,y,s,s,ink);
  image.ellipse(x-1,y-1,s-1,s-1,wood);
  image.put(x-2,y-2,brass);
}

function streamer(pixels,[x,y],wave) {
  const a=[x+3,y+10],b=[x+3+wave,y+30],c=[x+12+wave,y+50];
  const outline=[[x-2,y],[x+3,y+1],[a[0]+3,a[1]],[b[0]+3,b[1]],[c[0]+2,c[1]-3],c,
    [c[0]-5,c[1]-4],[b[0]-2,b[1]+4],[a[0]-3,a[1]],[x-3,y+3]];
  pixels.poly(outline,burgundy);
  line(pixels,[x,y+1],a,wine,3);
  line(pixels,a,b,rust,3);
  line(pixels,b,c,wine,3);
  line(pixels,[a[0]-1,a[1]],[b[0]-1,b[1]-4],rose,1);
  return {anchor:solidPoint(pixels,[x,y],3),tip:solidPoint(pixels,c,3),layer:'front'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),hanging=plane(),cloth=plane(),composed=plane();
  const motion=pivot([72,107],pose.tower);
  const foundation=motion.to([71,106]);
  const axle=[75+Math.round(pose.tower[0]*0.45),123];
  const left=pivot([45,141],pose.front),right=pivot([96,142],pose.back);
  brace(body,foundation,left.to([54,121]),11);
  brace(body,foundation,right.to([88,121]),11);
  brace(body,foundation,axle,14);
  transfer(body,sources.upright,backFoot,right);
  transfer(body,sources.upright,frontFoot,left);
  transfer(body,sources.upright,wheel,pivot([75,123],[axle[0]-75,0,pose.front[0]*0.025]));
  line(body,[right.to([96,142])[0]-5,143],[right.to([96,142])[0]+4,143],ink,1);
  const mount=motion.to([56,91]);
  const hook=pivot([49,91],[mount[0]-56+pose.hook[0],mount[1]-91+pose.hook[1],pose.hook[2]+pose.tower[2]]);
  const grip=hook.to([52,91]);
  brace(body,foundation,grip,10);
  transfer(body,sources.upright,frame,motion,[[77,58],[89,54],[94,60],[88,73],[82,83],[79,78]]);
  pin(body,grip);
  transfer(weapon,pose.mouth==='open'?sources.released:sources.upright,pose.mouth==='open'?open:closed,hook);
  pin(weapon,grip);
  const tether=solidPoint(weapon,hook.to(pose.mouth==='open'?[37,90]:[42,87]),6);
  if (pose.broken) {
    const crack=hook.to([38,97]),end=[crack[0]+2,crack[1]+7];
    brace(weapon,crack,end,5);
    line(weapon,crack,[end[0]+1,end[1]-2],shine,1);
  }
  const hanger=motion.to([98,42]);
  const [dx,dy,angle]=pose.bell;
  const swing=pivot([98,42],[hanger[0]-98+dx,hanger[1]-42+dy,angle+pose.tower[2]*0.4]);
  const bellGrip=swing.to([98,42]);
  brace(body,motion.to([91,40]),bellGrip,7);
  brace(hanging,bellGrip,swing.to([97,52]),7);
  transfer(hanging,sources.upright,bell,swing);
  pin(hanging,bellGrip,3);
  const bellTip=solidPoint(hanging,swing.to([110,66]),5);
  const banner=streamer(cloth,motion.to([77,56]),pose.cloth);
  groundLayers([body,weapon,hanging,cloth]);
  for (const layer of [body,cloth,weapon,hanging]) transfer(composed,layer.albedo);
  const hit=pose.hit?motion.to(pose.hit):undefined;
  return exportPose(name,{body,weapon,offhand:hanging,banner:cloth,composed},{grip,tip:tether,tether,hit,
    offhand:{grip:bellGrip,tip:bellTip,kind:'hanging-bell',layer:'front'},orientation:pose.cue,
    weapon_order:'front',loose_layers:{banner}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
