import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, plate=0x47383b, pewter=0x645152, pewterLight=0x756160;
const bronze=0x936a49, brass=0xba8c5e, edge=0xe0b47e, wood=0x554038, bootShade=0x694d3a;
const moss=0x57574a, mossDark=0x373932;
const hip=[86,100], headRoot=[76,48], spoolRoot=[105,52], hookMount=[96,93], cloak=[85,88];
const head=[[70,34],[75,33],[81,35],[84,38],[85,44],[90,48],[89,53],[85,56],[82,54],[77,56],[74,53],[71,55],[70,51],[72,48],[69,46]];
const torso=[[69,58],[77,53],[86,51],[94,52],[100,58],[103,67],[100,76],[100,84],[97,89],
  [94,96],[89,100],[80,101],[74,97],[72,88],[68,83],[68,73]];
const wheelRim=[[89,41],[94,37],[101,36],[109,36],[115,40],[118,45],[120,51],[119,59],
  [116,65],[112,68],[107,68],[102,63],[101,58],[97,55],[92,52],[91,48]];
const cloth=[[78,88],[84,88],[88,90],[92,94],[94,102],[97,110],[103,119],[105,123],[102,124],
  [97,120],[92,114],[88,112],[86,120],[83,124],[78,122],[77,114],[78,107],[76,101]];
const kneepad=[[69,103],[75,100],[80,104],[78,109],[75,114],[68,115],[65,111],[66,106]];
const hook=[[91,92],[97,91],[99,93],[98,97],[95,98],[92,100],[91,103],[91,105],[94,106],
  [97,104],[98,103],[97,108],[92,109],[88,106],[88,101],[89,96]];
const bicep=[[69,58],[78,58],[83,57],[88,59],[88,65],[85,68],[77,67],[70,67],[67,65],[67,62]];
const gauntlet=[[52,58],[58,59],[63,59],[69,58],[71,62],[69,68],[64,68],[60,68],[55,68],[52,66]];
const quad=[[82,90],[86,93],[83,98],[79,101],[76,108],[71,113],[66,113],[65,109],[66,104],[71,101],[76,96]];
const backQuad=[[91,106],[96,105],[101,111],[106,114],[113,119],[115,124],[111,126],
  [102,123],[99,119],[94,115]];
const shin=[[66,112],[73,113],[75,118],[73,124],[72,130],[72,139],[65,142],[59,142],[59,139],
  [62,136],[64,130],[65,123],[65,118]];
const backShin=[[95,114],[103,114],[108,119],[109,124],[108,130],[109,136],[113,141],[108,143],
  [99,143],[98,138],[99,131],[96,126],[95,121]];

