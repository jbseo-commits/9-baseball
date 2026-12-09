import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x211a23, bevel=0x2a2028, hemDark=0x312229, robe=0x3f3036, tone=0x4b3a3e, grey=0x645055;
const grain=0x775954, hide=0x584137, rim=0x926e59, bronze=0xb89679, gold=0xe5b98b;
const center=[83,105], hoodBase=[74,48], clasp=[111,93], gripCenter=[69,94];
const hood=[[50,51],[53,44],[57,40],[63,36],[68,32],[76,31],[83,30],[88,34],[89,42],
  [93,47],[95,53],[94,59],[87,64],[77,62],[66,61],[57,58],[53,57]];
const upper=[[82,49],[92,47],[100,49],[112,54],[117,57],[124,65],[127,72],[128,78],[124,84],
  [116,88],[109,90],[104,85],[97,81],[93,71],[88,65]];
const sleeve=[[104,65],[113,65],[120,67],[126,73],[127,80],[125,84],[117,88],
  [113,91],[108,88],[105,82],[103,75]];
const lowerCloth=[[107,83],[116,83],[124,87],[125,95],[127,101],[128,107],[131,113],[132,121],
  [125,124],[120,121],[116,129],[110,132],[104,129],[102,120],[102,111],[103,103],[104,94]];
const vessel=[[33,81],[36,76],[43,70],[48,66],[52,62],[60,59],[78,59],[87,64],[95,68],[100,74],
  [104,78],[107,85],[108,92],[106,102],[103,114],[100,121],[91,128],[82,133],[70,135],[57,133],
  [48,129],[41,124],[37,117],[34,109],[31,100],[30,92],[31,86]];
const nearBoot=[[38,116],[47,116],[53,122],[53,128],[52,134],[55,140],[53,144],[34,144],
  [31,141],[32,138],[37,135],[38,128]];
const farBoot=[[112,116],[117,115],[122,117],[124,123],[123,129],[123,135],[126,139],
  [127,143],[122,144],[106,144],[103,140],[106,137],[107,131],[106,125],[109,120]];
const states={
  recoil:{hips:[5,0,0.13],face:[-1,-1,0.08],pot:[1,-5,0.18],feet:[-1,4],robe:-0.1,flues:'spent',
    cue:'the-three-empty-flues-tip-back-after-the-burst'},
  'reload-draw':{hips:[-2,5,-0.17],face:[-2,3,-0.12],pot:[0,5,-0.24],feet:[-3,3],robe:0.08,flues:'spent',
    cue:'both-hands-lower-the-rim-and-expose-the-top-intake'},
  'reload-latch':{hips:[1,2,-0.01],face:[0,0,-0.03],pot:[0,1,-0.06],feet:[0,1],robe:-0.03,flues:'closed',
    cue:'the-vents-close-as-the-heavy-rim-returns-to-the-waist-line'},
  'retreat-cant':{hips:[9,-2,0.13],face:[-3,0,-0.12],pot:[-1,-2,0.13],feet:[7,9],robe:0.29,lift:true,flues:'closed',
    cue:'the-front-pole-of-the-shield-lifts-as-the-rear-boot-takes-load'},
  'retreat-set':{hips:[8,3,-0.07],face:[-2,0,0],pot:[0,0,0.01],feet:[8,9],robe:0.16,flues:'closed',
    cue:'the-leading-heel-sets-with-the-vents-low-and-level'},
  'crown-recoil':{hips:[4,0,0.12],face:[4,-2,0.22],pot:[0,-2,0.10],feet:[-1,3],robe:-0.09,flues:'closed',hit:[83,39],
    cue:'the-hood-tilts-away-from-the-rim-and-the-rear-foot-anchors'},
  'frame-recoil':{hips:[-2,8,-0.17],face:[-3,3,-0.13],pot:[-2,2,-0.21],feet:[-3,5],robe:0.14,flues:'closed',hit:[75,83],
    cue:'the-belly-line-drops-behind-the-loaded-censer'},
  'axle-recoil':{hips:[2,5,0.02],face:[0,0,-0.10],pot:[-1,0,0.02],feet:[-9,6],robe:-0.1,flues:'closed',hit:[37,130],
    cue:'the-leading-knee-folds-while-the-other-arm-levels-the-rim'},
  'stagger-rock':{hips:[-4,8,-0.24],face:[-4,4,-0.19],pot:[0,3,-0.26],feet:[-4,7],robe:0.26,flues:'spent',hit:[58,101],
    cue:'the-hood-and-censer-tip-differently-as-both-knees-buckle'},
  'latch-break':{hips:[3,5,0.06],face:[-2,1,0.05],pot:[-2,1,0.20],feet:[-2,4],robe:-0.21,flues:'broken',hit:[49,110],
    cue:'the-leading-vent-rim-dents-in-and-the-rear-grip-holds'},
  'broken-rest':{hips:[3,3,-0.02],face:[-1,0,-0.05],pot:[0,1,0.09],feet:[0,3],robe:0.08,flues:'broken',
    cue:'the-broken-censer-settles-on-the-same-rear-arm'},
};

function bar(image,a,b,width,base,bright) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],bright,1);
}

