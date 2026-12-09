import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';

const ink=0x211a23, dim=0x312229, cloth=0x3f3036, fold=0x4b3a3e, ash=0x645055, steel=0x746366;
const leather=0x584137, bark=0x6b4d40, bevel=0x775954, brass=0x926e59, tan=0xb89679, white=0xe1d0b7;
const core=[83,107], headRoot=[72,61], apronRoot=[73,100], rightRoot=[100,93];
const head=[[51,45],[54,41],[62,38],[69,38],[75,37],[78,33],[83,32],[87,33],[88,38],[85,42],
  [83,46],[86,50],[83,56],[80,61],[76,66],[68,67],[62,63],[58,59],[55,54],[53,50]];
const vest=[[66,61],[74,57],[85,56],[94,59],[102,65],[109,74],[110,85],[107,98],[102,107],[95,115],
  [85,116],[78,113],[68,116],[59,110],[56,103],[56,93],[58,80],[62,69]];
const plate=[[88,57],[96,56],[104,61],[109,67],[113,75],[111,80],[105,85],[97,83],[89,76],[86,70]];
const flap=[[69,99],[75,98],[80,103],[81,112],[82,122],[77,127],[70,126],[65,121],[62,115],[64,106]];
const trailing=[[98,99],[104,98],[110,100],[113,111],[112,122],[107,129],[101,123],[96,122],[92,116],[93,108]];
const nearFoot=[[53,111],[60,108],[66,112],[70,120],[69,128],[66,135],[66,141],
  [61,144],[48,144],[45,141],[46,137],[51,134],[54,129],[53,124],[52,118]];
const farFoot=[[83,110],[90,107],[96,110],[102,115],[103,125],[101,133],[104,138],[105,142],
  [101,144],[91,144],[87,141],[89,135],[91,130],[88,123],[84,118]];
const hammerHead=[[28,105],[31,101],[36,99],[41,98],[44,102],[46,108],[49,116],[45,122],[40,123],[35,119],[31,114],[28,109]];
const stake=[[103,89],[108,89],[112,92],[116,95],[116,101],[117,108],[117,114],[119,121],
  [122,128],[125,134],[127,140],[125,143],[121,141],[119,136],[116,130],[113,123],[110,115],[108,107],[105,103],[103,97]];
