import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';

const ink=0x211a23, shade=0x2a2028, coat=0x3f3036, fold=0x4b3a3e, ash=0x645055, steel=0x746366;
const hide=0x584137, bronze=0x775954, umber=0x6b4d40, brass=0x926e59, cream=0xb89679, white=0xe1d0b7;
const brick=0x66363a, ox=0x89494b, hair=0x5c4947, leatherMetal=0x6b4d40;
const core=[79,99], brow=[78,47], clasp=[86,51];
const cap=[[62,41],[66,36],[72,33],[78,29],[85,29],[89,32],[91,36],[89,41],[88,46],[84,50],[79,51],
  [73,49],[70,46],[66,45],[63,44]];
const vest=[[71,49],[79,47],[87,49],[94,54],[97,61],[96,71],[96,84],[93,93],[96,104],[90,112],
  [84,110],[78,106],[72,111],[64,107],[63,100],[67,88],[65,79],[66,69],[68,58]];
const brim=[[74,51],[80,48],[87,49],[91,52],[93,57],[90,65],[85,68],[78,65],[74,61]];
const neckCloth=[[84,47],[92,45],[97,48],[101,52],[104,59],[104,64],[110,68],[115,74],[117,79],
  [115,81],[109,76],[107,72],[103,70],[98,67],[96,62],[92,58],[86,55]];
const leftBoot=[[56,108],[64,111],[65,116],[61,124],[58,130],[57,138],[55,143],[44,144],
  [40,143],[42,139],[48,137],[51,131],[52,122],[52,115]];
const rightBoot=[[87,106],[92,106],[96,112],[98,118],[103,124],[105,131],[111,136],[112,141],
  [107,144],[98,144],[94,142],[96,139],[100,136],[99,130],[94,125],[90,118],[87,112]];
const topLock=[[38,70],[43,69],[49,69],[54,70],[60,72],[63,74],[62,78],[58,81],[52,81],[48,79],[43,79],[37,78]];
const lowLock=[[70,80],[77,80],[84,79],[89,80],[91,83],[90,88],[87,91],[82,92],[76,90],[70,89],[67,85]];
const poses={
  recoil:{body:[5,-2,.13],head:[1,-2,.07],feet:[0,3],upper:[57,71],lower:[87,86],turn:[.13,.05],scarf:-.13,cord:15,
    cue:'the-left-cuff-kicks-high-with-the-crossbar-still-under-load'},
  'reload-draw':{body:[-2,6,-.19],head:[-2,2,-.12],feet:[-2,2],upper:[64,84],lower:[82,93],turn:[-.42,.21],scarf:.21,cord:9,
    cue:'the-left-cuff-folds-into-the-right-with-the-pin-exposed'},
  'reload-latch':{body:[2,2,-.04],head:[0,0,-.05],feet:[0,1],upper:[60,78],lower:[80,84],turn:[-.18,.06],scarf:.06,cord:14,
    cue:'the-left-feed-stud-clicks-back-into-the-bent-shaft'},
  'retreat-cant':{body:[11,-3,.17],head:[-3,0,-.15],feet:[5,11],upper:[68,72],lower:[97,83],turn:[-.17,-.08],scarf:.36,cord:11,lift:true,
    cue:'a-rear-plant-lifts-the-leading-toe-while-the-folded-shaft-closes'},
  'retreat-set':{body:[10,3,-.07],head:[-1,1,-.04],feet:[6,10],upper:[68,85],lower:[91,91],turn:[.07,-.08],scarf:.17,cord:12,
    cue:'the-front-boot-replants-and-the-lock-ring-stays-above-the-waist'},
  'crown-recoil':{body:[6,0,.17],head:[5,-3,.22],feet:[0,4],upper:[66,77],lower:[90,85],turn:[.06,.09],scarf:-.19,cord:16,hit:[85,39],
    cue:'the-helmet-tips-away-as-the-two-handed-shaft-stays-level'},
  'frame-recoil':{body:[-3,8,-.23],head:[-2,2,-.11],feet:[-2,4],upper:[57,92],lower:[75,94],turn:[-.29,.15],scarf:.24,cord:8,hit:[69,75],
    cue:'both-elbows-fold-and-the-front-cuff-drops-under-the-breastplate'},
  'axle-recoil':{body:[2,6,.08],head:[-1,0,-.06],feet:[-9,6],upper:[61,84],lower:[86,90],turn:[-.09,.04],scarf:.09,cord:15,hit:[52,124],
    cue:'the-fore-shin-slips-while-the-two-cuffs-remain-aligned'},
  'stagger-rock':{body:[-3,9,-.27],head:[-3,5,-.14],feet:[-4,7],upper:[50,99],lower:[77,95],turn:[-.10,.22],scarf:.24,cord:14,hit:[64,79],
    cue:'a-deep-stumble-tilts-the-front-cuff-and-unloads-the-rear-hand'},
  'latch-break':{body:[3,6,.10],head:[1,1,.06],feet:[-2,4],upper:[61,91],lower:[87,93],turn:[.15,-.04],scarf:-.11,cord:16,hit:[56,89],
    broken:true,cue:'the-forward-pin-splits-open-with-the-rear-section-attached'},
  'broken-rest':{body:[2,4,-.04],head:[0,1,-.07],feet:[-1,3],upper:[62,89],lower:[85,91],turn:[.07,.08],scarf:.10,cord:13,
    broken:true,cue:'the-split-pin-hangs-below-the-inactive-cuff'},
  'cross-recoil':{body:[7,0,.18],head:[2,0,.03],feet:[2,5],upper:[68,78],lower:[58,88],turn:[-.09,-.15],scarf:-.20,cord:13,
    cue:'the-right-cuff-recoils-in-front-as-the-left-folds-past-it'},
  'cross-draw':{body:[1,8,-.19],head:[-2,2,-.12],feet:[0,6],upper:[68,84],lower:[59,96],turn:[-.30,.13],scarf:.19,cord:10,
    cue:'the-right-section-drops-and-the-other-hand-finds-the-open-pin'},
  'cross-latch':{body:[4,4,-.02],head:[0,0,-.06],feet:[1,4],upper:[65,81],lower:[70,89],turn:[-.07,.08],scarf:.11,cord:11,
    cue:'the-right-feed-closes-before-both-elbows-return'},
};