const poses={
  recoil:{body:[3,2,0.10],head:[0,1,0.14],spool:[0,-1,0.21],rag:0.16,step:[0,0],
    lead:[56,66],back:[112,69],weight:[57,66,-0.26],free:true,cue:'the-release-hand-recoils-while-the-rear-hand-stays-on-the-reel'},
  'reload-draw':{body:[-3,4,-0.10],head:[-2,1,-0.10],spool:[3,-1,-0.15],rag:-0.20,step:[-2,0],
    lead:[59,86],back:[110,67],weight:[57,86,0.23],cue:'the-guide-hand-catches-the-returned-loop-below-the-ribcage'},
  'reload-latch':{body:[1,2,0.06],head:[-1,0,-0.045],spool:[0,0,0.07],rag:0.10,step:[0,0],
    lead:[70,91],back:[108,68],weight:[71,91,-0.17],cue:'the-rear-crank-stops-as-the-guide-locks-the-hook-at-the-belt'},
  'retreat-cant':{body:[6,-2,0.16],head:[2,-1,0.08],spool:[1,1,0.13],rag:-0.31,step:[6,9],lift:true,
    lead:[72,79],back:[112,69],weight:[72,79,0.17],cue:'the-heel-loads-behind-the-body-as-the-reel-tilts'},
  'retreat-set':{body:[6,2,-0.06],head:[-2,1,-0.07],spool:[1,0,-0.05],rag:-0.16,step:[6,11],
    lead:[74,91],back:[110,73],weight:[75,91,-0.14],cue:'the-front-boot-lowers-under-the-reel-harness'},
  'crown-recoil':{body:[2,3,0.09],head:[6,-3,0.27],spool:[0,2,0.07],rag:0.19,step:[0,1],
    lead:[71,88],back:[111,69],weight:[71,88,0.12],hit:[79,43],cue:'the-faceplate-whips-up-and-the-shoulder-stays-loaded'},
  'frame-recoil':{body:[-3,7,-0.15],head:[-2,3,-0.16],spool:[3,2,0.08],rag:-0.11,step:[-1,2],
    lead:[59,91],back:[112,78],weight:[59,91,-0.42],hit:[78,78],cue:'the-front-ribcage-folds-in-and-the-back-spool-lags'},
  'axle-recoil':{body:[2,6,0.08],head:[0,1,-0.05],spool:[1,1,0.08],rag:0.23,step:[-9,4],
    lead:[68,89],back:[111,72],weight:[68,89,0.27],hit:[66,119],cue:'the-lead-knee-gives-before-the-spool-slips'},
  'stagger-rock':{body:[-4,8,-0.25],head:[-3,4,-0.19],spool:[4,3,0.28],rag:0.23,step:[-4,8],
    lead:[56,87],back:[109,82],weight:[56,87,-0.53],hit:[80,90],cue:'the-crank-and-hip-pull-against-each-other'},
  'latch-break':{body:[1,8,-0.07],head:[-1,2,-0.09],spool:[4,5,0.27],rag:-0.24,step:[-3,4],broken:true,
    lead:[61,93],back:[110,81],weight:[62,94,-0.17],hit:[112,59],cue:'the-spool-rim-splits-and-the-axle-hangs-in-its-yoke'},
  'broken-rest':{body:[3,4,0.045],head:[-2,0,-0.035],spool:[3,5,0.31],rag:0.17,step:[-2,3],broken:true,
    lead:[68,92],back:[111,77],weight:[68,92,0.17],cue:'the-broken-rim-remains-pinned-to-the-back-frame'},
};

function strap(image,a,b,width,base=wood,lit=bronze) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],lit,1);
}

function buckle(image,[x,y],r=3) {
  image.ellipse(x,y,r,r,ink);
  image.ellipse(x-1,y-1,r-1,r-1,bootShade);
  image.put(x-1,y-2,brass);
  image.put(x-2,y-1,bronze);
}

function poseTexture(image,source,contour,[ax,ay],[bx,by],[cx,cy],[dx,dy]) {
  const sx=bx-ax,sy=by-ay,tx=dx-cx,ty=dy-cy;
  const sourceLength=Math.hypot(sx,sy), targetLength=Math.hypot(tx,ty);
  if (!targetLength) return;
  transfer(image,source,contour,{
    from(x,y) {
      const rx=x-cx,ry=y-cy;
      const along=(rx*tx+ry*ty)/(targetLength*targetLength);
      const across=(-rx*ty+ry*tx)/targetLength;
      return [Math.round(ax+along*sx-across*sy/sourceLength),
        Math.round(ay+along*sy+across*sx/sourceLength)];
    },
  });
}

function glove(body,from,elbow,hand,front) {
  strap(body,from,elbow,front?12:11,plate,pewterLight);
  body.ellipse(...elbow,5,5,ink);
  body.ellipse(elbow[0]-1,elbow[1]-1,4,3,plate);
  strap(body,elbow,hand,8,leather,pewter);
  poseTexture(body,sources.released,bicep,[84,63],[69,63],from,elbow);
  poseTexture(body,sources.released,gauntlet,[68,63],[55,63],elbow,hand);
  buckle(body,hand);
}

function following(point,body,spec) {
  const [x,y]=body.to(point);
  const [u,v,angle]=spec;
  return pivot(point,[x-point[0]+u,y-point[1]+v,angle]);
}

function stepLeg(body,h,x,k,front,lift) {
  const knee=[k,front?(lift?111:115):116], boot=[x,lift?136:142];
  strap(body,h,knee,front?14:13,plate,pewter);
  strap(body,knee,boot,10,leather,pewter);
  const cuff=[Math.round((k+x)/2),Math.round((knee[1]+boot[1])/2)];
  line(body,[cuff[0]-4,cuff[1]],[cuff[0]+3,cuff[1]-1],bootShade,2);
  line(body,[x-(front?9:4),boot[1]+1],[x+4,boot[1]+1],ink,3);
  line(body,[x-(front?7:3),boot[1]-1],[x+2,boot[1]-1],wood,2);
  body.put(x-3,boot[1]-2,bronze);
  if (front) {
    poseTexture(body,sources.released,quad,[82,94],[72,108],h,knee);
    poseTexture(body,sources.idle,shin,[71,114],[67,139],knee,boot);
    transfer(body,sources.idle,kneepad,pivot([72,108],[k-72,knee[1]-108,0.02]));
  } else {
    poseTexture(body,sources.released,backQuad,[94,109],[111,122],h,knee);
    poseTexture(body,sources.idle,backShin,[99,114],[104,139],knee,boot);
  }
}