const states={
  recoil:{body:[2,2,.08],head:[1,1,.02],feet:[0,3],g:[52,110],el:[61,92],stake:[1,0,-.10],turn:-.37,cloth:[.16,-.08],
    cue:'the-hammer-rises-only-a-little-after-the-ground-trigger'},
  'reload-draw':{body:[0,5,-.16],head:[-2,2,-.12],feet:[-2,2],g:[57,97],el:[66,91],stake:[0,0,.06],turn:-.13,cloth:[.11,.19],
    cue:'both-hands-gather-the-implements-in-for-the-next-mark'},
  'reload-latch':{body:[1,2,-.05],head:[0,1,-.04],feet:[-1,1],g:[52,103],el:[60,94],stake:[1,-1,.02],turn:.09,cloth:[.03,-.04],
    cue:'the-trailing-prop-settles-while-the-hammer-stays-low'},
  'retreat-cant':{body:[11,-2,.16],head:[-4,0,-.18],feet:[5,11],g:[64,94],el:[72,89],stake:[2,-3,.16],turn:.19,cloth:[.39,.20],lift:true,
    cue:'the-heavy-prop-clears-the-floor-with-the-rear-foot-bearing-weight'},
  'retreat-set':{body:[9,3,-.08],head:[-1,1,-.08],feet:[6,9],g:[56,107],el:[69,97],stake:[0,0,-.06],turn:-.03,cloth:[.17,.07],
    cue:'the-front-heel-plants-before-the-prop-points-down'},
  'crown-recoil':{body:[5,0,.13],head:[4,-3,.19],feet:[-1,4],g:[61,97],el:[70,92],stake:[1,0,.16],turn:-.09,cloth:[-.13,.18],hit:[82,46],
    cue:'the-heavy-cap-tilts-back-in-front-of-the-raised-shoulder'},
  'frame-recoil':{body:[-3,7,-.20],head:[-2,3,-.15],feet:[-3,4],g:[55,113],el:[63,103],stake:[0,0,-.08],turn:-.4,cloth:[.24,.22],hit:[69,88],
    cue:'the-arm-compresses-under-the-thick-shoulder-plate'},
  'axle-recoil':{body:[1,7,.04],head:[0,0,-.08],feet:[-9,5],g:[51,104],el:[61,101],stake:[1,0,.14],turn:-.16,cloth:[.03,.08],hit:[51,125],
    cue:'the-iron-shin-slides-and-the-hammer-head-stays-low'},
  'stagger-rock':{body:[-4,8,-.23],head:[-2,4,-.15],feet:[-5,7],g:[46,110],el:[58,105],stake:[2,0,.19],turn:.17,cloth:[.24,-.16],hit:[63,94],
    cue:'the-hammer-and-prop-flare-apart-without-leaving-the-hands'},
  'latch-break':{body:[4,6,.10],head:[0,1,.05],feet:[-2,4],g:[61,110],el:[72,103],stake:[0,0,.06],turn:.04,
    cloth:[-.12,.19],broken:true,hit:[46,116],cue:'the-hammer-corner-chips-and-the-remaining-face-stays-on-the-haft'},
  'broken-rest':{body:[3,4,-.05],head:[-1,1,-.06],feet:[-1,3],g:[56,109],el:[67,101],stake:[0,0,.02],turn:-.07,
    cloth:[.12,.07],broken:true,cue:'the-damaged-face-lowers-beside-the-unchanged-prop'},
  'remote-recoil':{body:[6,1,.15],head:[2,0,.04],feet:[0,5],g:[53,87],el:[68,93],stake:[-4,-10,-.75],turn:-.50,
    cloth:[-.17,.20],cue:'the-back-prop-stays-high-after-the-second-ground-mark'},
  'remote-draw':{body:[2,7,-.11],head:[-2,2,-.10],feet:[-1,4],g:[57,99],el:[67,98],stake:[3,-5,-.44],turn:-.29,
    cloth:[.20,.16],cue:'the-rear-arm-draws-the-high-prop-back-down-to-the-hip'},
  'remote-latch':{body:[4,3,-.03],head:[0,1,-.07],feet:[0,3],g:[58,103],el:[66,94],stake:[0,0,-.14],turn:-.03,
    cloth:[.07,.07],cue:'the-far-prop-locks-low-before-the-hammer-goes-back-to-rest'},
};

function bar(image,a,b,width,base,light) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],light,1);
}

function texturedArm(image,a,b,width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const p=(t,n)=>[Math.round(a[0]+dx*t-dy*n/len),Math.round(a[1]+dy*t+dx*n/len)];
  bar(image,a,b,width,fold,steel);
  for(const t of [.22,.55,.80]) {
    line(image,p(t,-width*.33),p(t+.09,width*.29),dim,2);
    line(image,p(t-.08,-width*.32),p(t+.01,width*.20),brass,1);
  }
  line(image,p(.17,width*.29),p(.75,width*.24),cloth,2);
  image.put(...p(.17,-width*.31),tan);
}

