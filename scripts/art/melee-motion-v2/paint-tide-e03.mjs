import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';

const ink=0x231c25, dark=0x322329, tan=0x79583e, bark=0x554038, metal=0x47383b, blue=0x57574a;
const slate=0x645152, bronze=0x936a49, glint=0xc2ae96, grit=0x9b827a, sand=0xa67c52;
const skin=0x686756, shade=0x432d2d, olive=0x7d7c68;
const root=[77,105], brow=[78,60], back=[97,63], outerBag=[96,95], innerBag=[83,104];
const helmet=[[63,57],[66,50],[70,44],[76,42],[82,43],[88,46],[92,52],[93,58],
  [90,64],[86,68],[78,70],[70,68],[65,65],[63,62]];
const armor=[[69,63],[80,62],[91,63],[100,69],[103,78],[102,90],[97,101],
  [91,111],[84,115],[76,110],[67,108],[61,101],[60,90],[60,81],[64,72]];
const collar=[[73,63],[80,60],[88,61],[94,65],[94,71],[90,76],[84,78],[77,77],[71,74]];
const tube=[[91,61],[94,54],[97,48],[100,45],[97,42],[94,41],[94,37],[98,34],[103,32],[108,32],[114,36],[117,41],
  [116,45],[113,50],[110,55],[105,60],[104,65],[98,69],[93,66]];
const deepBag=[[96,92],[100,91],[104,95],[107,101],[107,107],[105,112],[101,115],
  [95,115],[90,111],[89,105],[91,99],[94,96]];
const bellyBag=[[80,98],[85,98],[90,102],[92,108],[93,115],[90,120],[85,122],[81,119],
  [76,118],[74,112],[75,105],[78,101]];
const trailing=[[77,92],[82,94],[84,102],[84,111],[85,117],[88,124],[85,131],[82,129],[78,125],
  [75,125],[74,121],[71,117],[69,109],[72,102]];
const frontBoot=[[59,114],[67,113],[70,117],[69,124],[66,130],[67,136],[67,141],[63,144],
  [52,144],[50,142],[54,139],[58,136],[59,131],[57,123]];
const rearBoot=[[88,111],[93,113],[97,119],[98,123],[98,129],[101,136],[103,141],[101,144],
  [91,144],[88,141],[91,136],[89,129],[87,124],[85,117]];