function band(image,a,b,width,base,light) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],light,1);
}

function armor(image,a,b,width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
  const p=(t,n)=>[Math.round(a[0]+t*dx-dy*n/l),Math.round(a[1]+t*dy+dx*n/l)];
  band(image,a,b,width,fold,ash);
  for(const j of [.27,.64]) {
    line(image,p(j,-width*.38),p(j+.11,width*.32),shade,2);
    line(image,p(j-.08,-width*.31),p(j+.03,width*.23),brass,1);
    image.put(...p(j-.07,-width*.28),cream);
  }
  line(image,p(.11,width*.24),p(.70,width*.26),coat,2);
  line(image,p(.19,-width*.19),p(.54,-width*.22),steel,1);
}

function sleeve(image,a,b,width,first) {
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
  const p=(t,n)=>[Math.round(a[0]+t*dx-dy*n/l),Math.round(a[1]+t*dy+dx*n/l)];
  const shape=points=>points.map(([t,n])=>p(t,n*width));
  image.poly(shape([[-.12,-.22],[.02,-.46],[.25,-.52],[.49,-.37],[.75,-.34],
    [1,-.28],[1.09,.03],[.89,.35],[.45,.37],[.21,.46],[.03,.39],[-.13,.15]]),ink);
  image.poly(shape([[-.06,-.14],[.10,-.39],[.27,-.40],[.48,-.30],[.72,-.24],
    [.98,-.19],[.97,.17],[.81,.25],[.50,.25],[.23,.36],[.04,.29]]),fold);
  image.poly(shape([[.05,-.33],[.22,-.40],[.39,-.32],[.42,-.17],[.24,-.02],[.05,.04],[-.01,-.17]]),steel);
  line(image,p(.06,-width*.28),p(.25,-width*.38),cream,2);
  line(image,p(.10,-width*.17),p(.30,-width*.27),brass,1);
  const source=sources.idle;
  const patch=first?[[87,55],[86,60],[85,63],[85,67],[85,70],[84,73]]:[[83,74],[80,75],[75,76],[71,76],[66,76],[63,76]];
  for(const [i,xy] of patch.entries()) {
    const t=.12+i*.14;
    for(const n of [-2,-1,0,1]) {
      const x=xy[0]+(first?n:0),y=xy[1]+(first?0:n),j=(y*160+x)*4;
      if(source[j+3]) image.put(...p(t,n),(source[j]<<16)|(source[j+1]<<8)|source[j+2]);
    }
  }
  for(const t of [.44,.75]) {
    line(image,p(t,-width*.31),p(t+.10,width*.22),shade,2);
    line(image,p(t-.05,-width*.31),p(t+.03,width*.18),brass,1);
    image.put(...p(t-.04,-width*.21),cream);
  }
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function boot(body,shift,dx,near,lift) {
  const heel=near?[50,141]:[106,141], knee=near?[59,113]:[95,116], t=pivot(heel,[dx,lift?-8:0,dx*.012]);
  const k=t.to(knee), ankle=t.to([heel[0]+1,135]);
  armor(body,shift.to(near?[68,102]:[88,102]),k,14);
  armor(body,k,ankle,11);
  transfer(body,sources.idle,near?leftBoot:rightBoot,t);
  band(body,ankle,t.to([heel[0]-1,141]),7,hide,bronze);
  if(!lift) line(body,[heel[0]+dx-6,143],[heel[0]+dx+5,143],ink,2);
}

function funnel(body,item,shift,pose,front) {
  const g=front?pose.upper:pose.lower, source=front?[54,75]:[83,85], angle=pose.turn[front?0:1];
  const tr=pivot(source,[g[0]-source[0],g[1]-source[1],angle]), p=tr.to;
  const el=shift.to(front?[68,75]:[91,76]), shoulder=shift.to(front?[72,57]:[87,56]);
  sleeve(body,shoulder,el,13,true);
  sleeve(body,el,g,11,false);
  transfer(item,sources.release,front?topLock:lowLock,tr,front&&pose.broken?[[38,70],[45,69],[46,74],[43,79],[38,81]]:null);
  band(item,g,p(front?[46,76]:[77,86]),7,hide,cream);
  if(!front) band(item,p([68,80]),p([77,85]),4,leatherMetal,brass);
  if(front&&pose.broken) {
    line(item,p([39,70]),p([46,74]),ink,3);
    line(item,p([45,72]),p([43,78]),ink,2);
    line(item,p([43,78]),p([48,79]),brass,1);
  }
  body.ellipse(...g,4,4,ink);
  line(body,[g[0]-2,g[1]-2],[g[0]+2,g[1]-2],white,2);
  return {grip:g,tip:solidPoint(item,p(front?[47,74]:[73,86]),6),eye:p(front?[51,78]:[82,88])};
}

function rope(item,a,b,dip) {
  const middle=[Math.round((a[0]+b[0])/2),Math.max(a[1],b[1])+dip], points=[a,
    [a[0]+Math.round((b[0]-a[0])*.17),a[1]+7],middle,
    [b[0]-Math.round((b[0]-a[0])*.19),b[1]+6],b];
  for(let k=1;k<points.length;k++) band(item,points[k-1],points[k],4,umber,brass);
  return {anchor:a,tip:middle,layer:'front'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),scarf=plane(),cord=plane(),composed=plane();
  const shift=pivot(core,pose.body), head=follow(brow,shift,pose.head), silk=follow(clasp,shift,[0,0,pose.scarf]);
  boot(body,shift,pose.feet[1],false,false);
  boot(body,shift,pose.feet[0],true,pose.lift);
  band(body,shift.to([82,66]),shift.to([81,104]),22,coat,ash);
  transfer(body,sources.idle,vest,shift);
  const first=funnel(body,weapon,shift,pose,true), last=funnel(body,offhand,shift,pose,false);
  const lashing=rope(cord,first.eye,last.eye,pose.cord);
  transfer(body,sources.idle,brim,shift);
  band(body,shift.to([80,58]),head.to([79,46]),9,coat,hair);
  transfer(body,sources.idle,cap,head);
  transfer(scarf,sources.idle,neckCloth,silk);
  const anchor=silk.to(clasp);
  band(scarf,anchor,silk.to([94,50]),5,brick,ox);
  line(scarf,silk.to([111,73]),silk.to([117,77]),brick,2);
  band(body,shift.to([78,52]),anchor,6,brick,ox);
  groundLayers([body,weapon,offhand,scarf,cord]);
  for(const image of [scarf,body,cord,offhand,weapon]) transfer(composed,image.albedo);
  return exportPose(name,{body,weapon,offhand,scarf,cord,composed},{
    grip:first.grip,tip:first.tip,offhand:{grip:last.grip,tip:last.tip,layer:'front',kind:'folding-cuff',before_weapon:true},
    hit:pose.hit,weapon_order:'front',orientation:pose.cue,
    loose_layers:{scarf:{anchor,tip:solidPoint(scarf,silk.to([115,77]),8),layer:'back'},cord:lashing},
  });
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([key,pose])=>compose(key,pose))));
