import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, ochre=0x79583e, steel=0x47383b, rib=0x645152;
const skin=0x936a49, light=0xe0b47e, metal=0xba8c5e, gray=0xc2ae96, olive=0x57574a;
const hips=[82,112], crown=[76,80];
const head=[[65,71],[70,69],[77,69],[82,72],[85,78],[82,83],[78,85],[77,89],[71,88],
  [68,83],[66,79],[65,75]];
const vest=[[72,85],[76,82],[83,81],[89,85],[92,92],[91,99],[89,103],[93,111],[90,116],
  [83,118],[79,115],[74,114],[72,110],[75,104],[74,99],[71,94]];
const leadLeg=[[51,140],[55,136],[59,133],[62,126],[64,121],[69,115],[75,112],[79,116],[76,124],
  [73,128],[71,131],[68,139],[65,143],[51,143]];
const rearLeg=[[85,117],[89,114],[95,111],[100,115],[100,123],[105,131],[107,137],[111,140],
  [113,143],[104,143],[100,140],[97,134],[94,129],[91,124],[87,122]];
const tail=[[81,76],[86,75],[91,77],[95,80],[98,84],[96,86],[92,83],[87,81],[84,80],[81,79]];
const shortCloth=[[88,108],[93,108],[99,111],[104,117],[103,121],[100,119],[97,119],
  [97,123],[93,121],[91,117],[89,113]];
const sash=[[82,102],[86,102],[90,106],[88,110],[88,116],[87,121],[85,124],[83,121],[82,115],[81,111]];
const loopShape=[[87,108],[89,105],[92,105],[96,105],[100,108],[102,112],[102,115],[100,118],
  [95,120],[91,118],[89,115],[87,113]];
const loopEye=[[91,111],[94,110],[97,110],[98,112],[98,115],[96,117],[93,116],[91,114]];
const armSeeds={
  light:{source:'idle',upper:[[86,86],[90,86],[94,91],[95,95],[92,97],[89,95],[87,92]],
    low:[[91,93],[95,94],[97,97],[99,101],[98,105],[94,104],[92,100],[91,97]],
    joints:[[89,89],[93,95],[96,103]],
    hand:[[51,103],[54,102],[57,102],[60,103],[61,105],[59,108],[56,108],[54,107],[52,108],[51,106]],wrist:[58,104]},
  covered:{source:'release',upper:[[69,86],[75,87],[77,90],[76,93],[72,94],[67,93],[65,91],[66,88]],
    low:[[56,84],[61,86],[66,87],[69,88],[69,91],[65,92],[61,90],[57,90],[54,88],[54,85]],
    joints:[[74,90],[67,90],[55,87]],
    hand:[[42,79],[47,78],[50,80],[53,82],[56,84],[56,87],[52,88],[49,86],[46,86],[44,84],[43,85],[42,83]],wrist:[54,86]}
};

