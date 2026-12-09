import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {beam,brass as p,follow,texture} from './bell-motion.mjs';

const waist=[86,114], hub=[89,120], hanger=[68,104], tie=[113,101];
const hull=[[62,86],[68,81],[75,78],[84,76],[95,79],[106,83],[111,89],[116,96],[118,103],[116,108],
  [111,112],[105,115],[98,115],[92,111],[85,108],[77,107],[69,103],[64,96]];
const wheelCog=[[70,105],[75,99],[82,97],[93,98],[101,103],[106,111],[110,122],[108,132],
  [104,140],[96,144],[83,144],[76,141],[70,136],[66,128],[65,119],[67,111]];
const closedCup=[[40,108],[43,101],[48,94],[53,90],[59,86],[65,85],[70,88],[76,94],
  [78,103],[76,114],[70,121],[61,129],[50,131],[43,128],[39,123],[38,116]];
const openCup=[[47,82],[54,80],[61,79],[69,81],[75,84],[77,90],[76,98],[72,104],[66,109],
  [60,112],[55,109],[50,104],[47,98],[45,91]];
const silk=[[110,98],[114,100],[120,105],[123,111],[124,117],[124,122],[121,125],[118,122],
  [117,117],[113,113],[109,108],[108,104]];
const backFoot=[[110,124],[115,123],[119,128],[121,135],[124,139],[122,143],[112,144],[110,142],[111,138],[111,131]];
const leadFoot=[[55,123],[58,124],[60,129],[58,135],[57,140],[54,144],[44,144],[42,141],[45,137],[49,135],[52,129]];
const poses={
  recoil:{body:[2,-2,.12],cup:[-1,-3,.18],hub:[0,.20],feet:[0,3],silk:-.15,open:true,
    cue:'the-empty-bell-mouth-kicks-up-after-the-spring-cup-leaves'},
  'reload-draw':{body:[-1,4,-.15],cup:[-1,4,-.17],hub:[0,-.16],feet:[-2,2],silk:.23,open:true,
    cue:'the-carrying-cradle-dips-before-the-next-cup-seats'},
  'reload-latch':{body:[1,2,-.06],cup:[0,0,-.06],hub:[1,.03],feet:[-1,1],silk:.06,
    cue:'the-round-cover-settles-into-the-rear-cam'},
  'retreat-cant':{body:[8,-3,.15],cup:[0,0,.08],hub:[6,.29],feet:[6,7],silk:.36,lift:true,
    cue:'the-front-foot-lifts-and-the-single-wheel-carries-the-load'},
  'retreat-set':{body:[8,2,-.06],cup:[0,2,-.12],hub:[6,.51],feet:[5,8],silk:.20,
    cue:'the-brace-replants-with-the-wheel-still-on-the-floor'},
  'crown-recoil':{body:[4,0,.16],cup:[-1,-1,.12],hub:[2,.11],feet:[0,4],silk:-.17,hit:[85,78],
    cue:'the-upper-harness-tips-back-over-the-grounded-wheel'},
  'frame-recoil':{body:[-2,5,-.20],cup:[0,3,-.16],hub:[0,-.17],feet:[-3,2],silk:.24,hit:[93,100],
    cue:'the-cover-folds-over-the-axle-but-the-wheel-keeps-its-ground'},
  'axle-recoil':{body:[2,5,.03],cup:[1,0,-.04],hub:[3,.23],feet:[-8,4],silk:.07,hit:[84,129],
    cue:'the-fore-brace-slips-on-the-wheel-bearing'},
  'stagger-rock':{body:[-2,7,-.21],cup:[-3,4,-.17],hub:[2,-.24],feet:[-4,6],silk:.30,open:true,hit:[68,105],
    cue:'the-front-cradle-drops-and-the-wheel-does-not-lift'},
};

function foot(body,shift,pose,front) {
  const ground=front?[51,141]:[118,141],dx=pose.feet[front?0:1],raised=front&&pose.lift;
  const t=pivot(ground,[dx,raised?-7:0,dx*.017]), top=shift.to(front?[63,115]:[108,111]),ankle=t.to(front?[54,128]:[116,128]);
  beam(body,top,ankle,10,p.hide,p.warm);
  texture(body,sources.idle,top,ankle,front?[58,119]:[109,120],front?[53,131]:[115,130],3);
  beam(body,ankle,t.to([ground[0]+1,138]),7,p.hide,p.bright);
  transfer(body,sources.idle,front?leadFoot:backFoot,t);
  if(!raised) line(body,[ground[0]+dx-5,143],[ground[0]+dx+4,143],p.ink,2);
}

function rotating(body,wheel,shift,pose) {
  const [dx,angle]=pose.hub,t=pivot(hub,[dx,0,angle]),grip=t.to(hub);
  transfer(wheel,sources.idle,wheelCog,t);
  beam(body,shift.to([91,110]),grip,12,p.hide,p.ridge);
  body.ellipse(...grip,5,5,p.ink);
  body.ellipse(...grip,3,3,p.umber);
  wheel.ellipse(...grip,4,4,p.ink);
  wheel.ellipse(...grip,3,3,p.bronze);
  line(wheel,[grip[0]-2,grip[1]-1],[grip[0]+1,grip[1]-2],p.edge,1);
  line(wheel,[grip[0]-4,143],[grip[0]+3,143],p.ink,1);
  return {grip,tip:solidPoint(wheel,t.to([102,106]),7),kind:'drive-wheel',layer:'front',before_weapon:true};
}

function chamber(body,weapon,shift,pose) {
  const t=follow(hanger,shift,pose.cup),grip=t.to(hanger), pick=pose.open?[51,89]:[47,113];
  transfer(weapon,pose.open?sources.release:sources.idle,pose.open?openCup:closedCup,t);
  beam(weapon,grip,t.to(pose.open?[65,99]:[62,108]),8,p.hide,p.warm);
  beam(body,shift.to([80,101]),grip,10,p.hide,p.ridge);
  body.ellipse(...grip,4,4,p.ink);
  line(body,[grip[0]-2,grip[1]-2],[grip[0]+2,grip[1]-2],p.pale,1);
  return {grip,tip:solidPoint(weapon,t.to(pick),8)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),ribbon=plane(),composed=plane();
  const shift=pivot(waist,pose.body), cloth=follow(tie,shift,[0,0,pose.silk]);
  foot(body,shift,pose,false);
  foot(body,shift,pose,true);
  beam(body,shift.to([70,100]),shift.to([109,106]),21,p.slate,p.gray);
  transfer(body,sources.idle,hull,shift,[[112,88],[119,88],[119,93],[112,93]]);
  const wheel=rotating(body,offhand,shift,pose), cup=chamber(body,weapon,shift,pose),anchor=cloth.to(tie);
  transfer(ribbon,sources.idle,silk,cloth);
  beam(ribbon,anchor,cloth.to([119,108]),5,p.ox,p.red);
  beam(body,shift.to([108,98]),anchor,6,p.hide,p.ridge);
  groundLayers([body,weapon,offhand,ribbon]);
  for(const l of [ribbon,body,offhand,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,offhand,ribbon,composed},{...cup,offhand:wheel,
    hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{ribbon:{anchor,tip:solidPoint(ribbon,cloth.to([122,119]),7),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
