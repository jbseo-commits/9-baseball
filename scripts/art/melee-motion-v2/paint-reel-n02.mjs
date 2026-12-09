import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';

const ink=0x231c25, shadow=0x322329, leather=0x432d2d, grain=0x645152, bronze=0x936a49;
const steel=0x47383b, gold=0xc2ae96, flax=0x756160, clay=0x79583e, olive=0x57574a;
const hips=[82,106], neck=[73,76], waistRoot=[83,103], capeRoot=[94,100];
const hood=[[54,65],[59,59],[66,55],[74,56],[79,60],[83,64],[85,70],[83,74],[80,79],[75,82],
  [70,79],[67,75],[62,74],[59,70],[54,69]];
const chest=[[70,75],[77,72],[85,72],[92,78],[94,86],[93,94],[95,101],[94,108],[89,111],
  [84,110],[75,108],[73,104],[74,99],[70,94],[71,88],[68,83]];
const spool=[[78,58],[83,54],[91,55],[97,58],[101,62],[101,69],[98,73],[93,74],[89,72],[85,70],[81,66]];
const thigh=[[62,115],[64,108],[70,104],[74,105],[80,110],[74,117],[71,123],[71,128],[67,134],[67,141],
  [63,143],[54,143],[55,140],[61,135],[61,129],[62,122]];
const rearLeg=[[84,112],[88,108],[94,108],[102,113],[104,119],[101,126],[102,133],[107,138],[106,143],
  [100,143],[97,139],[94,134],[92,128],[89,123],[85,120]];
const scarf=[[79,102],[84,101],[87,103],[85,111],[84,116],[82,121],[81,126],[78,129],[75,126],
  [76,118],[76,111],[78,106]];
const cape=[[93,99],[99,102],[102,104],[102,110],[105,115],[108,119],[111,123],[111,128],
  [107,132],[103,129],[101,133],[98,128],[96,122],[94,120],[93,114],[90,110]];
const sleeveUpper=[[74,75],[82,73],[88,75],[92,80],[92,87],[95,93],[94,99],[91,102],[84,101],
  [80,97],[80,93],[77,88],[75,83]];
const sleeveLow=[[84,94],[91,94],[96,97],[101,105],[102,111],[104,117],[103,125],[101,129],[93,128],
  [89,124],[85,122],[82,117],[84,111],[84,105]];
const ring=[[20,79],[22,74],[26,72],[30,72],[34,74],[38,78],[39,81],[35,84],[32,87],[27,88],
  [24,87],[21,85],[20,82]];
const hole=[[24,78],[27,76],[31,77],[34,79],[34,82],[31,84],[27,84],[24,82]];
const plans={
  recoil:{torso:[3,-1,.15],head:[2,-1,.12],step:[0,3],wrist:[48,86],bend:[70,88],brace:[81,93],
    ring:-.13,cloth:[.22,-.12],empty:true,cue:'the-sleeve-recoils-with-the-guide-open-as-the-dart-leaves'},
  'reload-draw':{torso:[-2,4,-.18],head:[-3,1,-.12],step:[-2,2],wrist:[60,106],bend:[72,94],brace:[77,103],
    ring:.29,cloth:[-.21,.16],empty:true,cue:'the-bare-hand-draws-the-empty-line-in-under-the-loose-sleeve'},
  'reload-latch':{torso:[1,1,-.03],head:[-1,0,.01],step:[0,1],wrist:[89,115],bend:[86,95],brace:[86,111],
    ring:.94,cloth:[.12,-.06],cue:'the-guide-comes-down-and-the-brace-hand-reseats-the-tip'},
  'retreat-cant':{torso:[7,-2,.16],head:[1,-1,.11],step:[4,8],wrist:[84,107],bend:[92,90],brace:[81,90],
    ring:.74,cloth:[-.28,-.24],lift:true,cue:'the-guide-rises-off-the-floor-as-the-front-boot-pulls-back'},
  'retreat-set':{torso:[7,2,-.06],head:[-3,0,-.04],step:[6,9],wrist:[97,118],bend:[92,98],brace:[76,101],
    ring:1.02,cloth:[.15,.18],cue:'the-front-boot-takes-weight-and-the-hanging-guide-lowers'},
  'crown-recoil':{torso:[3,1,.09],head:[5,-4,.28],step:[0,2],wrist:[95,122],bend:[93,101],brace:[78,92],
    ring:1.12,cloth:[.24,.10],hit:[70,63],cue:'the-hood-lifts-and-the-spool-stays-tight-to-the-upper-back'},
  'frame-recoil':{torso:[-3,6,-.23],head:[-4,2,-.16],step:[-3,2],wrist:[62,109],bend:[82,101],brace:[72,107],
    ring:.39,cloth:[.22,-.25],hit:[78,92],cue:'the-spool-tips-forward-as-the-sleeve-crosses-the-waist'},
  'axle-recoil':{torso:[1,5,.06],head:[-1,0,-.09],step:[-6,3],wrist:[86,120],bend:[90,106],brace:[72,108],
    ring:1.15,cloth:[.32,.18],hit:[65,127],cue:'the-leading-knee-buckles-and-the-ring-drops-below-the-hand'},
  'stagger-rock':{torso:[-4,8,-.25],head:[-2,2,-.19],step:[-5,4],wrist:[56,116],bend:[74,105],brace:[78,111],
    ring:.13,cloth:[.19,-.22],hit:[82,104],cue:'the-wide-sleeve-falls-open-as-the-hips-lose-balance'},
};

