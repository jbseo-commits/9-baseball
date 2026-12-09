import { exportPose, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, plate=0x47383b, stone=0x756160;
const timber=0x554038, bronze=0x936a49, brass=0xba8c5e, cloth=0x57574a, moss=0x7d7c68;
const hip=[79,94], hood=[75,67], sailHub=[88,76], sashHub=[86,89], knee=[78,106];
const shell=[[64,82],[66,75],[71,71],[77,70],[84,70],[91,74],[94,82],[92,89],[89,94],[86,97],
  [78,97],[72,96],[68,91],[66,87]];
const cowl=[[69,64],[73,59],[79,57],[83,63],[83,69],[81,72],[77,73],[71,71],[69,68]];
const longThigh=[[73,95],[80,93],[87,96],[90,102],[86,109],[79,114],[75,111],[72,104],[71,99]];
const tallSail=[[85,74],[86,60],[91,43],[96,34],[101,27],[109,22],[109,27],[104,32],[103,40],
  [104,45],[103,49],[104,52],[104,60],[102,69],[99,75],[96,82],[90,83],[87,80]];
const openSail=[[84,71],[86,60],[90,49],[97,42],[98,37],[110,36],[117,31],[125,26],[124,35],
  [120,42],[119,46],[116,50],[117,58],[113,57],[112,63],[107,68],[106,74],[101,77],[96,81],[88,79]];
const oldTails=[[86,85],[91,86],[96,90],[105,96],[104,100],[97,97],[97,102],[100,106],[101,108],
  [96,106],[94,105],[91,106],[89,104],[86,104],[84,100],[84,93]];

const poses={
  recoil:{body:[2,0,0.12],head:[0,1,0.10],fin:[-0.17,1],sash:0.15,spread:true,
    pull:[70,80],bow:[74,77,0.13],feet:[[71,104,78,117],[86,110,85,124]],cue:'the-bow-limbs-return-as-the-sail-checks-the-kick'},
  'reload-draw':{body:[-1,4,-0.13],head:[-1,3,-0.18],fin:[-0.24,0.85],sash:-0.28,
    pull:[73,95],bow:[69,91,-0.52],feet:[[73,105,78,123],[85,111,84,128]],cue:'the-free-hand-finds-the-low-groove-below-the-ribs'},
  'reload-latch':{body:[1,1,0.04],head:[-1,0,-0.04],fin:[-0.07,0.9],sash:0.20,
    pull:[72,85],bow:[69,84,-0.24],feet:[[73,102,77,118],[86,109,87,125]],cue:'the-bow-closes-in-to-the-chest-as-the-sail-straightens'},
  'retreat-cant':{body:[5,-2,0.26],head:[0,-1,0.21],fin:[0.23,0.88],sash:-0.37,
    pull:[80,88],bow:[70,82,-0.40],feet:[[79,103,87,111],[89,102,97,120]],cue:'the-back-knee-leads-into-the-tall-folded-sail'},
  'retreat-set':{body:[7,2,-0.07],head:[1,1,-0.02],fin:[-0.13,0.94],sash:-0.29,
    pull:[85,90],bow:[74,86,-0.44],feet:[[78,110,76,125],[92,111,101,127]],cue:'the-legs-separate-to-brake-the-glide'},
  'crown-recoil':{body:[4,3,0.12],head:[5,1,0.39],fin:[-0.24,0.89],sash:0.17,
    pull:[78,86],bow:[66,86,-0.20],feet:[[77,107,78,120],[87,113,89,126]],hit:[75,63],cue:'the-hood-checks-back-as-the-upper-sail-pitches-forward'},
  'frame-recoil':{body:[2,6,-0.22],head:[-3,1,-0.20],fin:[0.27,0.93],sash:-0.24,
    pull:[71,96],bow:[62,93,-0.52],feet:[[72,108,75,122],[90,113,94,126]],hit:[80,82],cue:'the-shoulder-folds-over-the-bow-and-the-sail-lags-behind'},
  'axle-recoil':{body:[1,4,0.06],head:[0,0,0.06],fin:[0.03,1],sash:0.28,
    pull:[77,86],bow:[68,86,-0.24],feet:[[70,109,65,129],[91,108,99,119]],hit:[69,113],cue:'the-front-shin-slips-down-under-the-level-launcher'},
  'stagger-rock':{body:[0,8,-0.32],head:[3,-1,-0.30],fin:[0.36,0.87],sash:-0.32,
    pull:[74,101],bow:[64,99,-0.71],feet:[[67,112,66,130],[88,116,93,134]],hit:[76,91],cue:'the-long-shins-fall-out-of-line-as-the-sail-rolls'},
  'latch-break':{body:[3,8,-0.12],head:[-1,1,-0.08],fin:[0.42,0.81],sash:-0.20,broken:true,
    pull:[75,96],bow:[68,93,-0.45],feet:[[73,114,75,132],[92,115,97,132]],hit:[99,54],cue:'the-upper-sail-stay-buckles-and-the-linen-hangs-by-the-seam'},
  'broken-rest':{body:[2,4,0.03],head:[-1,0,-0.02],fin:[0.32,0.86],sash:0.20,broken:true,
    pull:[77,93],bow:[70,89,-0.35],feet:[[75,111,77,128],[89,114,91,131]],cue:'the-broken-outboard-panel-stays-folded-at-the-leather-hinge'},
};

function strip(image,a,b,width,base,edge) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function buckle(image,[x,y],width=3) {
  image.ellipse(x,y,width,width,ink);
  image.ellipse(x-1,y-1,width-1,width-1,timber);
  image.put(x-1,y-1,brass);
}

function motionAt(point,body,angle,dx=0,dy=0) {
  const [x,y]=body.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function sailTransform(body,[angle,compression]) {
  const turn=motionAt(sailHub,body,angle);
  const contract=y=>sailHub[1]+(y-sailHub[1])*compression;
  return {
    to([x,y]) { return turn.to([x,contract(y)]); },
    from(x,y) {
      const [u,v]=turn.from(x,y);
      return [u,Math.round(sailHub[1]+(v-sailHub[1])/compression)];
    },
  };
}

function tallWing(body,sail,shift,pose) {
  const fin=sailTransform(shift,pose.fin), root=fin.to(sailHub);
  const cut=pose.broken?[[81,21],[114,21],[114,54],[103,53],[101,48],[95,54],[87,53],[81,57]]:null;
  transfer(sail,pose.spread?sources.released:sources.idle,pose.spread?openSail:tallSail,fin,cut);
  strip(body,shift.to([83,80]),root,6,timber,bronze);
  strip(body,root,fin.to([91,67]),4,timber,bronze);
  line(sail,root,solidPoint(sail,fin.to([90,73]),6),cloth,4);
  if (pose.broken) {
    const [x,y]=fin.to([95,53]);
    const top=[x+3,y+2], hinge=[x+6,y+9], end=[x+17,y+20];
    sail.poly([[x-3,y],[x+1,y-3],top,[x+8,y+4],[x+13,y+9],end,[x+14,y+24],
      [x+12,y+17],[x+8,y+17],[x+3,y+10],[x+1,y+4]],ink);
    sail.poly([top,[x+7,y+5],[x+13,y+11],[x+15,y+20],[x+11,y+14],[x+8,y+15],hinge],cloth);
    line(sail,top,hinge,stone,2);
    line(sail,hinge,[x+12,y+16],moss,1);
    return {anchor:root,tip:solidPoint(sail,end),layer:'back'};
  }
  return {anchor:root,tip:solidPoint(sail,fin.to(pose.spread?[122,31]:[106,26]),7),layer:'back'};
}

function tail(body,sash,shift,angle) {
  const turn=motionAt(sashHub,shift,angle), a=turn.to(sashHub);
  transfer(sash,sources.idle,oldTails,turn);
  line(sash,a,solidPoint(sash,turn.to([92,91]),5),cloth,4);
  const fold=turn.to([92,97]), edge=turn.to([97,105]);
  line(sash,fold,edge,cloth,3);
  line(sash,[fold[0]-1,fold[1]-1],[edge[0]-1,edge[1]-1],moss,1);
  strip(body,shift.to([80,90]),a,5,leather,stone);
  return {anchor:a,tip:solidPoint(sash,turn.to([97,104]),6),layer:'back'};
}

function limb(body,a,points,far) {
  const [x,y,tx,ty]=points,b=[x,y],shoe=[tx,ty];
  strip(body,a,b,far?10:11,plate,stone);
  strip(body,b,shoe,7,leather,timber);
  line(body,[x-2,y+3],[x+1,y+1],bronze,2);
  const mx=Math.round((x+tx)/2),my=Math.round((y+ty)/2);
  line(body,[mx-2,my],[mx+2,my],timber,2);
  line(body,[tx-2,ty+1],[tx+1,ty-1],ink,4);
  line(body,[tx-2,ty],[tx+1,ty-1],bronze,1);
}

function bow(weapon,pose) {
  const [x,y,bend]=pose;
  const tr=pivot([0,0],[x,y,bend]);
  const pt=(x,y)=>tr.to([x,y]);
  strip(weapon,pt(1,0),pt(-15,1),5,leather,stone);
  const limbs=[pt(-13,-8),pt(-16,-6),pt(-18,-1),pt(-17,4),pt(-14,8)];
  for(let i=1;i<limbs.length;i++) strip(weapon,limbs[i-1],limbs[i],3,timber,bronze);
  line(weapon,limbs[0],limbs.at(-1),stone,1);
  line(weapon,pt(-19,1),pt(-13,0),ink,2);
  buckle(weapon,[x,y],3);
  return {grip:[x,y],tip:solidPoint(weapon,pt(-19,1),2)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),sail=plane(),sash=plane(),composed=plane();
  const shift=pivot(hip,pose.body);
  const clothInfo=tallWing(body,sail,shift,pose);
  const sashInfo=tail(body,sash,shift,pose.sash);
  limb(body,shift.to([83,96]),pose.feet[1],true);
  limb(body,shift.to([75,96]),pose.feet[0],false);
  const [kx,ky]=pose.feet[1];
  transfer(body,sources.idle,longThigh,pivot(knee,[kx-84,ky-108,pose.body[2]]));
  const {grip,tip}=bow(weapon,pose.bow);
  strip(body,shift.to([82,75]),pose.pull,8,plate,stone);
  strip(body,shift.to([72,76]),grip,9,plate,stone);
  transfer(body,sources.idle,shell,shift);
  strip(body,shift.to([78,76]),shift.to(hood),7,leather,stone);
  transfer(body,sources.idle,cowl,motionAt(hood,shift,pose.head[2],pose.head[0],pose.head[1]));
  buckle(body,shift.to([83,81]),3);
  buckle(body,grip,3);
  buckle(body,pose.pull,3);
  if (name==='reload-draw') strip(body,pose.pull,[grip[0]-5,grip[1]+2],4,leather,bronze);
  for (const pane of [sail,sash,body,weapon]) transfer(composed,pane.albedo);
  return exportPose(name,{body,weapon,sail,sash,composed},{grip,tip,hit:pose.hit,orientation:pose.cue,
    weapon_order:'front',loose_layers:{sail:clothInfo,sash:sashInfo}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
