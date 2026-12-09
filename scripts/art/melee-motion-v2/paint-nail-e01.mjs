import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';

const ink=0x211a23, edge=0x2a2028, trim=0x312229, coat=0x3f3036, fold=0x4b3a3e;
const ash=0x645055, steel=0x746366, dirt=0x584137, leather=0x6b4d40, brass=0x926e59;
const tan=0xb89679, sheen=0xe1d0b7, bronze=0x775954, metalRail=0x554448;
const waist=[78,97], neck=[76,49], mantle=[88,57], seat=[94,69];
const hood=[[62,42],[66,39],[71,36],[76,34],[81,34],[86,38],[89,43],[88,48],[86,53],
  [81,56],[75,55],[71,53],[68,50],[65,48],[64,45],[62,44]];
const chest=[[72,52],[77,49],[84,51],[90,56],[93,64],[92,72],[91,82],[91,94],[88,103],
  [83,112],[77,110],[71,108],[66,111],[64,105],[64,97],[68,90],[68,83],[67,72],[69,62]];
const shoulder=[[72,56],[79,52],[86,54],[89,60],[91,65],[88,70],[81,70],[78,67],[73,63]];
const rackShape=[[85,31],[86,28],[89,29],[91,32],[93,30],[97,30],[98,33],[101,32],[103,30],
  [106,33],[107,41],[105,49],[108,52],[107,60],[105,68],[108,77],[106,84],[100,88],[93,85],[88,79],
  [87,67],[85,54],[84,43]];
const tails=[[87,55],[93,57],[96,63],[100,70],[107,75],[111,81],[114,86],[118,94],[116,99],[111,96],
  [106,93],[106,101],[110,110],[110,117],[106,115],[103,109],[102,103],[98,101],[96,109],[92,105],
  [89,99],[88,90],[86,79],[85,65]];
const frontBoot=[[60,103],[66,104],[70,108],[69,114],[68,123],[66,128],[67,136],[64,143],[53,144],
  [51,141],[55,137],[60,134],[60,128],[59,121],[59,111]];
const rearBoot=[[87,105],[93,107],[97,114],[98,121],[98,129],[101,136],[105,140],[103,144],
  [91,144],[89,141],[92,137],[92,133],[91,123],[87,115]];