function seam(layer,a,b,width,material,edge) {
  line(layer,a,b,ink,width);
  line(layer,a,b,material,width-2);
  if(width>=4) line(layer,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function follow(a,main,[x,y,r]) {
  const [u,v]=main.to(a);
  return pivot(a,[u-a[0]+x,v-a[1]+y,r]);
}

function fit([a,b],[c,d]) {
  const sx=b[0]-a[0],sy=b[1]-a[1],dx=d[0]-c[0],dy=d[1]-c[1],sl=Math.hypot(sx,sy),dl=Math.hypot(dx,dy);
  if(dl<2) throw new Error('Sleeve needs a visible bend');
  return {from(x,y) {
    const u=x-c[0],v=y-c[1],t=(u*dx+v*dy)/(dl*dl),w=(-u*dy+v*dx)/dl;
    return [Math.round(a[0]+sx*t-sy*w/sl),Math.round(a[1]+sy*t+sx*w/sl)];
  }};
}

function forearm(body,shift,p) {
  const from=shift.to([84,78]), {bend,wrist}=p;
  seam(body,from,bend,12,shadow,grain);
  seam(body,bend,wrist,13,steel,grain);
  transfer(body,sources.idle,sleeveUpper,fit([[84,79],[88,97]],[from,bend]));
  transfer(body,sources.idle,sleeveLow,fit([[88,97],[93,124]],[bend,wrist]));
  return wrist;
}

function hanging(layer,body,shift,{shape,root,angle,tip,back}) {
  const move=follow(root,shift,[0,0,angle]),anchor=move.to(root);
  transfer(layer,back?sources.release:sources.idle,shape,move);
  seam(layer,anchor,move.to(back?[98,108]:[81,111]),5,olive,flax);
  seam(body,shift.to(back?[88,100]:[80,101]),anchor,7,shadow,grain);
  return {anchor,tip:solidPoint(layer,move.to(tip),9),layer:back?'back':'front'};
}

function guides(weapon,wrist,p) {
  const [x,y]=wrist;
  const move=pivot([36,80],[x-36,y-80,-p.ring]);
  const end=move.to([30,85]);
  const outer=[[36,80],[33,75],[28,74],[23,76],[21,80],[23,84],[27,87],[32,86],[36,80]];
  for(let i=1;i<outer.length;i++) seam(weapon,move.to(outer[i-1]),move.to(outer[i]),3,clay,bronze);
  transfer(weapon,sources.release,ring,move,hole);
  seam(weapon,wrist,move.to([34,79]),5,leather,bronze);
  if(p.empty) {
    const feed=move.to([30,89]), slack=move.to([36,90]);
    seam(weapon,end,feed,3,leather,bronze);
    seam(weapon,feed,slack,3,leather,clay);
  }
  return solidPoint(weapon,end,4);
}

function paint(name,p) {
  const body=plane(),weapon=plane(),sash=plane(),train=plane(),composed=plane();
  const shift=pivot(hips,p.torso),face=follow(neck,shift,p.head);
  const [l,r]=p.step, front=pivot([61,142],[l,p.lift?-6:0,l*.019]), back=pivot([102,142],[r,0,r*.015]);
  seam(body,shift.to([79,107]),front.to([68,116]),12,shadow,grain);
  seam(body,shift.to([87,108]),back.to([96,119]),12,leather,clay);
  transfer(body,sources.idle,thigh,front);
  transfer(body,sources.release,rearLeg,back);
  line(body,back.to([101,143]),back.to([107,143]),ink,1);
  if(!p.lift) line(body,front.to([55,143]),front.to([64,143]),ink,1);
  const trainRig=hanging(train,body,shift,{shape:cape,root:capeRoot,angle:p.cloth[0],tip:[108,126],back:true});
  const sashRig=hanging(sash,body,shift,{shape:scarf,root:waistRoot,angle:p.cloth[1],tip:[79,126],back:false});
  seam(body,shift.to([81,82]),shift.to([83,109]),15,shadow,grain);
  transfer(body,sources.idle,chest,shift);
  seam(body,shift.to([86,76]),shift.to([92,67]),9,leather,clay);
  transfer(body,sources.idle,spool,shift);
  const grip=forearm(body,shift,p), elbow=shift.to([77,92]);
  seam(body,shift.to([74,79]),elbow,8,shadow,flax);
  seam(body,elbow,p.brace,5,bronze,gold);
  body.ellipse(...p.brace,3,3,ink);
  line(body,[p.brace[0]-1,p.brace[1]-1],[p.brace[0]+2,p.brace[1]-1],gold,1);
  seam(body,shift.to([79,82]),face.to([75,75]),8,shadow,olive);
  transfer(body,sources.idle,hood,face);
  const tip=guides(weapon,grip,p);
  groundLayers([body,weapon,sash,train]);
  for(const part of [train,body,sash,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,sash,train,composed},{grip,tip,hit:p.hit,orientation:p.cue,
    weapon_order:'front',loose_layers:{sash:sashRig,train:trainRig}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([name,p])=>paint(name,p))));