function follow(point,shift,dx,dy,angle) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function putseam(body,a,b,width,base) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const p=(t,n)=>[Math.round(a[0]+t*dx-n*dy/len),Math.round(a[1]+t*dy+n*dx/len)];
  bar(body,a,b,width,base,grey);
  for(const [t,end,from,to,shade] of [
    [0.08,0.54,-0.28,-0.24,grey],[0.15,0.38,-0.19,-0.15,grain],[0.22,0.85,0.26,0.29,hemDark],
    [0.41,0.75,0.13,0.17,tone],[0.58,0.92,-0.26,-0.18,grain],[0.71,0.92,-0.08,-0.1,hide],
  ]) line(body,p(t,width*from),p(end,width*to),shade,2);
  line(body,p(0.87,-width*0.34),p(1,width*0.31),ink,2);
  line(body,p(0.82,-width*0.32),p(0.95,width*0.28),rim,1);
}

function boot(body,shift,dx,near,lift) {
  const sole=near?[43,141]:[116,141], knee=near?[47,122]:[115,119];
  const tr=pivot(sole,[dx,lift?-6:0,dx*(near?0.011:-0.008)]);
  const joint=tr.to(knee), hip=shift.to(near?[68,109]:[103,111]), ankle=tr.to([sole[0]+1,135]);
  putseam(body,hip,joint,17,near?tone:robe);
  putseam(body,joint,ankle,13,tone);
  transfer(body,sources.idle,near?nearBoot:farBoot,tr);
  if(!lift) line(body,[sole[0]+dx-5,143],[sole[0]+dx+6,143],ink,2);
}

function cape(body,cloth,shift,tilt) {
  const tr=follow(clasp,shift,0,0,tilt),anchor=tr.to(clasp);
  transfer(cloth,sources.idle,lowerCloth,tr);
  bar(cloth,anchor,tr.to([116,105]),7,tone,grey);
  bar(body,shift.to([103,76]),anchor,9,robe,tone);
  return {anchor,tip:solidPoint(cloth,tr.to([110,124]),8),layer:'back'};
}

function underCoat(body,shift) {
  const p=shift.to;
  body.poly([[65,53],[75,48],[85,48],[102,58],[113,73],[111,92],[109,109],
    [103,121],[94,125],[80,124],[71,115],[66,100],[64,81],[61,67]].map(p),ink);
  body.poly([[69,55],[78,51],[87,52],[100,60],[108,74],[108,90],[103,109],
    [98,117],[88,120],[79,119],[72,111],[68,96],[67,81],[65,68]].map(p),robe);
  for(const [a,b,c] of [
    [[71,61],[70,79],[74,93]],[[81,58],[81,81],[81,102]],[[87,64],[92,77],[91,99]],
    [[98,76],[100,89],[95,106]],[[75,98],[76,109],[83,115]],[[93,105],[91,113],[90,121]],
  ]) {
    bar(body,p(a),p(b),6,tone,grey);
    bar(body,p(b),p(c),5,tone,grey);
  }
  transfer(body,sources.idle,upper,shift);
}

function censer(body,weapon,shift,state) {
  const tr=follow(gripCenter,shift,...state.pot), p=tr.to;
  const primary=p([51,93]), support=p([119,87]), joint=p([96,87]);
  bar(weapon,primary,joint,8,hide,rim);
  bar(weapon,joint,support,7,hide,bronze);
  transfer(weapon,sources.idle,vessel,tr);
  if(state.flues!=='closed') {
    for(const x of [47,65,83]) {
      const [u,v]=p([x,110]);
      weapon.ellipse(u,v,6,7,ink);
      weapon.ellipse(u+1,v+1,4,5,bevel);
      line(weapon,p([x-4,108]),p([x-2,105]),bronze,1);
      line(weapon,p([x-5,112]),p([x-2,116]),rim,1);
    }
  }
  if(state.flues==='broken') {
    const edge=points=>points.map(p);
    weapon.poly(edge([[36,100],[37,108],[40,113],[38,116],[44,120],[48,115],[48,108],[45,102]]),ink);
    line(weapon,p([40,104]),p([43,111]),rim,2);
    line(weapon,p([43,112]),p([42,117]),bronze,1);
    line(weapon,p([39,102]),p([44,103]),gold,1);
  }
  putseam(body,shift.to([67,64]),shift.to([61,80]),13,robe);
  putseam(body,shift.to([61,80]),primary,10,hide);
  bar(body,shift.to([113,67]),shift.to([120,78]),15,tone,grey);
  bar(body,shift.to([120,78]),support,10,robe,bronze);
  for(const g of [primary,support]) {
    body.ellipse(...g,4,4,ink);
    line(body,[g[0]-3,g[1]-1],[g[0]+1,g[1]-2],bronze,2);
    line(body,[g[0]-1,g[1]+2],[g[0]+2,g[1]],rim,1);
  }
  return {grip:primary,tip:solidPoint(weapon,p([35,116]),9),shaft:[primary,joint,support],hands:[primary,support]};
}

function compose(name,state) {
  const body=plane(),weapon=plane(),train=plane(),composed=plane();
  const shift=pivot(center,state.hips), cowl=follow(hoodBase,shift,...state.face);
  boot(body,shift,state.feet[1],false,false);
  boot(body,shift,state.feet[0],true,state.lift);
  const veil=cape(body,train,shift,state.robe);
  underCoat(body,shift);
  const hold=censer(body,weapon,shift,state);
  transfer(body,sources.idle,sleeve,shift);
  bar(body,shift.to([81,61]),cowl.to([76,56]),10,robe,grey);
  transfer(body,sources.idle,hood,cowl);
  groundLayers([body,weapon,train]);
  for(const image of [train,body,weapon]) transfer(composed,image.albedo);
  return exportPose(name,{body,weapon,train,composed},{...hold,hit:state.hit,
    orientation:state.cue,weapon_order:'front',loose_layers:{train:veil}});
}

process.stdout.write(JSON.stringify(Object.entries(states).map(([name,state])=>compose(name,state))));