const poses={
  recoil:{body:[5,-1,.14],head:[2,-2,.06],feet:[0,4],g:[66,75],el:[74,86],spout:[-23,-24],hose:[3,-1,-.1],
    bag:[-.18,-.12],rag:-.09,cue:'the-empty-upper-nozzle-rears-with-the-rear-foot-locked'},
  'reload-draw':{body:[-2,6,-.19],head:[-3,2,-.11],feet:[-3,2],g:[62,94],el:[69,88],spout:[-20,-4],hose:[0,0,.24],
    bag:[.14,.27],rag:.19,cue:'the-copper-nozzle-dips-as-both-water-pouches-are-drawn-in'},
  'reload-latch':{body:[2,1,-.03],head:[-1,0,-.02],feet:[-1,1],g:[59,89],el:[70,90],spout:[-15,2],hose:[0,0,.07],
    bag:[.02,-.07],rag:.02,cue:'the-lower-return-tube-seats-before-the-copper-hook-stands'},
  'retreat-cant':{body:[11,-2,.18],head:[-4,1,-.15],feet:[4,11],g:[73,82],el:[82,86],spout:[-17,-7],hose:[0,-1,.25],
    bag:[.29,.32],rag:.30,lift:true,cue:'the-heel-comes-up-as-the-two-pouches-swing-at-different-speeds'},
  'retreat-set':{body:[11,3,-.06],head:[-2,0,-.03],feet:[6,10],g:[69,94],el:[80,96],spout:[-20,-3],hose:[0,0,.14],
    bag:[.20,.10],rag:.14,cue:'the-fore-boot-finds-ground-with-the-low-nozzle-ready'},
  'crown-recoil':{body:[5,1,.17],head:[5,-2,.23],feet:[0,3],g:[67,86],el:[76,88],spout:[-17,-10],hose:[2,-1,.12],
    bag:[-.06,.10],rag:-.14,hit:[90,53],cue:'the-copper-helmet-rolls-back-faster-than-the-hose'},
  'frame-recoil':{body:[-4,7,-.21],head:[-4,2,-.11],feet:[-2,4],g:[55,96],el:[64,95],spout:[-20,3],hose:[-1,0,.14],
    bag:[.20,.15],rag:.23,hit:[69,83],cue:'the-harness-folds-forward-and-the-first-bag-bumps-under-the-collar'},
  'axle-recoil':{body:[1,6,.08],head:[-1,0,-.06],feet:[-8,4],g:[60,94],el:[72,95],spout:[-19,-3],hose:[0,0,-.06],
    bag:[.20,-.03],rag:.14,hit:[51,124],cue:'the-shin-slips-while-the-hook-and-nozzle-stay-clear'},
  'stagger-rock':{body:[-3,9,-.28],head:[-3,3,-.13],feet:[-5,8],g:[48,106],el:[61,100],spout:[-20,1],hose:[-2,-1,.16],
    bag:[.15,.27],rag:.18,hit:[61,90],cue:'the-lowered-empty-tube-and-rear-hook-counterbalance-the-stumble'},
  'latch-break':{body:[4,6,.10],head:[0,1,.04],feet:[-2,4],g:[63,100],el:[75,98],spout:[-17,-5],hose:[1,2,.12],broken:true,
    bag:[-.24,.21],rag:-.13,hit:[89,109],cue:'the-front-pouch-lacerates-but-the-rear-pouch-remains-supported'},
  'broken-rest':{body:[3,4,-.04],head:[0,1,-.05],feet:[-1,2],g:[63,95],el:[73,95],spout:[-15,-6],hose:[0,0,.05],broken:true,
    bag:[.04,.04],rag:.07,cue:'the-rear-pouch-hangs-full-beside-the-folded-front-pouch'},
  'low-recoil':{body:[4,5,-.08],head:[1,1,-.05],feet:[-1,5],g:[63,100],el:[77,93],spout:[-26,1],hose:[-1,1,.15],
    bag:[.20,.26],rag:.12,cue:'the-knees-stay-folded-as-the-lower-tube-kicks-back'},
  'low-draw':{body:[0,8,-.18],head:[-2,3,-.09],feet:[-2,6],g:[64,108],el:[73,99],spout:[-18,5],hose:[-1,-1,.27],
    bag:[.28,.12],rag:.21,cue:'the-lower-intake-folds-under-the-harness-at-knee-height'},
  'low-latch':{body:[4,4,-.03],head:[0,1,-.06],feet:[0,3],g:[62,97],el:[76,93],spout:[-15,-4],hose:[1,1,.15],
    bag:[.08,.07],rag:.11,cue:'the-tube-reseats-below-the-pelvis-before-the-torso-rises'},
};

function rod(image,a,b,width,base,edge) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function reinforced(body,a,b,width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const p=(t,n)=>[Math.round(a[0]+dx*t-dy*n/len),Math.round(a[1]+dy*t+dx*n/len)];
  rod(body,a,b,width,metal,slate);
  line(body,p(.12,-width*.26),p(.52,-width*.18),sand,2);
  line(body,p(.41,width*.27),p(.86,width*.24),dark,2);
  line(body,p(.60,-width*.15),p(.91,-width*.11),grit,1);
  line(body,p(.76,-width*.32),p(.92,width*.26),bark,2);
  body.put(...p(.48,-width*.3),glint);
}

function leg(body,shift,dx,front,lift) {
  const sole=front?[61,141]:[97,141], knee=front?[64,120]:[93,119];
  const tr=pivot(sole,[dx,lift?-8:0,dx*.012]), k=tr.to(knee), ankle=tr.to([sole[0]+1,135]);
  reinforced(body,shift.to(front?[69,108]:[89,105]),k,12);
  reinforced(body,k,ankle,9);
  transfer(body,sources.idle,front?frontBoot:rearBoot,tr);
  if(!lift) line(body,[sole[0]+dx-5,143],[sole[0]+dx+5,143],ink,2);
}