const poses={
  recoil:{core:[4,0,.16],head:[1,-1,.14],legs:[0,3],grip:[57,91],elbow:[67,94],free:[106,101],
    band:.16,hem:.18,sash:-.20,empty:true,cue:'the-open-hand-turns-up-after-the-ring-clears-the-wrist'},
  'reload-draw':{core:[-3,6,-.19],head:[-2,3,-.08],legs:[-3,2],grip:[83,113],elbow:[77,103],
    free:[88,108],band:.22,hem:-.26,sash:.20,turn:-.46,cue:'both-hands-guide-the-returned-ring-over-the-wrist'},
  'reload-latch':{core:[0,2,-.02],head:[-1,1,-.03],legs:[-1,1],grip:[96,103],elbow:[93,92],
    free:[89,105],band:-.13,hem:.09,sash:-.04,turn:.12,cue:'the-opposite-hand-seats-the-ring-at-the-wrist-before-it-releases'},
  'retreat-cant':{core:[6,-3,.20],head:[0,-1,.12],legs:[4,9],grip:[104,98],elbow:[101,88],
    free:[65,102],band:-.21,hem:-.28,sash:-.30,turn:.32,lift:true,cue:'one-boot-lifts-as-the-ring-stays-tucked-at-the-rear'},
  'retreat-set':{core:[8,1,-.04],head:[-2,0,-.13],legs:[8,12],grip:[103,104],elbow:[99,94],
    free:[67,108],band:.09,hem:.19,sash:.25,turn:-.12,cue:'the-front-boot-lands-and-the-throwing-arm-stays-loaded'},
  'crown-recoil':{core:[2,0,.10],head:[4,-4,.28],legs:[0,2],grip:[100,105],elbow:[97,94],
    free:[60,106],band:.30,hem:.08,sash:-.17,turn:.23,hit:[75,73],
    cue:'the-headband-snaps-back-before-the-guarding-arm-moves'},
  'frame-recoil':{core:[-2,6,-.23],head:[-3,2,-.15],legs:[-2,2],grip:[90,112],elbow:[95,98],
    free:[74,109],band:.24,hem:-.24,sash:.26,turn:-.30,hit:[80,95],
    cue:'the-ribs-fold-with-the-ring-held-against-the-belt'},
  'axle-recoil':{core:[1,5,.04],head:[-1,1,-.07],legs:[-7,4],grip:[99,109],elbow:[96,100],
    free:[67,110],band:-.10,hem:.31,sash:.25,turn:.12,hit:[66,126],
    cue:'the-front-knee-gives-while-the-rear-boot-holds-the-ground'},
  'stagger-rock':{core:[-4,7,-.26],head:[-3,3,-.22],legs:[-6,4],grip:[90,117],elbow:[98,100],
    free:[56,114],band:.26,hem:.19,sash:-.23,turn:-.39,hit:[77,108],
    cue:'the-open-hand-reaches-down-as-the-softer-knee-takes-the-weight'},
};