const wrist=[[41,77],[44,75],[49,76],[53,75],[57,76],[58,79],[56,82],[52,83],[48,81],[43,82],[41,80]];
const poses={
  recoil:{body:[5,0,.12],face:[3,-2,.07],feet:[0,3],g:[59,66],el:[67,77],rails:[2,-3,.20],cape:-.16,
    cue:'the-upper-slot-shutters-and-the-rack-kicks-onto-the-hips'},
  'reload-draw':{body:[-1,6,-.21],face:[-3,3,-.13],feet:[-2,1],g:[65,84],el:[66,82],rails:[-3,1,-.19],cape:.26,
    cue:'the-sentry-ducks-and-brings-the-wrist-key-to-the-front-rack-edge'},
  'reload-latch':{body:[2,3,0],face:[-2,0,-.05],feet:[0,1],g:[58,77],el:[67,82],rails:[0,0,-.04],cape:.05,
    cue:'the-wrist-lock-returns-and-the-four-spikes-stand-level'},
  'retreat-cant':{body:[11,-3,.18],face:[-3,0,-.17],feet:[6,11],g:[65,72],el:[74,82],rails:[2,-1,.28],cape:.45,lift:true,
    cue:'the-front-boot-lifts-as-the-vertical-rack-loads-the-back-foot'},
  'retreat-set':{body:[10,3,-.08],face:[-1,2,-.04],feet:[6,10],g:[66,88],el:[73,90],rails:[1,0,-.09],cape:.24,
    cue:'the-front-boot-plants-under-the-low-grid'},
  'crown-recoil':{body:[5,0,.15],face:[6,-3,.23],feet:[0,2],g:[61,76],el:[75,84],rails:[0,-1,.09],cape:-.21,hit:[87,42],
    cue:'the-hood-tips-back-with-the-spike-tray-still-seated'},
  'frame-recoil':{body:[-3,8,-.25],face:[-3,2,-.15],feet:[-2,3],g:[55,92],el:[66,91],rails:[0,1,-.21],cape:.26,hit:[69,77],
    cue:'the-slim-waist-folds-and-the-rack-leans-through-the-cloak'},
  'axle-recoil':{body:[1,6,.09],face:[0,0,-.09],feet:[-9,5],g:[56,83],el:[66,86],rails:[-1,2,.12],cape:.11,hit:[54,126],
    cue:'the-fore-shin-slips-forward-with-the-rack-held-high'},
  'stagger-rock':{body:[-4,9,-.30],face:[-3,4,-.13],feet:[-4,7],g:[51,101],el:[61,97],rails:[3,3,.18],cape:.37,hit:[65,84],
    cue:'the-heavy-rack-rolls-against-the-body-and-the-wrist-checks-the-fall'},
  'latch-break':{body:[4,6,.09],face:[1,0,.04],feet:[-1,4],g:[60,92],el:[73,92],rails:[0,3,.19],cape:-.14,hit:[101,61],
    broken:true,cue:'one-of-four-rail-tips-snaps-with-the-frame-tied-to-the-hips'},
  'broken-rest':{body:[3,4,-.04],face:[0,0,-.08],feet:[0,2],g:[61,87],el:[71,88],rails:[0,1,.10],cape:.10,
    broken:true,cue:'the-shortened-rail-hangs-from-the-intact-mount'},
  'low-recoil':{body:[4,9,-.12],face:[0,1,-.08],feet:[-4,5],g:[57,96],el:[68,91],rails:[-1,3,.09],cape:.37,
    cue:'the-waist-slot-kicks-with-the-front-knee-still-bent'},
  'low-draw':{body:[-2,10,-.20],face:[-2,3,-.13],feet:[-4,6],g:[62,105],el:[67,96],rails:[-1,4,-.19],cape:.18,
    cue:'the-sentry-folds-over-the-low-feed-before-rising'},
  'low-latch':{body:[3,6,-.04],face:[0,0,-.05],feet:[-1,3],g:[62,95],el:[70,93],rails:[0,1,.07],cape:.19,
    cue:'the-low-feed-closes-before-the-leading-foot-comes-in'},
  'quick-high-recoil':{body:[8,-3,.18],face:[4,-1,.04],feet:[3,6],g:[64,66],el:[76,71],rails:[1,-1,.25],cape:-.30,
    cue:'the-quick-upper-recoil-keeps-the-rear-leg-forward'},
  'quick-high-draw':{body:[4,3,-.07],face:[0,2,-.10],feet:[1,5],g:[73,76],el:[78,84],rails:[-2,0,-.10],cape:.17,
    cue:'a-short-hand-movement-reseats-the-upper-slot'},
  'quick-high-latch':{body:[4,1,.06],face:[0,0,-.03],feet:[0,3],g:[61,71],el:[71,80],rails:[0,-1,.06],cape:.04,
    cue:'the-rack-rises-without-a-second-long-windup'},
  'quick-low-recoil':{body:[10,7,.05],face:[-2,1,-.11],feet:[4,9],g:[64,94],el:[78,88],rails:[2,4,.12],cape:.41,
    cue:'the-low-slot-fires-as-the-sentry-braces-wide'},
  'quick-low-draw':{body:[6,10,-.18],face:[-3,2,-.12],feet:[1,9],g:[70,101],el:[77,96],rails:[-1,3,-.15],cape:.33,
    cue:'the-wrist-folds-back-and-the-straight-front-leg-recovers-last'},
  'quick-low-latch':{body:[4,6,-.05],face:[-1,2,-.06],feet:[0,6],g:[69,91],el:[76,92],rails:[0,0,.11],cape:.16,
    cue:'the-fast-waist-feed-locks-with-the-hood-still-low'},
};

function brace(image,a,b,width,base=coat,light=ash) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],light,1);
}