function pouch(body,bag,shift,pose,front) {
  const root=front?innerBag:outerBag, tilt=front?pose.bag[0]:pose.bag[1], t=follow(root,shift,[0,0,tilt]);
  const a=t.to(root);
  const torn=front&&pose.broken?[[74,106],[78,105],[82,107],[79,115],[85,115],[88,119],[87,123],[73,123]]:null;
  transfer(bag,sources.idle,front?bellyBag:deepBag,t,torn);
  rod(bag,a,t.to(front?[83,110]:[98,103]),5,bark,sand);
  if(torn) {
    line(bag,t.to([81,106]),t.to([80,112]),ink,2);
    line(bag,t.to([80,112]),t.to([86,117]),tan,1);
  }
  rod(body,shift.to(front?[79,95]:[94,82]),a,7,bark,bronze);
  const tip=solidPoint(bag,t.to(front?(torn?[88,115]:[85,118]):[102,109]),8);
  return {anchor:a,tip,layer:front?'front':'back'};
}

function hook(body,weapon,shift,pose) {
  const t=follow(back,shift,pose.hose), grip=t.to(back);
  transfer(weapon,sources.idle,tube,t);
  rod(weapon,grip,t.to([103,57]),7,bark,sand);
  rod(body,shift.to([91,73]),grip,11,metal,bronze);
  return {grip,tip:solidPoint(weapon,t.to([96,38]),8),kind:'diver-hook',layer:'back'};
}

function nozzle(body,weapon,shift,pose) {
  const g=pose.g,[dx,dy]=pose.spout,t=(u,v=0)=>[Math.round(g[0]+dx*u-dy*v),Math.round(g[1]+dy*u+dx*v)];
  reinforced(body,shift.to([70,72]),pose.el,11);
  reinforced(body,pose.el,g,9);
  body.ellipse(...g,4,4,ink);
  line(body,[g[0]-2,g[1]-1],[g[0]+2,g[1]-2],glint,2);
  rod(weapon,t(-.16),t(1),7,bark,bronze);
  for(const u of [.12,.41,.62,.86]) {
    line(weapon,t(u,-.11),t(u,.13),ink,2);
    line(weapon,t(u,-.11),t(u+.07,.08),sand,1);
  }
  const [x,y]=t(1);
  weapon.ellipse(x,y,5,5,ink);
  weapon.ellipse(x,y,4,4,tan);
  weapon.ellipse(x-1,y,3,3,shade);
  line(weapon,[x-2,y-3],[x+1,y-4],glint,1);
  return {grip:g,tip:solidPoint(weapon,[x-1,y],4)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),inside=plane(),outside=plane(),hem=plane(),composed=plane();
  const shift=pivot(root,pose.body);
  leg(body,shift,pose.feet[1],false,false);
  leg(body,shift,pose.feet[0],true,pose.lift);
  rod(body,shift.to([80,72]),shift.to([80,109]),24,blue,olive);
  for(const [a,b,w] of [
    [[70,75],[72,92],7],[[76,76],[77,91],8],[[86,78],[88,91],6],
    [[71,91],[75,103],7],[[79,94],[79,111],8],[[88,95],[84,109],7],
  ]) reinforced(body,shift.to(a),shift.to(b),w);
  const rear=hook(body,offhand,shift,pose), a=pouch(body,outside,shift,pose,false),b=pouch(body,inside,shift,pose,true);
  transfer(body,sources.idle,armor,shift);
  const rag=follow([78,97],shift,[0,0,pose.rag]), tie=rag.to([78,97]);
  transfer(hem,sources.idle,trailing,rag);
  rod(hem,tie,rag.to([76,108]),5,blue,skin);
  rod(body,shift.to([74,92]),tie,6,bark,bronze);
  const held=nozzle(body,weapon,shift,pose), face=follow(brow,shift,pose.head);
  transfer(body,sources.idle,collar,shift);
  rod(body,shift.to([82,70]),face.to([79,62]),12,blue,bronze);
  transfer(body,sources.idle,helmet,face);
  groundLayers([body,weapon,offhand,inside,outside,hem]);
  for(const l of [outside,hem,offhand,body,inside,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,offhand,inside,outside,hem,composed},{...held,hit:pose.hit,
    offhand:rear,weapon_order:'front',orientation:pose.cue,
    loose_layers:{outside:a,hem:{anchor:tie,tip:solidPoint(hem,rag.to([84,127]),7),layer:'back'},inside:b}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([id,pose])=>compose(id,pose))));
