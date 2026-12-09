import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, wood=0x554038, hide=0x432d2d, plate=0x47383b, gray=0x645152;
const bronze=0x936a49, brass=0xba8c5e, skin=0xe0b47e, linen=0xd9c5a6, olive=0x57574a;
const hip=[82,103], head=[83,43], frameBase=[63,142], capePin=[92,61], ragPin=[83,93];
const visor=[[77,39],[80,35],[84,33],[88,33],[92,35],[98,42],[97,45],[94,48],[91,52],[88,55],
  [83,54],[80,51],[79,47],[76,45]];
const tunic=[[79,57],[85,53],[93,54],[98,58],[99,64],[96,74],[93,82],[95,90],[99,100],
  [98,110],[92,119],[86,120],[80,115],[75,117],[70,112],[72,104],[75,95],[74,86],[76,76]];
const sleeve=[[88,59],[94,59],[97,64],[98,70],[94,75],[89,76],[86,72],[86,67]];
const forepart=[[71,78],[75,74],[80,73],[85,70],[90,69],[93,71],[92,75],[87,79],[80,82],[75,85],[72,84]];
const trailing=[[92,58],[98,56],[103,59],[107,66],[110,73],[112,79],[112,84],[109,83],[107,87],[104,86],
  [101,81],[98,75],[94,69],[92,65]];
const hem=[[76,91],[83,91],[88,94],[93,98],[96,108],[100,112],[97,119],[92,116],[88,111],[88,118],
  [84,122],[81,117],[77,114],[74,110],[74,101]];
const footNear=[[68,105],[73,108],[78,111],[80,116],[77,123],[76,129],[76,136],[77,141],[74,144],
  [66,144],[64,141],[67,137],[69,131],[69,125],[67,120],[66,114]];
const footFar=[[85,108],[91,105],[96,108],[98,113],[97,119],[99,126],[101,132],[101,137],[104,141],
  [104,144],[94,144],[91,141],[93,137],[92,132],[89,127],[88,122],[86,118]];
const rail=[[54,34],[59,32],[61,48],[62,63],[62,80],[64,91],[62,107],[63,113],[68,113],[70,107],
  [68,89],[66,73],[66,58],[66,43],[65,34],[70,34],[72,43],[72,57],[73,72],[73,93],[73,108],
  [72,126],[71,136],[68,141],[55,142],[51,138],[51,120],[53,107],[54,89],[54,70],[53,53]];
const filledHead=[[47,30],[53,27],[57,24],[59,22],[64,21],[70,23],[74,27],[76,33],[75,37],
  [71,41],[65,42],[58,42],[55,38],[53,37],[48,36]];
const emptyHead=[[38,38],[42,35],[48,35],[55,37],[58,43],[58,49],[55,53],[49,55],[43,54],
  [40,51],[39,47],[37,44]];

const poses={
  recoil:{body:[4,0,0.125],head:[2,-2,0.13],feet:[0,2],angle:0.20,move:0,hood:0.17,rag:-0.11,empty:true,cue:'the-empty-prism-frame-tips-back-into-the-hand-stops'},
  'reload-draw':{body:[-2,4,-0.14],head:[-2,3,-0.16],feet:[-1,0],angle:-0.22,move:0,hood:-0.20,rag:0.13,empty:true,cue:'the-upper-catch-opens-while-the-frame-leans-forward-for-the-new-shard'},
  'reload-latch':{body:[0,1,-0.055],head:[-1,1,-0.065],feet:[0,0],angle:-0.08,move:1,hood:0.14,rag:-0.10,cue:'the-loaded-shutter-returns-toward-the-upright-notch'},
  'retreat-cant':{body:[7,-3,0.15],head:[3,-1,0.1],feet:[4,10],angle:0.16,move:8,hood:-0.32,rag:-0.27,lift:true,cue:'the-near-heel-rises-and-the-frame-is-carried-by-both-hands'},
  'retreat-set':{body:[7,2,-0.075],head:[-1,1,-0.065],feet:[6,10],angle:0.045,move:9,hood:-0.14,rag:-0.19,cue:'the-heel-and-the-lower-rail-set-down-in-sequence'},
  'crown-recoil':{body:[5,3,0.15],head:[6,-4,0.31],feet:[0,3],angle:0.10,move:1,hood:0.22,rag:0.16,hit:[91,42],cue:'the-visor-whips-back-over-the-steady-shutter'},
  'frame-recoil':{body:[-3,7,-0.2],head:[-4,2,-0.17],feet:[-3,2],angle:-0.23,move:0,hood:-0.25,rag:-0.23,hit:[82,76],cue:'the-elbows-and-the-frame-pitch-forward-from-a-midline-hit'},
  'axle-recoil':{body:[2,5,0.075],head:[0,1,-0.09],feet:[-8,4],angle:0.055,move:1,hood:0.18,rag:0.25,hit:[66,121],cue:'the-front-knee-gives-and-the-frame-stays-propped'},
  'stagger-rock':{body:[-3,8,-0.27],head:[-4,3,-0.19],feet:[-4,8],angle:-0.24,move:-1,hood:0.27,rag:0.24,hit:[78,92],cue:'the-frame-and-the-cap-fall-out-of-level-in-opposite-directions'},
  'latch-break':{body:[2,6,0.085],head:[-2,1,0.055],feet:[-2,5],angle:-0.16,move:1,hood:-0.20,rag:-0.17,broken:true,hit:[56,44],cue:'an-upper-tooth-breaks-off-while-the-lower-rail-stays-in-the-hands'},
  'broken-rest':{body:[3,4,0.035],head:[-1,0,-0.055],feet:[-1,4],angle:-0.105,move:2,hood:0.16,rag:0.19,broken:true,cue:'the-damaged-shutter-stays-in-the-frame-on-the-floor'},
};