function seam(layer,a,b,width,material,highlight) {
  line(layer,a,b,ink,width);
  line(layer,a,b,material,width-2);
  if (width>=4) line(layer,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

function follow(root,shift,change) {
  const [x,y]=shift.to(root),[dx,dy,angle]=change;
  return pivot(root,[x-root[0]+dx,y-root[1]+dy,angle]);
}

function cloth(body,layer,shift,{root,angle,shape,base,flax,tip,baseInBody,side}) {
  const t=follow(root,shift,[0,0,angle]),anchor=t.to(root);
  transfer(layer,sources.idle,shape,t);
  seam(layer,anchor,t.to(base),4,olive,flax);
  seam(body,shift.to(baseInBody),anchor,6,steel,rib);
  return {anchor,tip:solidPoint(layer,t.to(tip),6),layer:side};
}

function fitBone([a,b],[c,d]) {
  const sx=b[0]-a[0],sy=b[1]-a[1],dx=d[0]-c[0],dy=d[1]-c[1];
  const sl=Math.hypot(sx,sy),dl=Math.hypot(dx,dy);
  if (dl<2) throw new Error('Arm key needs elbow clearance');
  return {from(x,y) {
    const u=x-c[0],v=y-c[1], along=(u*dx+v*dy)/(dl*dl), across=(-u*dy+v*dx)/dl;
    return [Math.round(a[0]+sx*along-sy*across/sl),Math.round(a[1]+sy*along+sx*across/sl)];
  }};
}

function arm(body,shoulder,elbow,grip,exposed,open=false) {
  const seed=armSeeds[exposed?'light':'covered'],[s,e,w]=seed.joints;
  seam(body,shoulder,elbow,8,exposed?skin:steel,exposed?light:rib);
  seam(body,elbow,grip,6,exposed?ochre:leather,skin);
  transfer(body,sources[seed.source],seed.upper,fitBone([s,e],[shoulder,elbow]));
  transfer(body,sources[seed.source],seed.low,fitBone([e,w],[elbow,grip]));
  if (open) {
    const bare=armSeeds.covered, [x,y]=bare.wrist;
    transfer(body,sources.release,bare.hand,pivot(bare.wrist,[grip[0]-x,grip[1]-y,-.12]));
  } else {
    body.ellipse(...grip,3,2,ink);
    line(body,[grip[0]-2,grip[1]-1],[grip[0]+1,grip[1]-1],light,1);
  }
}

function gear(weapon,g,p) {
  if (p.empty) {
    const attach=[g[0]+1,g[1]+1];
    seam(weapon,g,attach,4,leather,metal);
    line(weapon,[attach[0]-1,attach[1]],[attach[0]+1,attach[1]-1],gray,1);
    return solidPoint(weapon,attach);
  }
  const tool=pivot([93,106],[g[0]-93,g[1]-106,p.turn]);
  const outer=[[89,109],[92,106],[96,106],[100,109],[102,112],[101,116],[98,119],[94,119],[90,117],[88,113],[89,109]];
  for(let i=1;i<outer.length;i++) seam(weapon,tool.to(outer[i-1]),tool.to(outer[i]),4,ochre,metal);
  transfer(weapon,sources.recover,loopShape,tool,loopEye);
  seam(weapon,g,tool.to([92,108]),4,leather,metal);
  return solidPoint(weapon,tool.to([97,119]),6);
}

function paint(name,p) {
  const body=plane(),weapon=plane(),band=plane(),hem=plane(),waist=plane(),composed=plane();
  const shift=pivot(hips,p.core),face=follow(crown,shift,p.head);
  const [front,back]=p.legs, foot=pivot([57,143],[front,p.lift?-5:0,front*.015]),
    rear=pivot([109,143],[back,0,back*.013]);
  seam(body,shift.to([78,112]),foot.to([70,120]),12,steel,rib);
  seam(body,shift.to([86,113]),rear.to([94,122]),12,leather,ochre);
  transfer(body,sources.idle,rearLeg,rear);
  transfer(body,sources.idle,leadLeg,foot);
  line(body,rear.to([104,143]),rear.to([112,143]),ink,1);
  if (!p.lift) line(body,foot.to([52,143]),foot.to([63,143]),ink,1);
  const hemRig=cloth(body,hem,shift,{root:[93,110],angle:p.hem,shape:shortCloth,base:[97,114],flax:rib,
    tip:[102,119],baseInBody:[88,111],side:'back'});
  seam(body,shift.to([80,89]),shift.to([82,112]),16,steel,rib);
  transfer(body,sources.idle,vest,shift);
  const bandRig=cloth(body,band,face,{root:[83,77],angle:p.band,shape:tail,base:[88,79],flax:rib,
    tip:[97,85],baseInBody:[77,77],side:'back'});
  const waistRig=cloth(body,waist,shift,{root:[85,106],angle:p.sash,shape:sash,base:[85,112],flax:gray,
    tip:[85,121],baseInBody:[82,105],side:'front'});
  arm(body,shift.to(p.empty?[75,91]:[89,87]),p.elbow,p.grip,!p.empty,p.empty);
  const elbow=shift.to(p.empty?[99,95]:[73,98]);
  arm(body,shift.to(p.empty?[89,88]:[74,90]),elbow,p.free,p.empty,p.empty);
  seam(body,shift.to([79,89]),face.to([77,83]),7,leather,skin);
  transfer(body,sources.idle,head,face);
  const tip=gear(weapon,p.grip,p);
  groundLayers([band,hem,body,waist,weapon]);
  for(const l of [band,hem,body,waist,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,band,hem,waist,composed},{grip:p.grip,tip,hit:p.hit,orientation:p.cue,
    weapon_order:'front',loose_layers:{band:bandRig,hem:hemRig,waist:waistRig}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,p])=>paint(name,p))));
