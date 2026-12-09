import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';

const ink=0x231c25, groove=0x322329, earth=0x554038, wood=0x79583e, brass=0x936a49;
const nick=0xa67c52, pearl=0xd9c5a6, stone=0x57574a, moss=0x686756, sl=0x47383b;
const mauve=0x645152, gray=0x7d7c68, rib=0xc2ae96;
const waist=[81,106], crestPoint=[81,86], nearRim=[43,96], rearRim=[119,60];
const frontPlate=[[10,105],[14,94],[22,84],[32,79],[40,76],[46,78],[48,83],[48,91],[43,99],
  [36,106],[28,113],[19,117],[14,116],[11,112]];
const farPlate=[[101,54],[108,48],[118,44],[129,40],[138,42],[146,45],[149,49],[148,55],
  [142,59],[136,62],[127,65],[116,65],[106,62],[101,59]];
const rimSkin=[[61,77],[65,72],[70,68],[73,61],[76,64],[79,61],[80,69],[84,72],[89,70],
  [92,65],[96,68],[100,73],[106,78],[107,86],[104,95],[94,99],[85,99],[76,96],[62,94],[55,90],[56,83]];
const belly=[[60,89],[72,83],[84,82],[98,85],[108,95],[111,102],[105,112],[98,119],[91,123],
  [84,123],[78,120],[72,122],[69,115],[61,113],[55,105],[53,97]];
const claw=[[103,89],[111,87],[119,91],[127,93],[132,100],[138,110],[140,117],[138,120],
  [134,115],[127,110],[119,105],[112,104],[106,99]];
const nearTuft=[[24,112],[27,112],[28,118],[28,126],[27,131],[25,130],[24,124],[23,118]];
const farTuft=[[130,60],[135,59],[142,60],[142,66],[140,73],[140,78],[138,80],[137,75],[136,70],[133,66],[130,67]];
const ground=[[58,143],[42,140],[32,141],[109,143],[130,141],[141,142]];
const joints=[[62,126],[46,121],[34,121],[108,125],[120,119],[133,119]];
const pivots=[[70,109],[65,106],[62,105],[92,110],[97,109],[101,106]];

const poses={
  recoil:{body:[1,0,.10],swing:[-2,0,.04],near:[43,89,-.16],far:[117,61,.06],feet:[-1,0,1,0,0,1],tuft:[.12,-.04],
    cue:'the-empty-leading-plate-rises-with-the-rear-plate-kept-high'},
  'reload-draw':{body:[-1,6,-.13],swing:[-3,1,-.12],near:[44,101,-.17],far:[116,73,.16],feet:[0,-2,0,0,1,0],tuft:[.26,.12],
    cue:'both-plate-roots-fold-into-the-shoulder-girdle-for-the-next-ring'},
  'reload-latch':{body:[2,2,.01],swing:[0,1,-.03],near:[47,93,.10],far:[119,58,-.09],feet:[1,0,0,1,0,0],tuft:[-.12,.14],
    cue:'the-two-rims-open-at-different-heights-as-the-crab-relevels'},
  'retreat-cant':{body:[6,-2,.11],swing:[1,0,-.05],near:[47,90,.12],far:[115,62,.10],feet:[6,6,4,6,3,4],raise:[0,2,4],tuft:[.23,.16],
    cue:'three-opposite-feet-lift-and-the-carrying-plate-stays-side-on'},
  'retreat-set':{body:[7,3,-.04],swing:[1,0,-.12],near:[51,93,-.03],far:[116,58,.01],feet:[7,7,5,5,4,3],raise:[1,3,5],tuft:[.11,-.16],
    cue:'the-lifted-legs-plant-and-the-other-tripod-releases'},
  'crown-recoil':{body:[4,1,.11],swing:[4,-3,.25],near:[44,97,.06],far:[114,59,.15],feet:[0,0,0,0,1,0],tuft:[-.10,.22],hit:[85,72],
    cue:'the-spiked-crown-tilts-before-the-shell-plates'},
  'frame-recoil':{body:[-2,6,-.17],swing:[-2,2,-.17],near:[45,103,-.21],far:[116,74,-.05],feet:[-1,0,0,1,3,1],tuft:[.19,.05],hit:[80,99],
    cue:'the-body-compresses-and-the-front-plate-sinks'},
  'axle-recoil':{body:[1,6,.04],swing:[0,2,-.09],near:[46,97,.04],far:[117,59,.03],feet:[-5,-5,-4,4,2,0],tuft:[-.15,-.03],hit:[45,125],
    cue:'front-knees-fold-under-a-level-girdle'},
  'stagger-rock':{body:[-2,7,-.19],swing:[-3,3,-.20],near:[42,104,-.27],far:[115,70,.28],feet:[-2,-2,-1,2,4,3],tuft:[.19,.29],hit:[64,106],
    cue:'the-front-plate-falls-as-the-rear-plate-tilts-away'},
  'latch-break':{body:[4,4,.09],swing:[0,2,.14],near:[47,103,-.07],far:[117,67,.12],feet:[0,0,1,1,0,0],tuft:[.12,-.18],hit:[24,111],
    broken:true,cue:'the-low-rim-loses-a-corner-and-both-joints-stay-joined'},
  'broken-rest':{body:[3,3,-.05],swing:[-1,1,-.09],near:[47,99,.03],far:[117,64,.02],feet:[0,0,1,1,1,0],tuft:[-.02,.09],
    broken:true,cue:'the-chipped-plate-hangs-lower-than-the-intact-one'},
};