function foldLimb(body,a,b,width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const p=(u,v)=>[Math.round(a[0]+u*dx-dy*v/len),Math.round(a[1]+u*dy+dx*v/len)];
  brace(body,a,b,width,fold,ash);
  line(body,p(.16,-width*.29),p(.60,-width*.28),tan,2);
  line(body,p(.30,width*.25),p(.86,width*.24),trim,2);
  line(body,p(.67,-width*.16),p(.91,-width*.12),steel,1);
  line(body,p(.84,-width*.40),p(.96,width*.30),dirt,2);
  body.put(...p(.10,-width*.28),steel);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function boot(body,shift,dx,near,lift) {
  const foot=near?[61,141]:[98,141], knee=near?[62,112]:[94,116];
  const t=pivot(foot,[dx,lift?-8:0,dx*.012]),k=t.to(knee), ankle=t.to([foot[0]+2,137]);
  foldLimb(body,shift.to(near?[69,101]:[87,104]),k,12);
  foldLimb(body,k,ankle,9);
  transfer(body,sources.idle,near?frontBoot:rearBoot,t);
  brace(body,ankle,t.to([foot[0],141]),6,dirt,brass);
  if(!lift) line(body,[foot[0]+dx-7,143],[foot[0]+dx+5,143],ink,2);
}

function rail(body,weapon,shift,pose) {
  const t=follow(seat,shift,pose.rails), grip=t.to(seat);
  transfer(weapon,sources.idle,rackShape,t,pose.broken?[[98,28],[108,28],[108,45],[100,47],[98,43]]:null);
  for(const [x,y,l,b] of [[86,30,90,steel],[92,33,94,ash],[98,32,99,ash],[104,34,104,bronze]]) {
    const headY=pose.broken&&x===104?46:y;
    brace(weapon,t.to([x,headY]),t.to([l,74]),4,metalRail,b);
    if(!pose.broken||x!==104) {
      line(weapon,t.to([x-2,y]),t.to([x+2,y+1]),edge,2);
      weapon.put(...t.to([x-1,y]),b);
    }
  }
  brace(weapon,t.to([88,64]),t.to([105,70]),6,dirt,tan);
  if(pose.broken) {
    line(weapon,t.to([100,47]),t.to([103,48]),sheen,2);
    line(weapon,t.to([100,45]),t.to([102,47]),brass,1);
  }
  foldLimb(body,shift.to([84,60]),grip,11);
  brace(body,grip,shift.to([87,92]),7,dirt,brass);
  return {grip,tip:solidPoint(weapon,t.to([87,31]),8)};
}

function lock(body,offhand,shift,pose) {
  const [x,y]=pose.g, t=pivot([52,79],[x-52,y-79,pose.body[2]+.12]);
  const arm=shift.to([76,59]);
  foldLimb(body,arm,pose.el,11);
  foldLimb(body,pose.el,pose.g,8);
  body.ellipse(x,y,4,4,ink);
  line(body,[x-2,y-1],[x+2,y-2],sheen,2);
  transfer(offhand,sources.idle,wrist,t);
  brace(offhand,t.to([44,79]),pose.g,5,dirt,tan);
  return {grip:pose.g,tip:solidPoint(offhand,t.to([43,79]),4),layer:'front',kind:'wrist-lock'};
}

function compose(id,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),cape=plane(),composed=plane();
  const s=pivot(waist,pose.body), head=follow(neck,s,pose.face), drape=follow(mantle,s,[0,0,pose.cape]);
  const anchor=drape.to(mantle);
  boot(body,s,pose.feet[1],false,false);
  boot(body,s,pose.feet[0],true,pose.lift);
  transfer(cape,sources.idle,tails,drape);
  brace(cape,anchor,drape.to([95,69]),6,coat,ash);
  line(cape,drape.to([101,85]),drape.to([112,83]),fold,2);
  line(cape,drape.to([104,83]),drape.to([112,87]),coat,2);
  brace(body,s.to([77,64]),s.to([78,104]),18,coat,ash);
  transfer(body,sources.idle,chest,s);
  const rails=rail(body,weapon,s,pose), key=lock(body,offhand,s,pose);
  brace(body,s.to([79,64]),anchor,7,fold,ash);
  transfer(body,sources.idle,shoulder,s);
  brace(body,s.to([80,60]),head.to([78,50]),8,dirt,tan);
  transfer(body,sources.idle,hood,head);
  groundLayers([body,weapon,offhand,cape]);
  for(const piece of [cape,weapon,body,offhand]) transfer(composed,piece.albedo);
  return exportPose(id,{body,weapon,offhand,cape,composed},{...rails,offhand:key,hit:pose.hit,orientation:pose.cue,
    weapon_order:'back',loose_layers:{cape:{anchor,tip:solidPoint(cape,drape.to([109,108]),8),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