function layeredSleeve(image,a,b,width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const p=(t,n)=>[Math.round(a[0]+t*dx-dy*n/len),Math.round(a[1]+t*dy+dx*n/len)];
  const shape=q=>q.map(([f,n])=>p(f,n*width));
  image.poly(shape([[-.12,-.31],[.15,-.51],[.44,-.39],[.68,-.38],[.97,-.29],
    [1.1,.06],[.86,.30],[.58,.31],[.29,.42],[.01,.42],[-.14,.20]]),ink);
  image.poly(shape([[-.02,-.26],[.15,-.36],[.42,-.32],[.68,-.28],[.90,-.18],
    [.99,.09],[.79,.22],[.48,.27],[.20,.33],[.03,.29]]),fold);
  image.poly(shape([[-.02,-.18],[.07,-.32],[.19,-.38],[.39,-.27],[.37,-.10],[.15,.03],[.02,.02]]),steel);
  line(image,p(.10,-width*.25),p(.27,-width*.32),tan,2);
  line(image,p(.13,width*.20),p(.53,width*.19),dim,2);
  for(const t of [.38,.62,.81]) {
    line(image,p(t,-width*.34),p(t+.15,width*.25),ink,2);
    line(image,p(t-.04,-width*.32),p(t+.10,width*.23),bevel,1);
    image.put(...p(t+.02,-width*.33),brass);
  }
  line(image,p(.47,-width*.18),p(.68,-width*.10),steel,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function leg(body,shift,dx,front,lift) {
  const sole=front?[57,141]:[97,141],knee=front?[61,118]:[94,118];
  const t=pivot(sole,[dx,lift?-8:0,dx*.012]), k=t.to(knee), boot=t.to([sole[0]+1,135]);
  texturedArm(body,shift.to(front?[66,104]:[91,105]),k,17);
  texturedArm(body,k,boot,14);
  transfer(body,sources.idle,front?nearFoot:farFoot,t);
  if(!lift) line(body,[sole[0]+dx-7,143],[sole[0]+dx+5,143],ink,2);
}

function skirt(body,part,shift,pose,front) {
  const a=front?apronRoot:rightRoot, t=follow(a,shift,[0,0,pose.cloth[front?0:1]]), anchor=t.to(a);
  transfer(part,sources.idle,front?flap:trailing,t);
  bar(part,anchor,t.to(front?[73,111]:[103,109]),6,leather,brass);
  bar(body,shift.to(front?[77,94]:[97,90]),anchor,7,leather,brass);
  return {anchor,tip:solidPoint(part,t.to(front?[73,122]:[107,120]),8),layer:front?'front':'back'};
}

function hammer(body,weapon,shift,pose) {
  const g=pose.g,t=pivot([52,103],[g[0]-52,g[1]-103,pose.turn]);
  const lens=pose.broken?[[25,101],[32,100],[36,101],[35,108],[31,113],[27,112]]:null;
  bar(weapon,g,t.to([39,108]),7,leather,brass);
  transfer(weapon,sources.idle,hammerHead,t,lens);
  if(pose.broken) {
    line(weapon,t.to([33,104]),t.to([36,108]),ink,2);
    line(weapon,t.to([36,108]),t.to([34,113]),tan,1);
  }
  layeredSleeve(body,shift.to([65,73]),pose.el,14);
  layeredSleeve(body,pose.el,g,11);
  body.ellipse(...g,5,5,ink);
  line(body,[g[0]-3,g[1]-2],[g[0]+2,g[1]-2],tan,2);
  return {grip:g,tip:solidPoint(weapon,t.to([32,107]),6)};
}

function prop(body,offhand,shift,pose) {
  const t=follow([107,98],shift,pose.stake), g=t.to([107,98]), el=shift.to([108,85]);
  transfer(offhand,sources.idle,stake,t);
  bar(offhand,g,t.to([115,111]),8,bark,brass);
  groundLayers([offhand]);
  const [u,v]=t.to([124,138]);
  const tip=solidPoint(offhand,[u,Math.min(v,143)],8);
  layeredSleeve(body,shift.to([100,68]),el,15);
  layeredSleeve(body,el,g,12);
  body.ellipse(...g,5,5,ink);
  line(body,[g[0]-2,g[1]-2],[g[0]+2,g[1]-2],white,2);
  return {grip:g,tip,layer:'back',kind:'ground-prop'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),apron=plane(),hem=plane(),composed=plane();
  const shift=pivot(core,pose.body), face=follow(headRoot,shift,pose.head);
  leg(body,shift,pose.feet[1],false,false);
  leg(body,shift,pose.feet[0],true,pose.lift);
  bar(body,shift.to([82,70]),shift.to([84,109]),27,cloth,ash);
  transfer(body,sources.idle,vest,shift);
  const front=skirt(body,apron,shift,pose,true), back=skirt(body,hem,shift,pose,false);
  const iron=hammer(body,weapon,shift,pose), brace=prop(body,offhand,shift,pose);
  transfer(body,sources.idle,plate,shift);
  bar(body,shift.to([77,68]),face.to([74,60]),12,leather,bevel);
  transfer(body,sources.idle,head,face);
  groundLayers([body,weapon,offhand,apron,hem]);
  for(const l of [hem,offhand,body,apron,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,offhand,apron,hem,composed},{...iron,offhand:brace,hit:pose.hit,
    weapon_order:'front',orientation:pose.cue,loose_layers:{apron:front,hem:back}});
}

process.stdout.write(JSON.stringify(Object.entries(states).map(([key,pose])=>compose(key,pose))));