function band(image,a,b,width,color=wood,lit=bronze) {
  line(image,a,b,ink,width);
  line(image,a,b,color,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],lit,1);
}

function transferAt(point,body,[dx,dy,angle]) {
  const [x,y]=body.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function loose(body,image,region,base,end,shift,lean,front) {
  const move=transferAt(base,shift,[0,0,lean]), a=move.to(base);
  transfer(image,sources.idle,region,move);
  band(body,shift.to([base[0]-4,base[1]-3]),a,5,hide,bronze);
  line(image,a,solidPoint(image,a,7),olive,3);
  return {anchor:a,tip:solidPoint(image,move.to(end),7),layer:front?'front':'back'};
}

function leg(body,shift,dx,front,lift) {
  const base=front?[71,143]:[99,143];
  const swing=pivot(base,[dx,lift?-4:0,dx*0.009]);
  band(body,shift.to(front?[78,107]:[89,107]),swing.to(front?[72,120]:[93,117]),12,plate,gray);
  transfer(body,sources.idle,front?footNear:footFar,swing);
  if (!lift) line(body,swing.to([base[0]-5,143]),swing.to([base[0]+3,143]),ink,1);
}

function hold(body,hand,from,lower) {
  const joint=[Math.round((hand[0]+from[0])/2)+1,Math.round((hand[1]+from[1])/2)+(lower?4:2)];
  band(body,from,joint,10,plate,gray);
  band(body,joint,hand,7,hide,bronze);
  const donor=lower?[79,79]:[91,66];
  transfer(body,sources.idle,lower?forepart:sleeve,pivot(donor,[joint[0]-donor[0],joint[1]-donor[1],lower?-0.11:0.26]));
  body.ellipse(...hand,3,3,ink);
  body.ellipse(hand[0]-1,hand[1]-1,2,2,skin);
  body.put(hand[0]-1,hand[1]-2,linen);
}

function prism(weapon,pose) {
  const move=pivot(frameBase,[pose.move,pose.lift?-5:0,pose.angle]);
  const cut=[[52,47],[63,46],[63,58],[59,60],[53,57]];
  transfer(weapon,sources.idle,rail,move,cut);
  const support=move.to([57,54]), grip=move.to([68,79]), head=move.to([64,38]);
  for (const points of [[[57,40],[57,66],[56,111],[56,134]],[[66,43],[67,70],[70,107],[69,134]]]) {
    for (let i=1;i<points.length;i++) {
      const a=move.to(points[i-1]),b=move.to(points[i]);
      band(weapon,a,b,4,wood,bronze);
    }
  }
  for (const y of [47,66,78,105,131]) {
    band(weapon,move.to([57,y]),move.to([69,y+1]),4,wood,brass);
  }
  const nw=move.to([57,132]), ne=move.to([69,132]);
  band(weapon,nw,ne,5,wood,bronze);
  if (pose.empty) {
    const open=pivot([48,53],[head[0]-48,head[1]-53,pose.angle]);
    transfer(weapon,sources.release,emptyHead,open);
  } else {
    const chip=pose.broken?[[47,24],[67,20],[71,24],[64,33],[58,37],[48,39]]:null;
    transfer(weapon,sources.idle,filledHead,move,chip);
    if (pose.broken) {
      const crack=move.to([65,32]);
      line(weapon,[crack[0],crack[1]-4],[crack[0]-3,crack[1]+3],ink,2);
      line(weapon,[crack[0]+1,crack[1]-4],[crack[0]-1,crack[1]+1],linen,1);
    }
  }
  band(weapon,support,move.to([58,57]),4,wood,bronze);
  band(weapon,grip,move.to([68,76]),4,wood,bronze);
  return {grip,support,tip:solidPoint(weapon,move.to([58,31]),10)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),cape=plane(),rag=plane(),composed=plane();
  const shift=pivot(hip,pose.body), [l,r]=pose.feet;
  leg(body,shift,r,false,false);
  leg(body,shift,l,true,pose.lift);
  const sewn=loose(body,cape,trailing,capePin,[106,82],shift,pose.hood,false);
  const lining=loose(body,rag,hem,ragPin,[83,117],shift,pose.rag,true);
  const tool=prism(weapon,pose);
  const gaze=transferAt(head,shift,pose.head);
  transfer(body,sources.idle,tunic,shift);
  hold(body,tool.support,shift.to([82,66]),false);
  hold(body,tool.grip,shift.to([93,68]),true);
  band(body,shift.to([85,60]),gaze.to([84,53]),8,plate,gray);
  transfer(body,sources.idle,visor,gaze);
  groundLayers([body,weapon,cape,rag]);
  for (const pane of [cape,weapon,body,rag]) transfer(composed,pane.albedo);
  const {grip,tip}=tool;
  return exportPose(name,{body,weapon,cape,rag,composed},{grip,tip,hit:pose.hit,orientation:pose.cue,
    weapon_order:'back',hands:[grip,tool.support],shaft:[grip,tool.support],loose_layers:{cape:sewn,rag:lining}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