function shellLine(image,a,b,width,core,light) {
  line(image,a,b,ink,width);
  line(image,a,b,core,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],light,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function stippleShell(image,a,b,from,to,width) {
  const axis=(p,q)=>{
    const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
    return {p,dx,dy,len,nx:-dy/len,ny:dx/len};
  };
  const h=axis(a,b),s=axis(from,to),rgba=sources.idle;
  for(let y=Math.min(a[1],b[1])-width;y<=Math.max(a[1],b[1])+width;y++) {
    for(let x=Math.min(a[0],b[0])-width;x<=Math.max(a[0],b[0])+width;x++) {
      if(!image.has(x,y)) continue;
      const u=x-a[0],v=y-a[1],f=(u*h.dx+v*h.dy)/(h.len*h.len),n=u*h.nx+v*h.ny;
      if(f<0||f>1||Math.abs(n)>width) continue;
      const xx=Math.round(s.p[0]+f*s.dx+n*s.nx),yy=Math.round(s.p[1]+f*s.dy+n*s.ny);
      const i=(yy*160+xx)*4;
      if(rgba[i+3]) image.put(x,y,(rgba[i]<<16)|(rgba[i+1]<<8)|rgba[i+2]);
    }
  }
}

function leg(body,zoom,pose,i) {
  const [x,y]=ground[i],base=zoom.to(pivots[i]),delta=pose.feet[i],lift=pose.raise?.includes(i);
  const k=[joints[i][0]+Math.round(delta*.65),joints[i][1]-(lift?5:0)+Math.floor(pose.body[1]*.4)];
  const sole=[x+delta,y-(lift?8:0)],el=[Math.round((k[0]+sole[0])/2),k[1]+6];
  const front=i===0||i===3;
  shellLine(body,base,k,front?10:8,front?earth:sl,front?brass:gray);
  shellLine(body,k,el,front?7:6,front?wood:earth,nick);
  shellLine(body,el,[sole[0]+1,sole[1]-2],4,earth,brass);
  const kneeDonors=[[64,118],[49,117],[44,117],[105,119],[119,113],[132,110]];
  const rootDonors=[[75,108],[66,107],[61,107],[92,109],[101,109],[109,107]];
  stippleShell(body,base,k,rootDonors[i],kneeDonors[i],front?4:3);
  stippleShell(body,k,el,kneeDonors[i],joints[i],2);
  line(body,[sole[0]-3,sole[1]],sole,ink,2);
  line(body,[k[0]-2,k[1]-1],[k[0]+2,k[1]+1],front?pearl:rib,1);
  line(body,[base[0]-1,base[1]+3],[k[0]-2,k[1]-3],groove,1);
  line(body,[el[0]-2,el[1]+1],[el[0]+2,el[1]+2],sl,1);
}

function plate(body,item,weed,shift,pose,front) {
  const p=front?nearRim:rearRim, [x,y,a]=front?pose.near:pose.far, grip=[x,y];
  const t=pivot(p,[x-p[0],y-p[1],a]), end=front?[13,110]:[142,47];
  const contour=front?frontPlate:farPlate, bare=pose.broken&&front?[[10,106],[17,103],[23,105],[22,111],[18,117],[10,117]]:null;
  transfer(item,sources.idle,contour,t,bare);
  const hinge=t.to(front?[42,88]:[121,58]), elbow=shift.to(front?[55,89]:[111,72]);
  shellLine(item,grip,hinge,9,earth,brass);
  const shoulder=shift.to(front?[65,98]:[96,92]);
  shellLine(body,shoulder,elbow,12,sl,mauve);
  shellLine(body,elbow,grip,10,earth,brass);
  stippleShell(body,shoulder,elbow,front?[65,95]:[94,84],front?[53,88]:[110,74],4);
  stippleShell(body,elbow,grip,front?[53,88]:[110,74],front?[44,88]:[119,62],3);
  body.ellipse(...grip,4,4,ink);
  line(body,[x-3,y-2],[x+2,y-3],rib,1);
  if(pose.broken&&front) {
    line(item,t.to([16,103]),t.to([20,106]),ink,2);
    line(item,t.to([20,106]),t.to([19,111]),rib,2);
  }
  const root=front?[25,113]:[136,62], tip=front?[26,127]:[140,76], a0=t.to(root);
  const flutter=pivot(root,[a0[0]-root[0],a0[1]-root[1],a+pose.tuft[front?0:1]]);
  transfer(weed,sources.idle,front?nearTuft:farTuft,flutter);
  shellLine(weed,a0,flutter.to(front?[25,117]:[138,68]),4,stone,gray);
  return {
    grip,tip:solidPoint(item,t.to(end),8),
    loose:{anchor:a0,tip:solidPoint(weed,flutter.to(tip),8),layer:'back'},
  };
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),lowTassel=plane(),highTassel=plane(),composed=plane();
  const shift=pivot(waist,pose.body);
  for(const i of [1,2,4,5,0,3]) leg(body,shift,pose,i);
  shellLine(body,shift.to([64,92]),shift.to([100,95]),22,stone,moss);
  transfer(body,sources.idle,belly,shift);
  const near=plate(body,weapon,lowTassel,shift,pose,true), far=plate(body,offhand,highTassel,shift,pose,false);
  const a=follow(crestPoint,shift,pose.swing);
  shellLine(body,shift.to([83,97]),a.to([80,86]),15,stone,moss);
  transfer(body,sources.idle,rimSkin,a);
  transfer(body,sources.idle,claw,shift);
  groundLayers([body,weapon,offhand,lowTassel,highTassel]);
  for(const l of [lowTassel,highTassel,body,offhand,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,offhand,lowTassel,highTassel,composed},{
    grip:near.grip,tip:near.tip,hit:pose.hit,weapon_order:'front',orientation:pose.cue,
    offhand:{grip:far.grip,tip:far.tip,kind:'twin-shell',layer:'front',before_weapon:true},
    loose_layers:{lowTassel:near.loose,highTassel:far.loose},
  });
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