function spool(body,wheel,shift,pose) {
  const swing=following(spoolRoot,shift,pose.spool), grip=swing.to(spoolRoot);
  const gap=pose.broken?[[108,36],[120,38],[122,51],[114,49],[112,45]]:null;
  transfer(wheel,sources.idle,wheelRim,swing,gap);
  const brace=shift.to([92,62]);
  strap(body,brace,grip,9,leather,bronze);
  buckle(body,grip,4);
  buckle(wheel,grip,3);
  if (pose.broken) {
    const split=swing.to([113,47]);
    strap(wheel,swing.to([109,51]),split,4,wood,bronze);
    strap(wheel,split,[split[0]+3,split[1]+7],3,plate,brass);
  }
  return {grip,tip:solidPoint(wheel,swing.to([116,57]),5),kind:'reel-wheel',layer:'back'};
}

function looseCoat(body,sash,shift,pose) {
  const fall=following(cloak,shift,[0,0,pose.rag]);
  transfer(sash,sources.idle,cloth,fall);
  const a=fall.to(cloak);
  line(sash,a,solidPoint(sash,fall.to([85,94]),6),mossDark,6);
  strap(body,shift.to([83,84]),a,6,leather,bronze);
  return {anchor:a,tip:solidPoint(sash,fall.to([88,112]),6),layer:'back'};
}

function launcher(weapon,pose) {
  const [x,y,angle]=pose.weight;
  const grip=[x,y], turn=pivot(hookMount,[x-hookMount[0],y-hookMount[1],angle]);
  if (pose.free) {
    line(weapon,[x-5,y+1],[x+3,y-3],ink,5);
    line(weapon,[x-4,y],[x+2,y-3],bronze,3);
    weapon.put(x-4,y-1,edge);
    return {grip,tip:solidPoint(weapon,[x-5,y+1],3),tether:[x-3,y]};
  }
  transfer(weapon,sources.idle,hook,turn);
  buckle(weapon,grip);
  return {grip,tip:solidPoint(weapon,turn.to([94,106]),4),tether:solidPoint(weapon,turn.to([93,104]),4)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),sash=plane(),composed=plane();
  const shift=pivot(hip,pose.body);
  stepLeg(body,shift.to([88,99]),101+pose.step[1],95+pose.step[1],false,false);
  stepLeg(body,shift.to([78,99]),67+pose.step[0],72+pose.step[0],true,pose.lift);
  const looseSash=looseCoat(body,sash,shift,pose);
  const rim=spool(body,offhand,shift,pose);
  const {grip,tip,tether}=launcher(weapon,pose);
  const leadElbow=name==='recoil'?[67,70]:shift.to([69,83]);
  const backElbow=[pose.back[0]-5,pose.back[1]+8];
  glove(body,shift.to([86,61]),backElbow,pose.back,false);
  glove(body,shift.to([74,66]),leadElbow,pose.lead,true);
  transfer(body,sources.idle,torso,shift);
  const strapTop=shift.to([94,56]), strapBottom=shift.to([81,89]);
  strap(body,strapTop,strapBottom,5,bootShade,brass);
  strap(body,pose.lead,grip,7,leather,brass);
  buckle(body,grip);
  buckle(body,pose.back);
  const face=following(headRoot,shift,pose.head);
  strap(body,shift.to([78,59]),face.to([79,52]),8,plate,pewter);
  transfer(body,sources.idle,head,face);
  groundLayers([body,weapon,offhand,sash]);
  for (const plane of [sash,offhand,body,weapon]) transfer(composed,plane.albedo);
  return exportPose(name,{body,weapon,offhand,sash,composed},{grip,tip,tether,offhand:rim,
    hit:pose.hit,orientation:pose.cue,weapon_order:'front',loose_layers:{sash:looseSash}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
