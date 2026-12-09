import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {beam,brass as p,follow,texture} from './bell-motion.mjs';

const waist=[85,112], poll=[64,88], anchor=[102,91], g0=[68,103];
const skull=[[43,96],[49,90],[54,83],[60,78],[67,75],[70,74],[70,78],[65,83],[72,82],[78,77],
  [86,73],[90,73],[84,80],[81,84],[83,88],[78,92],[73,97],[66,99],[59,98],[52,99],[45,99]];
const ribs=[[70,87],[80,84],[92,84],[102,88],[109,93],[111,101],[107,113],[100,123],[91,128],
  [84,127],[77,125],[73,122],[67,117],[63,111],[64,101]];
const rim=[[44,119],[49,114],[51,106],[55,101],[61,99],[68,99],[74,102],[77,107],[77,113],
  [74,119],[69,124],[59,125],[54,125],[52,129],[47,128],[44,126]];
const open=[[48,89],[49,83],[54,80],[62,80],[66,81],[72,80],[77,83],[80,88],[79,96],[76,103],
  [70,108],[64,111],[59,109],[54,106],[51,101],[49,96]];
const shreds=[[98,86],[102,88],[107,92],[111,97],[116,103],[120,109],[123,115],[127,122],
  [126,129],[121,125],[117,122],[114,126],[110,121],[108,115],[102,111],[100,104],[96,99]];
const frontBoot=[[52,118],[58,119],[61,123],[60,130],[57,134],[57,138],[54,143],[46,144],
  [42,142],[45,139],[49,137],[51,132],[51,125]];
const midBoot=[[78,117],[84,119],[87,124],[85,130],[82,133],[82,138],[79,143],
  [70,144],[67,142],[69,139],[74,136],[76,131],[75,126]];
const hindBoot=[[108,118],[112,119],[117,124],[120,131],[122,137],[125,141],[124,144],
  [114,144],[111,142],[112,138],[111,132],[108,128],[106,123]];
const poses={
  recoil:{tr:[3,0,.12],eyes:[1,-2,.10],bell:[-1,-5,.18],feet:[0,1,3],cloth:-.14,open:true,
    cue:'the-bell-rolls-up-after-the-right-arm-shot'},
  'reload-draw':{tr:[-1,4,-.16],eyes:[0,2,-.12],bell:[0,4,-.24],feet:[-1,0,2],cloth:.19,open:true,
    cue:'the-rim-falls-and-the-hook-folds-toward-the-chest'},
  'reload-latch':{tr:[1,2,-.03],eyes:[-1,0,-.05],bell:[0,1,-.07],feet:[0,1,2],cloth:.07,
    cue:'the-cracked-rim-closes-firmly-against-the-chest'},
  'retreat-cant':{tr:[8,-2,.13],eyes:[-2,0,-.16],bell:[-1,0,-.03],feet:[5,7,7],cloth:.30,lift:true,
    cue:'the-leading-foot-lifts-while-the-bell-hangs-low'},
  'retreat-set':{tr:[7,3,-.09],eyes:[0,1,-.08],bell:[1,1,-.10],feet:[5,7,8],cloth:.18,
    cue:'the-front-claw-sets-below-the-bell-mouth'},
  'crown-recoil':{tr:[4,0,.16],eyes:[4,-2,.22],bell:[0,1,.08],feet:[0,1,3],cloth:-.15,hit:[69,86],
    cue:'the-horns-tilt-back-with-the-low-rim-still-held'},
  'frame-recoil':{tr:[-2,6,-.19],eyes:[-2,3,-.08],bell:[-2,4,-.20],feet:[-3,2,3],cloth:.16,hit:[76,105],
    cue:'the-rib-cage-compresses-and-the-bell-dips'},
  'axle-recoil':{tr:[0,5,.04],eyes:[-1,1,-.06],bell:[0,2,.02],feet:[-8,3,5],cloth:-.04,hit:[49,129],
    cue:'the-low-claw-slips-with-the-other-feet-planted'},
  'stagger-rock':{tr:[-2,6,-.23],eyes:[-1,3,-.15],bell:[-4,3,-.14],feet:[-4,2,6],cloth:.20,open:true,hit:[65,109],
    cue:'the-empty-bell-falls-as-the-hind-claws-hold'},
};

function foot(body,pose,shift,i) {
  const sole=[[52,141],[77,141],[119,141]][i], knee=[[56,124],[80,126],[114,125]][i],
    joint=[[68,113],[88,114],[103,108]][i],dx=pose.feet[i],dy=i===0&&pose.lift?-8:0;
  const tr=pivot(sole,[dx,dy,dx*.014]), k=tr.to(knee), a=shift.to(joint);
  beam(body,a,k,12,i===1?p.slate:p.hide,p.ridge);
  texture(body,sources.idle,a,k,[[59,120],[80,118],[109,114]][i],knee,4);
  beam(body,k,tr.to([sole[0]+1,137]),8,p.hide,p.ridge);
  transfer(body,sources.idle,[frontBoot,midBoot,hindBoot][i],tr);
  if(!dy) line(body,[sole[0]+dx-5,143],[sole[0]+dx+4,143],p.ink,2);
}

function hanging(body,weapon,shift,pose) {
  const [dx,dy,r]=pose.bell, mounting=follow(g0,shift,[dx,dy,r]);
  const grip=mounting.to(g0);
  const plate=pose.open?follow([72,91],shift,[dx-2,dy+8,r]):mounting;
  transfer(weapon,pose.open?sources.release:sources.idle,pose.open?open:rim,plate);
  beam(weapon,grip,plate.to(pose.open?[73,96]:[63,105]),8,p.bronze,p.bright);
  beam(body,shift.to([79,98]),grip,12,p.hide,p.ridge);
  body.ellipse(...grip,4,4,p.ink);
  line(body,[grip[0]-2,grip[1]-2],[grip[0]+2,grip[1]-2],p.edge,1);
  return {grip,tip:solidPoint(weapon,plate.to(pose.open?[51,92]:[49,123]),6)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),tail=plane(),composed=plane();
  const shift=pivot(waist,pose.tr), head=follow(poll,shift,pose.eyes), cloth=follow(anchor,shift,[0,0,pose.cloth]);
  for(const i of [2,1,0]) foot(body,pose,shift,i);
  beam(body,shift.to([73,101]),shift.to([98,108]),24,p.slate,p.ridge);
  transfer(body,sources.idle,ribs,shift);
  const a=cloth.to(anchor);
  transfer(tail,sources.idle,shreds,cloth);
  beam(tail,a,cloth.to([110,98]),6,p.ox,p.red);
  beam(body,shift.to([92,89]),a,7,p.hide,p.ridge);
  const held=hanging(body,weapon,shift,pose);
  beam(body,shift.to([70,98]),head.to([65,91]),12,p.hide,p.ridge);
  transfer(body,sources.idle,skull,head);
  groundLayers([body,weapon,tail]);
  for(const l of [tail,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,tail,composed},{...held,hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{tail:{anchor:a,tip:solidPoint(tail,cloth.to([122,122]),8),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([id,pose])=>compose(id,pose))));
